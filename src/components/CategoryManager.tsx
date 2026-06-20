import { useState } from 'react'
import { X, Plus, Loader2 } from 'lucide-react'
import type { Category } from '../types/database'

interface Props {
  categories: Category[]
  onAdd: (name: string, color: string) => Promise<void>
  onDelete: (id: string) => Promise<void>
  onClose: () => void
}

const PRESET_COLORS = [
  '#a78bfa', '#60a5fa', '#34d399', '#fb923c', '#f87171',
  '#e879f9', '#facc15', '#2dd4bf', '#f472b6', '#94a3b8',
]

export default function CategoryManager({ categories, onAdd, onDelete, onClose }: Props) {
  const [name, setName] = useState('')
  const [color, setColor] = useState(PRESET_COLORS[0])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    setLoading(true)
    setError('')
    try {
      await onAdd(name.trim(), color)
      setName('')
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to add category')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-gray-900 rounded-t-2xl sm:rounded-2xl w-full sm:max-w-md max-h-[85vh] overflow-y-auto">
        <div className="flex items-center justify-between p-4 border-b border-gray-800 sticky top-0 bg-gray-900">
          <h2 className="text-base font-semibold text-white">Categories</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white p-1 rounded-lg hover:bg-gray-800">
            <X size={20} />
          </button>
        </div>

        <div className="p-4 space-y-4">
          <form onSubmit={handleAdd} className="space-y-3">
            <div>
              <label className="text-xs text-gray-400 mb-1.5 block uppercase font-medium tracking-wide">Color</label>
              <div className="flex flex-wrap gap-2">
                {PRESET_COLORS.map(c => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    className={`w-8 h-8 rounded-full border-2 transition-all ${
                      color === c ? 'border-white scale-110' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="Category name"
                maxLength={30}
                className="flex-1 bg-gray-800 border border-gray-700 rounded-xl px-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-violet-500 text-sm"
              />
              <button
                type="submit"
                disabled={loading || !name.trim()}
                className="bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white px-4 py-2.5 rounded-xl flex items-center gap-1.5 text-sm font-medium transition-colors"
              >
                {loading ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
                Add
              </button>
            </div>
            {error && <p className="text-red-400 text-xs">{error}</p>}
          </form>

          <div className="space-y-2">
            <p className="text-xs text-gray-500 uppercase font-medium tracking-wide">Your categories</p>
            {categories.length === 0 ? (
              <p className="text-sm text-gray-600 py-4 text-center">No categories yet</p>
            ) : (
              categories.map(cat => (
                <div
                  key={cat.id}
                  className="flex items-center justify-between bg-gray-800 rounded-xl px-4 py-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: cat.color }} />
                    <span className="text-sm text-white">{cat.name}</span>
                  </div>
                  <button
                    onClick={() => onDelete(cat.id)}
                    className="text-gray-500 hover:text-red-400 transition-colors"
                  >
                    <X size={16} />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
