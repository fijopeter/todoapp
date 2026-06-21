export interface BudgetProfile {
  id: string
  user_id: string
  name: string
  monthly_salary: number
  currency: string
  avatar_color: string
  created_at: string
}

export interface Expense {
  id: string
  profile_id: string
  user_id: string
  title: string
  amount: number
  category: string
  date: string
  note: string | null
  created_at: string
}

export type Priority = 'low' | 'medium' | 'high' | 'urgent'
export type Status = 'todo' | 'in_progress' | 'done'
export type Recurrence = 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly'

export interface Todo {
  id: string
  user_id: string
  title: string
  description: string | null
  status: Status
  priority: Priority
  category: string | null
  due_date: string | null
  completed_at: string | null
  recurrence: Recurrence
  recurrence_days: string | null
  parent_id: string | null
  created_at: string
  updated_at: string
}

export interface Category {
  id: string
  user_id: string
  name: string
  color: string
  created_at: string
}

export interface Database {
  public: {
    Tables: {
      todos: {
        Row: Todo
        Insert: Omit<Todo, 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Omit<Todo, 'id' | 'user_id' | 'created_at'>>
      }
      categories: {
        Row: Category
        Insert: Omit<Category, 'id' | 'created_at'>
        Update: Partial<Omit<Category, 'id' | 'user_id' | 'created_at'>>
      }
    }
  }
}
