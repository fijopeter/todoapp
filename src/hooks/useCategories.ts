import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import type { Category } from '../types/database'

export function useCategories(userId: string) {
  const qc = useQueryClient()

  const categoriesQuery = useQuery({
    queryKey: ['categories', userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .eq('user_id', userId)
        .order('name')
      if (error) throw error
      return data as Category[]
    },
    enabled: !!userId,
  })

  const addCategory = useMutation({
    mutationFn: async (cat: { name: string; color: string }) => {
      const { data, error } = await supabase
        .from('categories')
        .insert({ ...cat, user_id: userId })
        .select()
        .single()
      if (error) throw error
      return data
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['categories', userId] }),
  })

  const deleteCategory = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('categories').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['categories', userId] }),
  })

  return { categoriesQuery, addCategory, deleteCategory }
}
