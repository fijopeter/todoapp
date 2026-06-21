-- Run this in your Supabase SQL Editor
-- IMPORTANT: Also enable "Allow anonymous sign-ins" in:
--   Supabase Dashboard → Authentication → Providers → Anonymous

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- Categories table
create table if not exists public.categories (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  name text not null,
  color text not null default '#a78bfa',
  created_at timestamptz default now() not null,
  unique(user_id, name)
);

-- Todos table
create table if not exists public.todos (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  title text not null,
  description text,
  status text not null default 'todo' check (status in ('todo', 'in_progress', 'done')),
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high', 'urgent')),
  category text,
  due_date timestamptz,
  completed_at timestamptz,
  recurrence text not null default 'none' check (recurrence in ('none', 'daily', 'weekly', 'monthly', 'yearly')),
  recurrence_days text,
  parent_id uuid references public.todos(id) on delete set null,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

-- Row Level Security
alter table public.todos enable row level security;
alter table public.categories enable row level security;

-- Policies: users can only access their own data
create policy "todos_select" on public.todos for select using (auth.uid() = user_id);
create policy "todos_insert" on public.todos for insert with check (auth.uid() = user_id);
create policy "todos_update" on public.todos for update using (auth.uid() = user_id);
create policy "todos_delete" on public.todos for delete using (auth.uid() = user_id);

create policy "categories_select" on public.categories for select using (auth.uid() = user_id);
create policy "categories_insert" on public.categories for insert with check (auth.uid() = user_id);
create policy "categories_update" on public.categories for update using (auth.uid() = user_id);
create policy "categories_delete" on public.categories for delete using (auth.uid() = user_id);

-- Indexes for performance
create index if not exists todos_user_id_idx on public.todos(user_id);
create index if not exists todos_status_idx on public.todos(status);
create index if not exists todos_priority_idx on public.todos(priority);
create index if not exists todos_due_date_idx on public.todos(due_date);
create index if not exists categories_user_id_idx on public.categories(user_id);

-- Auto-update updated_at
create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger todos_updated_at
  before update on public.todos
  for each row execute function update_updated_at();

-- ───────────────────────────────────────────────
-- BUDGET FEATURE
-- ───────────────────────────────────────────────

-- Budget profiles (e.g. Fijo, Henna — each with their own salary + expenses)
create table if not exists public.budget_profiles (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  name text not null,
  monthly_salary numeric(12,2) not null default 0,
  currency text not null default 'USD',
  avatar_color text not null default '#a78bfa',
  created_at timestamptz default now() not null,
  unique(user_id, name)
);

-- Expenses (each linked to a profile)
create table if not exists public.expenses (
  id uuid default uuid_generate_v4() primary key,
  profile_id uuid references public.budget_profiles(id) on delete cascade not null,
  user_id uuid references auth.users(id) on delete cascade not null,
  title text not null,
  amount numeric(12,2) not null,
  category text not null default 'Other',
  date date not null default current_date,
  note text,
  created_at timestamptz default now() not null
);

-- RLS
alter table public.budget_profiles enable row level security;
alter table public.expenses enable row level security;

create policy "profiles_select" on public.budget_profiles for select using (auth.uid() = user_id);
create policy "profiles_insert" on public.budget_profiles for insert with check (auth.uid() = user_id);
create policy "profiles_update" on public.budget_profiles for update using (auth.uid() = user_id);
create policy "profiles_delete" on public.budget_profiles for delete using (auth.uid() = user_id);

create policy "expenses_select" on public.expenses for select using (auth.uid() = user_id);
create policy "expenses_insert" on public.expenses for insert with check (auth.uid() = user_id);
create policy "expenses_update" on public.expenses for update using (auth.uid() = user_id);
create policy "expenses_delete" on public.expenses for delete using (auth.uid() = user_id);

-- Per-month salary (each profile can have a different salary each month)
create table if not exists public.monthly_salaries (
  id uuid default uuid_generate_v4() primary key,
  profile_id uuid references public.budget_profiles(id) on delete cascade not null,
  user_id uuid references auth.users(id) on delete cascade not null,
  month date not null,
  amount numeric(12,2) not null default 0,
  unique(profile_id, month)
);

alter table public.monthly_salaries enable row level security;
create policy "msalary_select" on public.monthly_salaries for select using (auth.uid() = user_id);
create policy "msalary_insert" on public.monthly_salaries for insert with check (auth.uid() = user_id);
create policy "msalary_update" on public.monthly_salaries for update using (auth.uid() = user_id);
create policy "msalary_delete" on public.monthly_salaries for delete using (auth.uid() = user_id);

-- Indexes
create index if not exists budget_profiles_user_id_idx on public.budget_profiles(user_id);
create index if not exists expenses_profile_id_idx on public.expenses(profile_id);
create index if not exists expenses_user_id_idx on public.expenses(user_id);
create index if not exists expenses_date_idx on public.expenses(date);
create index if not exists monthly_salaries_profile_month_idx on public.monthly_salaries(profile_id, month);
