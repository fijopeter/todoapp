import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { addDays, addWeeks, addMonths, addYears, startOfDay, endOfDay, isSameDay } from 'date-fns'
import { supabase } from '../lib/supabase'
import type { Todo, Priority, Status } from '../types/database'

export interface TodoFilters {
  status?: Status | 'all'
  priority?: Priority | 'all'
  category?: string | 'all'
  search?: string
  selectedDate?: Date | null  // null = show all (no date filter)
}

function getNextDueDate(todo: Todo): string | null {
  const base = todo.due_date ? new Date(todo.due_date) : startOfDay(new Date())
  switch (todo.recurrence) {
    case 'daily':
      return addDays(base, 1).toISOString()
    case 'weekly': {
      const days = todo.recurrence_days
        ? todo.recurrence_days.split(',').map(Number)
        : [(base.getDay() + 7) % 7]
      let next = addDays(base, 1)
      for (let i = 0; i < 7; i++) {
        if (days.includes(next.getDay())) return next.toISOString()
        next = addDays(next, 1)
      }
      return addWeeks(base, 1).toISOString()
    }
    case 'monthly':
      return addMonths(base, 1).toISOString()
    case 'yearly':
      return addYears(base, 1).toISOString()
    default:
      return null
  }
}

function matchesRecurrenceOnDay(todo: Todo, day: Date): boolean {
  const due = todo.due_date ? new Date(todo.due_date) : null
  if (!due) return true

  switch (todo.recurrence) {
    case 'daily':
      return true // shows every day from due_date onwards

    case 'weekly': {
      const days = todo.recurrence_days
        ? todo.recurrence_days.split(',').map(Number)
        : [due.getDay()]
      return days.includes(day.getDay())
    }

    case 'monthly':
      return day.getDate() === due.getDate()

    case 'yearly':
      return day.getDate() === due.getDate() && day.getMonth() === due.getMonth()

    default:
      return isSameDay(due, day)
  }
}

export function useTodos(userId: string, filters: TodoFilters = {}) {
  const qc = useQueryClient()

  const todosQuery = useQuery({
    queryKey: ['todos', userId, filters],
    queryFn: async () => {
      let query = supabase
        .from('todos')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })

      if (filters.status && filters.status !== 'all') {
        query = query.eq('status', filters.status)
      }
      if (filters.priority && filters.priority !== 'all') {
        query = query.eq('priority', filters.priority)
      }
      if (filters.category && filters.category !== 'all') {
        query = query.eq('category', filters.category)
      }
      if (filters.search) {
        query = query.ilike('title', `%${filters.search}%`)
      }

      const { data, error } = await query
      if (error) throw error
      const todos = data as Todo[]

      // Client-side day filter
      if (filters.selectedDate) {
        const day = filters.selectedDate
        const dayEnd = endOfDay(day)
        return todos.filter(todo => {
          if (!todo.due_date) return true // no due date: always show

          const due = new Date(todo.due_date)

          // Recurring + not yet done: show every day from due_date onwards
          if (todo.recurrence && todo.recurrence !== 'none' && todo.status !== 'done') {
            return due <= dayEnd && matchesRecurrenceOnDay(todo, day)
          }

          // Regular task: show only on its exact due day
          return isSameDay(due, day)
        })
      }

      return todos
    },
    enabled: !!userId,
  })

  const addTodo = useMutation({
    mutationFn: async (todo: Omit<Todo, 'id' | 'user_id' | 'created_at' | 'updated_at' | 'completed_at' | 'parent_id'>) => {
      const { data, error } = await supabase
        .from('todos')
        .insert({ ...todo, user_id: userId })
        .select()
        .single()
      if (error) throw error
      return data
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['todos', userId] }),
  })

  const updateTodo = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Todo> & { id: string }) => {
      const payload: Record<string, unknown> = { ...updates, updated_at: new Date().toISOString() }
      if (updates.status === 'done' && !updates.completed_at) {
        payload.completed_at = new Date().toISOString()
      } else if (updates.status && updates.status !== 'done') {
        payload.completed_at = null
      }
      const { data, error } = await supabase
        .from('todos')
        .update(payload)
        .eq('id', id)
        .select()
        .single()
      if (error) throw error
      return data
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['todos', userId] }),
  })

  const deleteTodo = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('todos').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['todos', userId] }),
  })

  const toggleStatus = useMutation({
    onMutate: async (todo: Todo) => {
      // Cancel any outgoing refetches
      await qc.cancelQueries({ queryKey: ['todos', userId] })

      // Snapshot all matching cached queries
      const keys = qc.getQueriesData<Todo[]>({ queryKey: ['todos', userId] })

      // Optimistically flip the status in every cached query
      const newStatus: Status = todo.status === 'done' ? 'todo' : 'done'
      qc.setQueriesData<Todo[]>({ queryKey: ['todos', userId] }, old =>
        old?.map(t =>
          t.id === todo.id
            ? { ...t, status: newStatus, completed_at: newStatus === 'done' ? new Date().toISOString() : null }
            : t
        )
      )

      return { keys }
    },
    mutationFn: async (todo: Todo) => {
      const newStatus: Status = todo.status === 'done' ? 'todo' : 'done'
      const isRecurring = todo.recurrence && todo.recurrence !== 'none'

      const { error } = await supabase.from('todos').update({
        status: newStatus,
        completed_at: newStatus === 'done' ? new Date().toISOString() : null,
        updated_at: new Date().toISOString(),
      }).eq('id', todo.id)
      if (error) throw error

      if (isRecurring) {
        if (newStatus === 'done') {
          const nextDue = getNextDueDate(todo)
          const { error: insertErr } = await supabase.from('todos').insert({
            user_id: userId,
            title: todo.title,
            description: todo.description,
            priority: todo.priority,
            status: 'todo',
            category: todo.category,
            due_date: nextDue,
            recurrence: todo.recurrence,
            recurrence_days: todo.recurrence_days,
            parent_id: todo.id,
            completed_at: null,
          })
          if (insertErr) throw insertErr
        } else {
          await supabase
            .from('todos')
            .delete()
            .eq('parent_id', todo.id)
            .eq('status', 'todo')
        }
      }
    },
    onError: (_err, _todo, context) => {
      // Roll back on failure
      if (context?.keys) {
        context.keys.forEach(([key, data]) => qc.setQueryData(key, data))
      }
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ['todos', userId] }),
  })

  return { todosQuery, addTodo, updateTodo, deleteTodo, toggleStatus }
}
