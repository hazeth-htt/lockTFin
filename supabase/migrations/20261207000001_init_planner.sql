-- LOCK TF IN: Projects -> Phases -> Project Tasks + Daily-only Todos & Web Push

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table if not exists public.projects (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) > 0),
  description text not null default '',
  color text not null default 'amber' check (color in ('amber', 'emerald', 'sky', 'rose', 'violet')),
  status text not null default 'active' check (status in ('active', 'completed', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists projects_user_id_idx
  on public.projects (user_id);

create trigger set_projects_updated_at
  before update on public.projects
  for each row execute function public.set_updated_at();

alter table public.projects enable row level security;

create policy "projects_select_own"
  on public.projects for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "projects_insert_own"
  on public.projects for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "projects_update_own"
  on public.projects for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "projects_delete_own"
  on public.projects for delete
  to authenticated
  using ((select auth.uid()) = user_id);

create table if not exists public.phases (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  project_id bigint not null references public.projects(id) on delete cascade,
  title text not null check (char_length(trim(title)) > 0),
  start_date date not null,
  end_date date not null,
  sort_order integer not null default 0,
  slip_count integer not null default 0 check (slip_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint phases_date_range_check check (end_date >= start_date)
);

create index if not exists phases_user_id_idx
  on public.phases (user_id);

create index if not exists phases_project_id_idx
  on public.phases (project_id);

create trigger set_phases_updated_at
  before update on public.phases
  for each row execute function public.set_updated_at();

alter table public.phases enable row level security;

create policy "phases_select_own"
  on public.phases for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "phases_insert_own"
  on public.phases for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "phases_update_own"
  on public.phases for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "phases_delete_own"
  on public.phases for delete
  to authenticated
  using ((select auth.uid()) = user_id);

create table if not exists public.project_tasks (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  project_id bigint not null references public.projects(id) on delete cascade,
  phase_id bigint not null references public.phases(id) on delete cascade,
  title text not null check (char_length(trim(title)) > 0),
  scheduled_date date not null,
  scheduled_time text,
  is_mit boolean not null default false,
  status text not null default 'todo' check (status in ('todo', 'done')),
  slip_count integer not null default 0 check (slip_count >= 0),
  last_reminded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists project_tasks_user_date_idx
  on public.project_tasks (user_id, scheduled_date);

create index if not exists project_tasks_project_id_idx
  on public.project_tasks (project_id);

create index if not exists project_tasks_phase_id_idx
  on public.project_tasks (phase_id);

create trigger set_project_tasks_updated_at
  before update on public.project_tasks
  for each row execute function public.set_updated_at();

alter table public.project_tasks enable row level security;

create policy "project_tasks_select_own"
  on public.project_tasks for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "project_tasks_insert_own"
  on public.project_tasks for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "project_tasks_update_own"
  on public.project_tasks for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "project_tasks_delete_own"
  on public.project_tasks for delete
  to authenticated
  using ((select auth.uid()) = user_id);

create table if not exists public.daily_todos (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  date_key date not null,
  title text not null check (char_length(trim(title)) > 0),
  scheduled_time text,
  status text not null default 'todo' check (status in ('todo', 'done')),
  last_reminded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists daily_todos_user_date_idx
  on public.daily_todos (user_id, date_key);

create trigger set_daily_todos_updated_at
  before update on public.daily_todos
  for each row execute function public.set_updated_at();

alter table public.daily_todos enable row level security;

create policy "daily_todos_select_own"
  on public.daily_todos for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "daily_todos_insert_own"
  on public.daily_todos for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "daily_todos_update_own"
  on public.daily_todos for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "daily_todos_delete_own"
  on public.daily_todos for delete
  to authenticated
  using ((select auth.uid()) = user_id);

create table if not exists public.push_subscriptions (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null,
  p256dh text not null,
  auth text not null,
  device_label text not null default 'iPhone PWA',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint push_subscriptions_user_endpoint_unique unique (user_id, endpoint)
);

create index if not exists push_subscriptions_user_id_idx
  on public.push_subscriptions (user_id);

create trigger set_push_subscriptions_updated_at
  before update on public.push_subscriptions
  for each row execute function public.set_updated_at();

alter table public.push_subscriptions enable row level security;

create policy "push_subscriptions_select_own"
  on public.push_subscriptions for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "push_subscriptions_insert_own"
  on public.push_subscriptions for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "push_subscriptions_update_own"
  on public.push_subscriptions for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "push_subscriptions_delete_own"
  on public.push_subscriptions for delete
  to authenticated
  using ((select auth.uid()) = user_id);

alter publication supabase_realtime add table
  public.projects,
  public.phases,
  public.project_tasks,
  public.daily_todos;
