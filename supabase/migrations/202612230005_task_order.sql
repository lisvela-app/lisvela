alter table public.tasks add column if not exists created_at timestamptz not null default now();
create index if not exists tasks_list_created_idx on public.tasks(list_id, created_at);
