import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { format, startOfMonth } from 'date-fns'
import { supabase } from '../lib/supabase'
import type { BudgetProfile, Expense } from '../types/database'

const DEFAULT_PROFILES = [
  { name: 'Fijo', avatar_color: '#a78bfa', currency: 'USD' },
  { name: 'Henna', avatar_color: '#f472b6', currency: 'USD' },
]

export function useBudget(userId: string) {
  const qc = useQueryClient()

  const profilesQuery = useQuery({
    queryKey: ['budget_profiles', userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('budget_profiles')
        .select('*')
        .eq('user_id', userId)
        .order('created_at')
      if (error) throw error

      // Auto-seed Fijo and Henna on first use
      if ((data as BudgetProfile[]).length === 0) {
        const { data: seeded, error: seedErr } = await supabase
          .from('budget_profiles')
          .insert(DEFAULT_PROFILES.map(p => ({ ...p, user_id: userId, monthly_salary: 0 })))
          .select()
        if (seedErr) throw seedErr
        return seeded as BudgetProfile[]
      }

      return data as BudgetProfile[]
    },
    enabled: !!userId,
  })

  const addProfile = useMutation({
    mutationFn: async (p: { name: string; avatar_color: string; currency: string }) => {
      const { error } = await supabase
        .from('budget_profiles')
        .insert({ ...p, user_id: userId, monthly_salary: 0 })
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['budget_profiles', userId] }),
  })

  const updateProfile = useMutation({
    mutationFn: async ({ id, ...data }: Partial<BudgetProfile> & { id: string }) => {
      const { error } = await supabase.from('budget_profiles').update(data).eq('id', id)
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['budget_profiles', userId] }),
  })

  const deleteProfile = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('budget_profiles').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['budget_profiles', userId] }),
  })

  return { profilesQuery, addProfile, updateProfile, deleteProfile }
}

export function useProfileExpenses(profileId: string, userId: string) {
  const qc = useQueryClient()

  const expensesQuery = useQuery({
    queryKey: ['expenses', profileId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('expenses')
        .select('*')
        .eq('profile_id', profileId)
        .order('date', { ascending: false })
        .order('created_at', { ascending: false })
      if (error) throw error
      return data as Expense[]
    },
    enabled: !!profileId,
  })

  const addExpense = useMutation({
    mutationFn: async (expense: Omit<Expense, 'id' | 'profile_id' | 'user_id' | 'created_at'>) => {
      const { error } = await supabase
        .from('expenses')
        .insert({ ...expense, profile_id: profileId, user_id: userId })
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['expenses', profileId] }),
  })

  const updateExpense = useMutation({
    mutationFn: async ({ id, ...data }: Partial<Expense> & { id: string }) => {
      const { error } = await supabase.from('expenses').update(data).eq('id', id)
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['expenses', profileId] }),
  })

  const deleteExpense = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('expenses').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['expenses', profileId] }),
  })

  return { expensesQuery, addExpense, updateExpense, deleteExpense }
}

export function useMonthSalary(profileId: string, userId: string, month: Date) {
  const qc = useQueryClient()
  const monthKey = format(startOfMonth(month), 'yyyy-MM-dd')

  const salaryQuery = useQuery({
    queryKey: ['month_salary', profileId, monthKey],
    queryFn: async () => {
      const { data } = await supabase
        .from('monthly_salaries')
        .select('amount')
        .eq('profile_id', profileId)
        .eq('month', monthKey)
        .single()
      return data ? Number(data.amount) : 0
    },
    enabled: !!profileId,
  })

  const saveSalary = useMutation({
    mutationFn: async ({ amount, currency }: { amount: number; currency: string }) => {
      // Save currency on the profile (shared across months)
      await supabase.from('budget_profiles').update({ currency }).eq('id', profileId)
      // Upsert the salary for this specific month
      const { error } = await supabase.from('monthly_salaries').upsert({
        profile_id: profileId,
        user_id: userId,
        month: monthKey,
        amount,
      }, { onConflict: 'profile_id,month' })
      if (error) throw error
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['month_salary', profileId, monthKey] })
      qc.invalidateQueries({ queryKey: ['budget_profiles', userId] })
    },
  })

  return { salary: salaryQuery.data ?? 0, saveSalary }
}
