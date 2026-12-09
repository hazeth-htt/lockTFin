-- Realtime postgres_changes only delivers DELETE events that are filtered on a
-- non-primary-key column (the app filters on user_id) when replica identity is full.
alter table public.projects replica identity full;
alter table public.phases replica identity full;
alter table public.project_tasks replica identity full;
alter table public.daily_todos replica identity full;
