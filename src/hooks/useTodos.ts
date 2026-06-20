import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import type { Todo, Priority, Status } from '../types/database'

export interface TodoFilters {
  status?: Status | 'all'
  priority?: Priority | 'all'
  category?: string | 'all'
  search?: string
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
      return data as Todo[]
    },
    enabled: !!userId,
  })

  const addTodo = useMutation({
    mutationFn: async (todo: Omit<Todo, 'id' | 'user_id' | 'created_at' | 'updated_at' | 'completed_at'>) => {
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
    mutationFn: async (todo: Todo) => {
      const newStatus: Status = todo.status === 'done' ? 'todo' : 'done'
      const payload: Record<string, unknown> = {
        status: newStatus,
        updated_at: new Date().toISOString(),
        completed_at: newStatus === 'done' ? new Date().toISOString() : null,
      }
      const { error } = await supabase.from('todos').update(payload).eq('id', todo.id)
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['todos', userId] }),
  })

  return { todosQuery, addTodo, updateTodo, deleteTodo, toggleStatus }
}
