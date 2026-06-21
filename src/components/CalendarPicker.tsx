import { useState } from 'react'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import {
  startOfMonth, endOfMonth, startOfWeek, endOfWeek,
  eachDayOfInterval, isSameMonth, isSameDay, isToday,
  addMonths, subMonths, format,
} from 'date-fns'
import type { Todo } from '../types/database'

interface Props {
  selectedDate: Date
  todos: Todo[]
  onSelect: (date: Date) => void
  onClose: () => void
}

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']

export default function CalendarPicker({ selectedDate, todos, onSelect, onClose }: Props) {
  const [viewMonth, setViewMonth] = useState(new Date(selectedDate))

  // Build set of date strings that have tasks
  const taskDays = new Set(
    todos
      .filter(t => t.due_date)
      .map(t => format(new Date(t.due_date!), 'yyyy-MM-dd'))
  )

  // Days to render (full weeks covering the month)
  const days = eachDayOfInterval({
    start: startOfWeek(startOfMonth(viewMonth)),
    end: endOfWeek(endOfMonth(viewMonth)),
  })

  const handleSelect = (day: Date) => {
    onSelect(day)
    onClose()
  }

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center">
      <div className="bg-gray-900 rounded-t-2xl sm:rounded-2xl w-full sm:max-w-sm">
        {/* Header */}
        <div className="flex items-center justify-between px-4 pt-4 pb-2">
          <button
            onClick={() => setViewMonth(m => subMonths(m, 1))}
            className="w-8 h-8 flex items-center justify-center text-gray-400 hover:text-white hover:bg-gray-800 rounded-xl transition-colors"
          >
            <ChevronLeft size={18} />
          </button>

          <button
            onClick={() => setViewMonth(new Date())}
            className="text-sm font-semibold text-white hover:text-violet-400 transition-colors"
          >
            {format(viewMonth, 'MMMM yyyy')}
          </button>

          <div className="flex items-center gap-1">
            <button
              onClick={() => setViewMonth(m => addMonths(m, 1))}
              className="w-8 h-8 flex items-center justify-center text-gray-400 hover:text-white hover:bg-gray-800 rounded-xl transition-colors"
            >
              <ChevronRight size={18} />
            </button>
            <button
              onClick={onClose}
              className="w-8 h-8 flex items-center justify-center text-gray-500 hover:text-white hover:bg-gray-800 rounded-xl transition-colors ml-1"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Weekday labels */}
        <div className="grid grid-cols-7 px-3 mb-1">
          {WEEKDAYS.map(d => (
            <div key={d} className="text-center text-xs text-gray-600 font-medium py-1">
              {d}
            </div>
          ))}
        </div>

        {/* Day grid */}
        <div className="grid grid-cols-7 px-3 pb-5 gap-y-1">
          {days.map(day => {
            const isSelected = isSameDay(day, selectedDate)
            const isCurrentDay = isToday(day)
            const inMonth = isSameMonth(day, viewMonth)
            const hasTask = taskDays.has(format(day, 'yyyy-MM-dd'))

            return (
              <button
                key={day.toISOString()}
                onClick={() => handleSelect(day)}
                className={`relative flex flex-col items-center justify-center h-10 rounded-xl transition-all ${
                  isSelected
                    ? 'bg-violet-600 text-white'
                    : isCurrentDay
                    ? 'bg-gray-800 text-violet-400 font-semibold'
                    : inMonth
                    ? 'text-gray-300 hover:bg-gray-800'
                    : 'text-gray-700 hover:bg-gray-800/50'
                }`}
              >
                <span className="text-sm leading-none">{format(day, 'd')}</span>
                {/* Task dot */}
                {hasTask && (
                  <span className={`absolute bottom-1 w-1 h-1 rounded-full ${
                    isSelected ? 'bg-white/60' : 'bg-violet-500'
                  }`} />
                )}
              </button>
            )
          })}
        </div>

        {/* Today shortcut */}
        <div className="border-t border-gray-800 px-4 py-3">
          <button
            onClick={() => handleSelect(new Date())}
            className="w-full text-sm text-violet-400 hover:text-violet-300 font-medium transition-colors"
          >
            Go to Today
          </button>
        </div>
      </div>
    </div>
  )
}
