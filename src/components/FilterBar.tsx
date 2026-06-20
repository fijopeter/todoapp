import { Search, X } from 'lucide-react'
import type { Priority, Status, Category } from '../types/database'
import type { TodoFilters } from '../hooks/useTodos'

interface Props {
  filters: TodoFilters
  onChange: (f: TodoFilters) => void
  categories: Category[]
}

const STATUS_OPTIONS: { value: Status | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'todo', label: 'To Do' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'done', label: 'Done' },
]

const PRIORITY_OPTIONS: { value: Priority | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'urgent', label: 'Urgent' },
  { value: 'high', label: 'High' },
  { value: 'medium', label: 'Medium' },
  { value: 'low', label: 'Low' },
]

export default function FilterBar({ filters, onChange, categories }: Props) {
  const hasFilters = filters.status !== 'all' || filters.priority !== 'all' || filters.category !== 'all' || !!filters.search

  const clear = () => onChange({ status: 'all', priority: 'all', category: 'all', search: '' })

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
        <input
          type="text"
          value={filters.search ?? ''}
          onChange={e => onChange({ ...filters, search: e.target.value })}
          placeholder="Search tasks..."
          className="w-full bg-gray-900 border border-gray-800 rounded-xl pl-9 pr-4 py-2.5 text-white placeholder-gray-600 focus:outline-none focus:border-violet-500 text-sm"
        />
        {filters.search && (
          <button
            onClick={() => onChange({ ...filters, search: '' })}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white"
          >
            <X size={14} />
          </button>
        )}
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
        {STATUS_OPTIONS.map(s => (
          <button
            key={s.value}
            onClick={() => onChange({ ...filters, status: s.value })}
            className={`shrink-0 text-xs px-3 py-1.5 rounded-full font-medium transition-all border ${
              filters.status === s.value || (s.value === 'all' && !filters.status)
                ? 'bg-violet-600 border-violet-600 text-white'
                : 'border-gray-700 text-gray-400 hover:border-gray-600 bg-gray-900'
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
        {PRIORITY_OPTIONS.map(p => (
          <button
            key={p.value}
            onClick={() => onChange({ ...filters, priority: p.value })}
            className={`shrink-0 text-xs px-3 py-1.5 rounded-full font-medium transition-all border ${
              filters.priority === p.value || (p.value === 'all' && !filters.priority)
                ? 'bg-violet-600 border-violet-600 text-white'
                : 'border-gray-700 text-gray-400 hover:border-gray-600 bg-gray-900'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {categories.length > 0 && (
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
          <button
            onClick={() => onChange({ ...filters, category: 'all' })}
            className={`shrink-0 text-xs px-3 py-1.5 rounded-full font-medium border transition-all ${
              !filters.category || filters.category === 'all'
                ? 'bg-violet-600 border-violet-600 text-white'
                : 'border-gray-700 text-gray-400 hover:border-gray-600 bg-gray-900'
            }`}
          >
            All
          </button>
          {categories.map(c => (
            <button
              key={c.id}
              onClick={() => onChange({ ...filters, category: c.name })}
              className={`shrink-0 text-xs px-3 py-1.5 rounded-full font-medium border transition-all ${
                filters.category === c.name
                  ? 'text-white border-transparent'
                  : 'border-gray-700 text-gray-400 hover:border-gray-600 bg-gray-900'
              }`}
              style={filters.category === c.name ? { backgroundColor: c.color, borderColor: c.color } : {}}
            >
              {c.name}
            </button>
          ))}
        </div>
      )}

      {hasFilters && (
        <button onClick={clear} className="text-xs text-violet-400 hover:text-violet-300 flex items-center gap-1">
          <X size={12} />
          Clear filters
        </button>
      )}
    </div>
  )
}
