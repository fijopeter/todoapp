import { useState, useMemo } from 'react'
import { Plus, Pencil, Trash2, Wallet, TrendingDown, ChevronDown, ChevronUp, Loader2, AlertCircle, UserPlus, X, ChevronLeft, ChevronRight } from 'lucide-react'
import { format, startOfMonth, endOfMonth, isWithinInterval, addMonths, subMonths, isSameMonth } from 'date-fns'
import type { User } from '@supabase/supabase-js'
import type { BudgetProfile, Expense } from '../types/database'
import { useBudget, useProfileExpenses, useMonthSalary } from '../hooks/useBudget'
import ExpenseForm from './ExpenseForm'
import SalaryModal from './SalaryModal'

interface Props {
  user: User
}

const CATEGORY_COLORS: Record<string, string> = {
  Food: '#f97316', Transport: '#3b82f6', Housing: '#8b5cf6',
  Health: '#10b981', Shopping: '#ec4899', Entertainment: '#f59e0b',
  Education: '#06b6d4', Utilities: '#6b7280', Other: '#9ca3af',
}

const AVATAR_COLORS = [
  '#a78bfa', '#f472b6', '#60a5fa', '#34d399',
  '#fb923c', '#f87171', '#facc15', '#2dd4bf',
]

function fmt(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency', currency,
      minimumFractionDigits: 0, maximumFractionDigits: 2,
    }).format(amount)
  } catch {
    return `${currency} ${amount.toFixed(2)}`
  }
}

// ── Add Profile Modal ──────────────────────────────────────
function AddProfileModal({ onSave, onClose }: {
  onSave: (name: string, color: string, currency: string) => Promise<void>
  onClose: () => void
}) {
  const [name, setName] = useState('')
  const [color, setColor] = useState(AVATAR_COLORS[0])
  const [currency, setCurrency] = useState('USD')
  const [loading, setLoading] = useState(false)
  const CURRENCIES = ['USD', 'EUR', 'GBP', 'INR', 'PKR', 'AED', 'SAR', 'CAD', 'AUD', 'MYR']

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    setLoading(true)
    await onSave(name.trim(), color, currency)
    onClose()
  }

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center">
      <div className="bg-gray-900 rounded-t-2xl sm:rounded-2xl w-full sm:max-w-sm">
        <div className="flex items-center justify-between p-4 border-b border-gray-800">
          <h2 className="text-base font-semibold text-white">Add Profile</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white p-1 rounded-lg hover:bg-gray-800"><X size={20} /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          <div>
            <label className="text-xs text-gray-400 mb-1.5 block uppercase font-medium tracking-wide">Name</label>
            <input
              type="text" value={name} onChange={e => setName(e.target.value)}
              placeholder="e.g. John" required autoFocus maxLength={20}
              className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-violet-500"
            />
          </div>
          <div>
            <label className="text-xs text-gray-400 mb-2 block uppercase font-medium tracking-wide">Color</label>
            <div className="flex gap-2 flex-wrap">
              {AVATAR_COLORS.map(c => (
                <button key={c} type="button" onClick={() => setColor(c)}
                  className={`w-8 h-8 rounded-full border-2 transition-all ${color === c ? 'border-white scale-110' : 'border-transparent'}`}
                  style={{ backgroundColor: c }} />
              ))}
            </div>
          </div>
          <div>
            <label className="text-xs text-gray-400 mb-2 block uppercase font-medium tracking-wide">Currency</label>
            <div className="flex flex-wrap gap-2">
              {CURRENCIES.map(c => (
                <button key={c} type="button" onClick={() => setCurrency(c)}
                  className={`text-xs px-3 py-1.5 rounded-full border font-medium transition-all ${currency === c ? 'bg-violet-600 border-violet-600 text-white' : 'border-gray-700 text-gray-400 bg-gray-800'}`}>
                  {c}
                </button>
              ))}
            </div>
          </div>
          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose} className="flex-1 py-3 rounded-xl border border-gray-700 text-gray-300 hover:bg-gray-800 font-medium">Cancel</button>
            <button type="submit" disabled={loading || !name.trim()}
              className="flex-1 py-3 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white font-medium flex items-center justify-center gap-2">
              {loading && <Loader2 size={16} className="animate-spin" />} Add
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── Profile View (salary + expenses for one profile) ───────
function ProfileView({ profile, userId, selectedMonth }: {
  profile: BudgetProfile
  userId: string
  selectedMonth: Date
}) {
  const { expensesQuery, addExpense, updateExpense, deleteExpense } = useProfileExpenses(profile.id, userId)
  const { salary, saveSalary } = useMonthSalary(profile.id, userId, selectedMonth)
  const [showExpenseForm, setShowExpenseForm] = useState(false)
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null)
  const [showSalaryModal, setShowSalaryModal] = useState(false)
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({})

  const currency = profile.currency
  const expenses = expensesQuery.data ?? []

  const monthStart = startOfMonth(selectedMonth)
  const monthEnd = endOfMonth(selectedMonth)

  const thisMonth = useMemo(() =>
    expenses.filter(e => isWithinInterval(new Date(e.date), { start: monthStart, end: monthEnd })),
    [expenses, monthStart, monthEnd]
  )

  const totalSpent = useMemo(() => thisMonth.reduce((s, e) => s + Number(e.amount), 0), [thisMonth])
  const balance = salary - totalSpent
  const spentPct = salary > 0 ? Math.min((totalSpent / salary) * 100, 100) : 0

  // Only show expenses for the selected month in the list
  const grouped = useMemo(() => {
    const map: Record<string, Expense[]> = {}
    for (const e of thisMonth) {
      const key = format(new Date(e.date), 'MMMM yyyy')
      if (!map[key]) map[key] = []
      map[key].push(e)
    }
    return Object.entries(map)
  }, [thisMonth])

  const toggleGroup = (key: string) =>
    setExpandedGroups(prev => ({ ...prev, [key]: !prev[key] }))

  return (
    <div className="space-y-4 pb-40">
      {/* Salary card */}
      <button onClick={() => setShowSalaryModal(true)}
        className="w-full rounded-2xl p-5 text-left active:scale-[0.98] transition-transform"
        style={{ background: `linear-gradient(135deg, ${profile.avatar_color}cc, ${profile.avatar_color}66)` }}>
        <div className="flex items-center justify-between mb-1">
          <span className="text-white/80 text-sm font-medium">Monthly Salary</span>
          <Wallet size={18} className="text-white/60" />
        </div>
        <p className="text-3xl font-bold text-white">{fmt(salary, currency)}</p>
        {salary === 0 && <p className="text-white/60 text-xs mt-1">Tap to set salary</p>}
      </button>

      {/* This month overview */}
      <div className="bg-gray-900 border border-gray-800 rounded-2xl p-4">
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm text-gray-400 font-medium">{format(selectedMonth, 'MMMM yyyy')}</span>
          <span className="text-xs text-gray-500">{thisMonth.length} expenses</span>
        </div>
        <div className="w-full bg-gray-800 rounded-full h-2.5 mb-4">
          <div
            className={`h-2.5 rounded-full transition-all duration-500 ${spentPct >= 90 ? 'bg-red-500' : spentPct >= 70 ? 'bg-orange-500' : 'bg-violet-500'}`}
            style={{ width: `${spentPct}%` }}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-gray-800 rounded-xl p-3">
            <div className="flex items-center gap-1.5 mb-1">
              <TrendingDown size={14} className="text-red-400" />
              <span className="text-xs text-gray-400">Spent</span>
            </div>
            <p className="text-lg font-bold text-red-400">{fmt(totalSpent, currency)}</p>
          </div>
          <div className="bg-gray-800 rounded-xl p-3">
            <div className="flex items-center gap-1.5 mb-1">
              <Wallet size={14} className={balance >= 0 ? 'text-green-400' : 'text-red-400'} />
              <span className="text-xs text-gray-400">Balance</span>
            </div>
            <p className={`text-lg font-bold ${balance >= 0 ? 'text-green-400' : 'text-red-400'}`}>{fmt(balance, currency)}</p>
          </div>
        </div>

        {/* Category bars */}
        {thisMonth.length > 0 && (
          <div className="mt-4 space-y-2">
            {Object.entries(
              thisMonth.reduce((acc, e) => { acc[e.category] = (acc[e.category] ?? 0) + Number(e.amount); return acc }, {} as Record<string, number>)
            ).sort(([, a], [, b]) => b - a).map(([cat, total]) => (
              <div key={cat} className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: CATEGORY_COLORS[cat] ?? '#9ca3af' }} />
                <span className="text-xs text-gray-400 flex-1">{cat}</span>
                <div className="h-1.5 rounded-full flex-[2]" style={{ backgroundColor: `${CATEGORY_COLORS[cat] ?? '#9ca3af'}25` }}>
                  <div className="h-1.5 rounded-full" style={{ backgroundColor: CATEGORY_COLORS[cat] ?? '#9ca3af', width: `${(total / totalSpent) * 100}%` }} />
                </div>
                <span className="text-xs text-gray-300 font-medium w-20 text-right">{fmt(total, currency)}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Loading / error / empty */}
      {expensesQuery.isLoading && <div className="flex justify-center py-8"><Loader2 size={22} className="animate-spin text-violet-500" /></div>}
      {expensesQuery.error && (
        <div className="flex items-center gap-2 text-red-400 bg-red-400/10 rounded-xl p-4">
          <AlertCircle size={16} /><span className="text-sm">Failed to load expenses</span>
        </div>
      )}
      {!expensesQuery.isLoading && expenses.length === 0 && (
        <p className="text-center text-gray-600 text-sm py-8">No expenses yet. Tap + to add one.</p>
      )}

      {/* Grouped expense list */}
      {grouped.map(([month, items]) => {
        const isOpen = expandedGroups[month] !== false
        const monthTotal = items.reduce((s, e) => s + Number(e.amount), 0)
        return (
          <div key={month} className="space-y-1">
            <button onClick={() => toggleGroup(month)} className="w-full flex items-center justify-between px-1 py-1">
              <span className="text-xs font-semibold text-gray-400 uppercase tracking-wide">{month}</span>
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-500">{fmt(monthTotal, currency)}</span>
                {isOpen ? <ChevronUp size={14} className="text-gray-600" /> : <ChevronDown size={14} className="text-gray-600" />}
              </div>
            </button>
            {isOpen && items.map(exp => (
              <div key={exp.id} className="bg-gray-900 border border-gray-800 rounded-xl px-4 py-3 flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                  style={{ backgroundColor: `${CATEGORY_COLORS[exp.category] ?? '#9ca3af'}20` }}>
                  <span className="text-sm font-bold" style={{ color: CATEGORY_COLORS[exp.category] ?? '#9ca3af' }}>{exp.category[0]}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-white truncate">{exp.title}</p>
                  <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                    <span className="text-xs text-gray-500">{exp.category}</span>
                    <span className="text-xs text-gray-700">·</span>
                    <span className="text-xs text-gray-500">{format(new Date(exp.date), 'MMM d')}</span>
                    {exp.note && <><span className="text-xs text-gray-700">·</span><span className="text-xs text-gray-600 truncate">{exp.note}</span></>}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <span className="text-sm font-semibold text-red-400 mr-1">{fmt(exp.amount, currency)}</span>
                  <button onClick={() => { setEditingExpense(exp); setShowExpenseForm(true) }} className="text-gray-600 hover:text-violet-400 p-1"><Pencil size={14} /></button>
                  <button onClick={() => deleteExpense.mutate(exp.id)} className="text-gray-600 hover:text-red-400 p-1"><Trash2 size={14} /></button>
                </div>
              </div>
            ))}
          </div>
        )
      })}

      {/* FAB */}
      <button
        onClick={() => { setEditingExpense(null); setShowExpenseForm(true) }}
        className="fixed right-4 w-14 h-14 text-white rounded-2xl shadow-lg flex items-center justify-center transition-all z-20 active:scale-95"
        style={{ bottom: 'calc(4.5rem + env(safe-area-inset-bottom, 0px))', backgroundColor: profile.avatar_color }}
      >
        <Plus size={24} strokeWidth={2.5} />
      </button>

      {showExpenseForm && (
        <ExpenseForm
          onSubmit={async data => {
            if (editingExpense) await updateExpense.mutateAsync({ id: editingExpense.id, ...data })
            else await addExpense.mutateAsync(data)
          }}
          onClose={() => { setShowExpenseForm(false); setEditingExpense(null) }}
          initial={editingExpense ?? undefined}
          currency={currency}
        />
      )}

      {showSalaryModal && (
        <SalaryModal
          current={salary}
          currency={currency}
          profileName={profile.name}
          onSave={(amount, cur) => saveSalary.mutateAsync({ amount, currency: cur })}
          onClose={() => setShowSalaryModal(false)}
        />
      )}
    </div>
  )
}

// ── Main BudgetPage ────────────────────────────────────────
export default function BudgetPage({ user }: Props) {
  const { profilesQuery, addProfile } = useBudget(user.id)
  const [activeProfileId, setActiveProfileId] = useState<string | null>(null)
  const [showAddProfile, setShowAddProfile] = useState(false)
  const [selectedMonth, setSelectedMonth] = useState(new Date())

  const isCurrentMonth = isSameMonth(selectedMonth, new Date())
  const maxMonth = addMonths(new Date(), 5)
  const isMaxMonth = isSameMonth(selectedMonth, maxMonth)

  const profiles = profilesQuery.data ?? []
  const activeProfile = profiles.find(p => p.id === activeProfileId) ?? profiles[0] ?? null

  // Keep active profile in sync when profiles load
  if (profiles.length > 0 && !activeProfileId) {
    setActiveProfileId(profiles[0].id)
  }

  if (profilesQuery.isLoading) {
    return <div className="flex flex-1 items-center justify-center"><Loader2 size={24} className="animate-spin text-violet-500" /></div>
  }

  return (
    <div className="flex flex-col flex-1 min-h-0">
      {/* Profile tabs + month navigator */}
      <div className="flex items-center gap-2 px-4 pt-3 pb-1">
        {/* Profile tabs - scrollable */}
        <div className="flex items-center gap-2 overflow-x-auto scrollbar-none flex-1 min-w-0">
          {profiles.map(p => (
            <button
              key={p.id}
              onClick={() => setActiveProfileId(p.id)}
              className={`shrink-0 flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium border transition-all ${
                activeProfile?.id === p.id
                  ? 'text-white border-transparent'
                  : 'border-gray-700 text-gray-400 bg-gray-900 hover:border-gray-600'
              }`}
              style={activeProfile?.id === p.id ? { backgroundColor: p.avatar_color, borderColor: p.avatar_color } : {}}
            >
              <span
                className="w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
                style={{ backgroundColor: activeProfile?.id === p.id ? 'rgba(255,255,255,0.3)' : p.avatar_color }}
              >
                {p.name[0].toUpperCase()}
              </span>
              {p.name}
            </button>
          ))}
          <button
            onClick={() => setShowAddProfile(true)}
            className="shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-medium border border-dashed border-gray-700 text-gray-500 hover:border-gray-500 hover:text-gray-300 transition-colors"
          >
            <UserPlus size={14} />
            Add
          </button>
        </div>

        {/* Month navigator */}
        <div className="shrink-0 flex items-center gap-1 bg-gray-900 border border-gray-800 rounded-full px-1 py-1">
          <button
            onClick={() => setSelectedMonth(m => subMonths(m, 1))}
            className="w-7 h-7 flex items-center justify-center text-gray-400 hover:text-white hover:bg-gray-800 rounded-full transition-colors"
          >
            <ChevronLeft size={14} />
          </button>
          <button
            onClick={() => setSelectedMonth(new Date())}
            className={`text-xs font-medium px-1 transition-colors min-w-[72px] text-center ${isCurrentMonth ? 'text-violet-400' : 'text-gray-300 hover:text-white'}`}
          >
            {format(selectedMonth, 'MMM yyyy')}
          </button>
          <button
            onClick={() => setSelectedMonth(m => addMonths(m, 1))}
            disabled={isMaxMonth}
            className="w-7 h-7 flex items-center justify-center text-gray-400 hover:text-white hover:bg-gray-800 rounded-full transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
          >
            <ChevronRight size={14} />
          </button>
        </div>
      </div>

      {/* Balance pinned above tabs */}
      {activeProfile && (
        <div className="fixed bottom-16 left-0 right-0 max-w-lg mx-auto px-4 z-10 pointer-events-none">
          <div
            className="rounded-2xl px-5 py-3 flex items-center justify-between shadow-xl border"
            style={{
              backgroundColor: `${activeProfile.avatar_color}20`,
              borderColor: `${activeProfile.avatar_color}40`,
            }}
          >
            <span className="text-sm text-gray-300 font-medium">{activeProfile.name}'s balance</span>
            <span className="text-lg font-bold text-white">
              {/* Balance is computed inside ProfileView, just show profile color */}
            </span>
          </div>
        </div>
      )}

      {/* Active profile content */}
      <div className="flex-1 overflow-y-auto px-4 py-3">
        {activeProfile ? (
          <ProfileView
            key={activeProfile.id}
            profile={activeProfile}
            userId={user.id}
            selectedMonth={selectedMonth}
          />
        ) : (
          <div className="text-center py-16 text-gray-600 text-sm">No profiles yet</div>
        )}
      </div>

      {showAddProfile && (
        <AddProfileModal
          onSave={(name, color, currency) => addProfile.mutateAsync({ name, avatar_color: color, currency })}
          onClose={() => setShowAddProfile(false)}
        />
      )}

    </div>
  )
}
