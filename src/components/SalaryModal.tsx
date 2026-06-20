import { useState } from 'react'
import { X, Loader2 } from 'lucide-react'

interface Props {
  current: number
  currency: string
  profileName?: string
  onSave: (salary: number, currency: string) => Promise<void>
  onClose: () => void
}

const CURRENCIES = ['USD', 'EUR', 'GBP', 'INR', 'PKR', 'AED', 'SAR', 'CAD', 'AUD', 'MYR']

export default function SalaryModal({ current, currency: currentCurrency, profileName, onSave, onClose }: Props) {
  const [salary, setSalary] = useState(current > 0 ? current.toString() : '')
  const [currency, setCurrency] = useState(currentCurrency)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await onSave(parseFloat(salary), currency)
      onClose()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save')
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center">
      <div className="bg-gray-900 rounded-t-2xl sm:rounded-2xl w-full sm:max-w-sm">
        <div className="flex items-center justify-between p-4 border-b border-gray-800">
          <h2 className="text-base font-semibold text-white">{profileName ? `${profileName}'s Salary` : 'Monthly Salary'}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white p-1 rounded-lg hover:bg-gray-800">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          <div>
            <label className="text-xs text-gray-400 mb-1.5 block font-medium uppercase tracking-wide">Currency</label>
            <div className="flex flex-wrap gap-2">
              {CURRENCIES.map(c => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCurrency(c)}
                  className={`text-xs px-3 py-1.5 rounded-full font-medium border transition-all ${
                    currency === c
                      ? 'bg-violet-600 border-violet-600 text-white'
                      : 'border-gray-700 text-gray-400 bg-gray-800 hover:border-gray-600'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs text-gray-400 mb-1.5 block font-medium uppercase tracking-wide">Amount</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-medium text-sm">{currency}</span>
              <input
                type="number"
                value={salary}
                onChange={e => setSalary(e.target.value)}
                placeholder="0.00"
                required
                min="0"
                step="0.01"
                autoFocus
                className="w-full bg-gray-800 border border-gray-700 rounded-xl pl-14 pr-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-violet-500 text-xl font-bold"
              />
            </div>
          </div>

          {error && <p className="text-red-400 text-sm bg-red-400/10 rounded-xl p-3">{error}</p>}

          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 rounded-xl border border-gray-700 text-gray-300 hover:bg-gray-800 font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !salary}
              className="flex-1 py-3 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white font-medium flex items-center justify-center gap-2"
            >
              {loading && <Loader2 size={16} className="animate-spin" />}
              Save
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
