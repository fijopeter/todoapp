import { useState } from 'react'
import { Check, Trash2, Pencil, Calendar, Tag, Clock, ChevronDown, ChevronUp, Repeat } from 'lucide-react'
import { format, isPast, isToday } from 'date-fns'
import type { Todo, Category } from '../types/database'

interface Props {
  todo: Todo
  categories: Category[]
  onToggle: (todo: Todo) => void
  onEdit: (todo: Todo) => void
  onDelete: (id: string) => void
}

const PRIORITY_STYLES = {
  low: 'bg-gray-600/30 text-gray-300 border-gray-600',
  medium: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
  high: 'bg-orange-500/20 text-orange-300 border-orange-500/30',
  urgent: 'bg-red-500/20 text-red-300 border-red-500/30',
}

const PRIORITY_DOT = {
  low: 'bg-gray-400',
  medium: 'bg-blue-400',
  high: 'bg-orange-400',
  urgent: 'bg-red-400',
}

const STATUS_STYLES = {
  todo: 'bg-gray-700 text-gray-300',
  in_progress: 'bg-yellow-500/20 text-yellow-300',
  done: 'bg-green-500/20 text-green-300',
}

export default function TodoCard({ todo, categories, onToggle, onEdit, onDelete }: Props) {
  const [expanded, setExpanded] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const isDone = todo.status === 'done'
  const categoryObj = categories.find(c => c.name === todo.category)

  const dueDate = todo.due_date ? new Date(todo.due_date) : null
  const isOverdue = dueDate && isPast(dueDate) && !isDone && !isToday(dueDate)
  const isDueToday = dueDate && isToday(dueDate) && !isDone

  const handleDelete = async () => {
    setDeleting(true)
    onDelete(todo.id)
  }

  return (
    <div className={`bg-gray-900 border rounded-2xl overflow-hidden transition-all ${
      isDone ? 'border-gray-800 opacity-60' : 'border-gray-800 hover:border-gray-700'
    } ${deleting ? 'opacity-30 scale-95' : ''}`}>
      <div className="p-4">
        <div className="flex items-start gap-3">
          <button
            onClick={() => onToggle(todo)}
            className={`mt-0.5 shrink-0 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${
              isDone
                ? 'bg-violet-600 border-violet-600'
                : 'border-gray-600 hover:border-violet-500'
            }`}
          >
            {isDone && <Check size={12} strokeWidth={3} className="text-white" />}
          </button>

          <div className="flex-1 min-w-0">
            <p className={`text-sm font-medium leading-snug ${isDone ? 'line-through text-gray-500' : 'text-white'}`}>
              {todo.title}
            </p>

            <div className="flex flex-wrap items-center gap-1.5 mt-2">
              <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full border ${PRIORITY_STYLES[todo.priority]}`}>
                <span className={`w-1.5 h-1.5 rounded-full ${PRIORITY_DOT[todo.priority]}`} />
                {todo.priority}
              </span>

              {todo.status !== 'todo' && (
                <span className={`text-xs px-2 py-0.5 rounded-full ${STATUS_STYLES[todo.status]}`}>
                  {todo.status === 'in_progress' ? 'In progress' : 'Done'}
                </span>
              )}

              {todo.category && (
                <span
                  className="text-xs px-2 py-0.5 rounded-full flex items-center gap-1"
                  style={{
                    backgroundColor: categoryObj ? `${categoryObj.color}20` : '#6b728020',
                    color: categoryObj ? categoryObj.color : '#9ca3af',
                  }}
                >
                  <Tag size={9} />
                  {todo.category}
                </span>
              )}

              {dueDate && (
                <span className={`text-xs px-2 py-0.5 rounded-full flex items-center gap-1 ${
                  isOverdue
                    ? 'bg-red-500/20 text-red-300'
                    : isDueToday
                    ? 'bg-yellow-500/20 text-yellow-300'
                    : 'bg-gray-800 text-gray-400'
                }`}>
                  <Calendar size={9} />
                  {isOverdue ? 'Overdue · ' : isDueToday ? 'Today · ' : ''}
                  {format(dueDate, 'MMM d')}
                </span>
              )}

              {todo.recurrence !== 'none' && (
                <span className="text-xs px-2 py-0.5 rounded-full flex items-center gap-1 bg-violet-500/20 text-violet-300">
                  <Repeat size={9} />
                  {todo.recurrence === 'weekly' && todo.recurrence_days
                    ? todo.recurrence_days.split(',').map(d => ['Su','Mo','Tu','We','Th','Fr','Sa'][Number(d)]).join(' ')
                    : todo.recurrence}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0 ml-1">
            {todo.description && (
              <button
                onClick={() => setExpanded(v => !v)}
                className="text-gray-500 hover:text-gray-300 p-1"
              >
                {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              </button>
            )}
            <button
              onClick={() => onEdit(todo)}
              className="text-gray-500 hover:text-violet-400 p-1"
            >
              <Pencil size={15} />
            </button>
            <button
              onClick={handleDelete}
              className="text-gray-500 hover:text-red-400 p-1"
            >
              <Trash2 size={15} />
            </button>
          </div>
        </div>

        {expanded && todo.description && (
          <div className="mt-3 ml-9 text-sm text-gray-400 leading-relaxed">
            {todo.description}
          </div>
        )}
      </div>

      {todo.completed_at && isDone && (
        <div className="px-4 pb-3 ml-9 flex items-center gap-1 text-xs text-gray-600">
          <Clock size={10} />
          Completed {format(new Date(todo.completed_at), 'MMM d, yyyy')}
        </div>
      )}
    </div>
  )
}
