-- Trainingsapp – Initiales Schema
-- Ausführen im Supabase SQL-Editor (oder via `supabase db push`).

-- Nutzerprofil (1 Zeile pro Nutzer, Profilfelder als JSON)
create table if not exists public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null default '{}',
  updated_at timestamptz not null default now()
);

-- Trainingseinheiten; Sätze als JSON-Array (exerciseId, reps, weight, rpe, type)
create table if not exists public.workouts (
  id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  date timestamptz not null,
  duration_min integer,
  notes text,
  sets jsonb not null default '[]',
  updated_at timestamptz not null default now()
);
create index if not exists workouts_user_date_idx on public.workouts (user_id, date);

-- Eigene Übungen mit gewichteter Muskelzuordnung (muscles: [{muscle, weight}])
create table if not exists public.custom_exercises (
  id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  category text not null,
  equipment text not null,
  muscles jsonb not null default '[]',
  created_at timestamptz not null default now()
);
create index if not exists custom_exercises_user_idx on public.custom_exercises (user_id);

-- Row Level Security: jeder Nutzer sieht nur die eigenen Daten
alter table public.profiles enable row level security;
alter table public.workouts enable row level security;
alter table public.custom_exercises enable row level security;

create policy "profiles_own" on public.profiles
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "workouts_own" on public.workouts
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "custom_exercises_own" on public.custom_exercises
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
