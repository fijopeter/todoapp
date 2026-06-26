import { useState } from 'react'
import { Plus, Tag, LogOut, CheckSquare, SlidersHorizontal, Loader2, AlertCircle, ListTodo, Wallet, ChevronLeft, ChevronRight, CalendarDays, Clock } from 'lucide-react'
import { format, addDays, subDays, isToday, isYesterday, isTomorrow } from 'date-fns'
import type { User } from '@supabase/supabase-js'
import type { Todo } from '../types/database'
import type { TodoFilters } from '../hooks/useTodos'
import { useTodos } from '../hooks/useTodos'
import { useCategories } from '../hooks/useCategories'
import { useAuth } from '../hooks/useAuth'
import TodoCard from './TodoCard'
import TodoForm from './TodoForm'
import FilterBar from './FilterBar'
import StatsBar from './StatsBar'
import CategoryManager from './CategoryManager'
import CalendarPicker from './CalendarPicker'
import BudgetPage from './BudgetPage'
import DayPlanPage from './DayPlanPage'

type Tab = 'tasks' | 'budget' | 'dayplan'

interface Props {
  user: User
}

function dayLabel(date: Date): string {
  if (isToday(date)) return 'Today'
  if (isYesterday(date)) return 'Yesterday'
  if (isTomorrow(date)) return 'Tomorrow'
  return format(date, 'EEE, MMM d')
}

export default function MainApp({ user }: Props) {
  const { signOut } = useAuth()
  const [activeTab, setActiveTab] = useState<Tab>('tasks')
  const [selectedDate, setSelectedDate] = useState<Date>(new Date())
  const [filters, setFilters] = useState<TodoFilters>({ status: 'all', priority: 'all', category: 'all', search: '' })
  const [showForm, setShowForm] = useState(false)
  const [editingTodo, setEditingTodo] = useState<Todo | null>(null)
  const [showCategories, setShowCategories] = useState(false)
  const [showFilters, setShowFilters] = useState(false)
  const [showCalendar, setShowCalendar] = useState(false)

  const activeFilters: TodoFilters = { ...filters, selectedDate }
  const { todosQuery, addTodo, updateTodo, deleteTodo, toggleStatus } = useTodos(user.id, activeFilters)
  const { categoriesQuery, addCategory, deleteCategory } = useCategories(user.id)

  const todos = todosQuery.data ?? []
  const categories = categoriesQuery.data ?? []

  const handleAdd = async (data: Parameters<typeof addTodo.mutateAsync>[0]) => {
    await addTodo.mutateAsync(data)
  }

  const handleUpdate = async (data: Parameters<typeof addTodo.mutateAsync>[0]) => {
    if (!editingTodo) return
    await updateTodo.mutateAsync({ id: editingTodo.id, ...data })
  }

  const urgentCount = todos.filter(t => t.priority === 'urgent' && t.status !== 'done').length

  return (
    <div className="min-h-screen bg-gray-950 flex flex-col max-w-lg mx-auto">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-gray-950/90 backdrop-blur-md border-b border-gray-800/50 px-4 safe-top">
        <div className="flex items-center justify-between py-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-violet-600 rounded-xl flex items-center justify-center">
              <CheckSquare size={16} className="text-white" />
            </div>
            <div>
              <h1 className="text-base font-bold text-white leading-none">TodoApp</h1>
              <p className="text-xs text-gray-500 leading-none mt-0.5">{user.email}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {activeTab === 'tasks' && urgentCount > 0 && (
              <span className="bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
                {urgentCount} urgent
              </span>
            )}
            {activeTab === 'tasks' && (
              <>
                <button
                  onClick={() => setShowFilters(v => !v)}
                  className={`p-2 rounded-xl transition-colors ${showFilters ? 'bg-violet-600 text-white' : 'text-gray-400 hover:text-white hover:bg-gray-800'}`}
                >
                  <SlidersHorizontal size={18} />
                </button>
                <button
                  onClick={() => setShowCategories(true)}
                  className="p-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-xl transition-colors"
                >
                  <Tag size={18} />
                </button>
              </>
            )}
            <button
              onClick={() => signOut()}
              className="p-2 text-gray-400 hover:text-red-400 hover:bg-gray-800 rounded-xl transition-colors"
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>

        {/* Day navigator — only on tasks tab */}
        {activeTab === 'tasks' && (
          <div className="flex items-center justify-between pb-3">
            <button
              onClick={() => setSelectedDate(d => subDays(d, 1))}
              className="w-8 h-8 flex items-center justify-center text-gray-400 hover:text-white hover:bg-gray-800 rounded-xl transition-colors"
            >
              <ChevronLeft size={18} />
            </button>

            <button
              onClick={() => setShowCalendar(true)}
              className="flex items-center gap-1.5"
            >
              <span className={`text-sm font-semibold ${isToday(selectedDate) ? 'text-violet-400' : 'text-white'}`}>
                {dayLabel(selectedDate)}
              </span>
              <CalendarDays size={14} className={isToday(selectedDate) ? 'text-violet-400' : 'text-gray-500'} />
            </button>

            <button
              onClick={() => setSelectedDate(d => addDays(d, 1))}
              className="w-8 h-8 flex items-center justify-center text-gray-400 hover:text-white hover:bg-gray-800 rounded-xl transition-colors"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        )}
      </header>

      {/* Tasks tab content */}
      {activeTab === 'tasks' && (
        <main className="flex-1 px-4 py-4 space-y-4 overflow-y-auto">
          {todosQuery.data && todosQuery.data.length > 0 && (
            <StatsBar todos={todosQuery.data} />
          )}

          {showFilters && (
            <FilterBar filters={filters} onChange={setFilters} categories={categories} />
          )}

          {todosQuery.error && (
            <div className="flex items-center gap-2 text-red-400 bg-red-400/10 rounded-xl p-4">
              <AlertCircle size={16} />
              <span className="text-sm">Failed to load tasks</span>
            </div>
          )}

          {todosQuery.isLoading && (
            <div className="flex items-center justify-center py-12">
              <Loader2 size={24} className="animate-spin text-violet-500" />
            </div>
          )}

          {!todosQuery.isLoading && todos.length === 0 && (
            <div className="text-center py-16">
              <div className="w-16 h-16 bg-gray-900 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <CheckSquare size={28} className="text-gray-700" />
              </div>
              <p className="text-gray-400 font-medium">No tasks for {dayLabel(selectedDate).toLowerCase()}</p>
              <p className="text-gray-600 text-sm mt-1">Tap + to add a task</p>
            </div>
          )}

          {todos.length > 0 && (
            <div className="space-y-2">
              {todos.map(todo => (
                <TodoCard
                  key={todo.id}
                  todo={todo}
                  categories={categories}
                  onToggle={t => toggleStatus.mutate(t)}
                  onEdit={t => { setEditingTodo(t); setShowForm(true) }}
                  onDelete={id => deleteTodo.mutate(id)}
                />
              ))}
            </div>
          )}

          <div className="h-24" />
        </main>
      )}

      {/* Budget tab content */}
      {activeTab === 'budget' && <BudgetPage user={user} />}

      {/* Day Plan tab content */}
      {activeTab === 'dayplan' && <DayPlanPage />}

      {/* Tasks FAB */}
      {activeTab === 'tasks' && (
        <button
          onClick={() => { setEditingTodo(null); setShowForm(true) }}
          className="fixed right-4 w-14 h-14 bg-violet-600 hover:bg-violet-500 active:scale-95 text-white rounded-2xl shadow-lg shadow-violet-900/40 flex items-center justify-center transition-all z-20"
          style={{ bottom: 'calc(4.5rem + env(safe-area-inset-bottom, 0px))' }}
        >
          <Plus size={24} strokeWidth={2.5} />
        </button>
      )}

      {/* Bottom tab bar */}
      <nav className="fixed bottom-0 left-0 right-0 max-w-lg mx-auto bg-gray-950/95 backdrop-blur-md border-t border-gray-800 z-30 safe-bottom">
        <div className="flex">
          <button
            onClick={() => setActiveTab('tasks')}
            className={`flex-1 flex flex-col items-center gap-1 py-3 transition-colors ${
              activeTab === 'tasks' ? 'text-violet-400' : 'text-gray-600 hover:text-gray-400'
            }`}
          >
            <ListTodo size={22} />
            <span className="text-xs font-medium">Tasks</span>
          </button>
          <button
            onClick={() => setActiveTab('budget')}
            className={`flex-1 flex flex-col items-center gap-1 py-3 transition-colors ${
              activeTab === 'budget' ? 'text-violet-400' : 'text-gray-600 hover:text-gray-400'
            }`}
          >
            <Wallet size={22} />
            <span className="text-xs font-medium">Budget</span>
          </button>
          <button
            onClick={() => setActiveTab('dayplan')}
            className={`flex-1 flex flex-col items-center gap-1 py-3 transition-colors ${
              activeTab === 'dayplan' ? 'text-violet-400' : 'text-gray-600 hover:text-gray-400'
            }`}
          >
            <Clock size={22} />
            <span className="text-xs font-medium">My Day</span>
          </button>
        </div>
      </nav>

      {/* Modals */}
      {showForm && (
        <TodoForm
          onSubmit={editingTodo ? handleUpdate : handleAdd}
          onClose={() => { setShowForm(false); setEditingTodo(null) }}
          initial={editingTodo ?? undefined}
          categories={categories}
        />
      )}

      {showCategories && (
        <CategoryManager
          categories={categories}
          onAdd={(name, color) => addCategory.mutateAsync({ name, color })}
          onDelete={(id) => deleteCategory.mutateAsync(id)}
          onClose={() => setShowCategories(false)}
        />
      )}

      {showCalendar && (
        <CalendarPicker
          selectedDate={selectedDate}
          todos={todosQuery.data ?? []}
          onSelect={date => setSelectedDate(date)}
          onClose={() => setShowCalendar(false)}
        />
      )}
    </div>
  )
}
