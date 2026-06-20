import type { Todo } from '../types/database'

interface Props {
  todos: Todo[]
}

export default function StatsBar({ todos }: Props) {
  const total = todos.length
  const done = todos.filter(t => t.status === 'done').length
  const inProgress = todos.filter(t => t.status === 'in_progress').length
  const overdue = todos.filter(t => {
    if (!t.due_date || t.status === 'done') return false
    return new Date(t.due_date) < new Date()
  }).length

  const pct = total ? Math.round((done / total) * 100) : 0

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-2xl p-4">
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm text-gray-400">Progress</span>
        <span className="text-sm font-semibold text-white">{done}/{total} done</span>
      </div>
      <div className="w-full bg-gray-800 rounded-full h-2 mb-4">
        <div
          className="bg-violet-600 h-2 rounded-full transition-all duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>
      <div className="grid grid-cols-3 gap-3">
        <div className="text-center">
          <p className="text-xl font-bold text-white">{total - done}</p>
          <p className="text-xs text-gray-500 mt-0.5">Remaining</p>
        </div>
        <div className="text-center">
          <p className="text-xl font-bold text-yellow-400">{inProgress}</p>
          <p className="text-xs text-gray-500 mt-0.5">In Progress</p>
        </div>
        <div className="text-center">
          <p className="text-xl font-bold text-red-400">{overdue}</p>
          <p className="text-xs text-gray-500 mt-0.5">Overdue</p>
        </div>
      </div>
    </div>
  )
}
