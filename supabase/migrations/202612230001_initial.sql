create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create table public.lists (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (length(trim(title)) between 1 and 500),
  source_id text,
  created_at timestamptz not null default now(),
  unique (owner_id, source_id)
);
create table public.list_members (
  list_id uuid not null references public.lists(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  primary key (list_id, user_id)
);
create index list_members_user_idx on public.list_members(user_id);
create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  list_id uuid not null references public.lists(id) on delete cascade,
  source_id text,
  title text not null check (length(trim(title)) between 1 and 1000),
  completed boolean not null default false,
  due_at jsonb,
  version integer not null default 1,
  created_at timestamptz not null default now(),
  unique (list_id, source_id)
);
create index tasks_list_idx on public.tasks(list_id);
create table public.steps (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks(id) on delete cascade,
  title text not null check (length(trim(title)) between 1 and 1000),
  completed boolean not null default false,
  position integer not null default 0,
  version integer not null default 1
);
create index steps_task_idx on public.steps(task_id);
create table private.invitations (
  token_hash text primary key,
  list_id uuid not null references public.lists(id) on delete cascade,
  expires_at timestamptz not null,
  used_by uuid references auth.users(id) on delete set null,
  used_at timestamptz
);

create function private.is_member(p_list uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.list_members where list_id = p_list and user_id = auth.uid());
$$;
create function private.task_member(p_task uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.tasks t join public.list_members m on m.list_id = t.list_id
    where t.id = p_task and m.user_id = auth.uid());
$$;
revoke all on function private.is_member(uuid), private.task_member(uuid) from public;
grant execute on function private.is_member(uuid), private.task_member(uuid) to authenticated;

alter table public.lists enable row level security;
alter table public.list_members enable row level security;
alter table public.tasks enable row level security;
alter table public.steps enable row level security;
revoke all on public.lists, public.list_members, public.tasks, public.steps from anon, authenticated;
grant select on public.lists, public.list_members to authenticated;
grant select, insert, update, delete on public.tasks, public.steps to authenticated;
create policy lists_read on public.lists for select to authenticated using (private.is_member(id));
create policy members_read on public.list_members for select to authenticated using (private.is_member(list_id));
create policy tasks_access on public.tasks for all to authenticated
  using (private.is_member(list_id)) with check (private.is_member(list_id));
create policy steps_access on public.steps for all to authenticated
  using (private.task_member(task_id)) with check (private.task_member(task_id));

create function private.bump_task() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.id <> old.id or new.list_id <> old.list_id then raise exception 'Task identity is immutable'; end if;
  new.version := old.version + 1;
  return new;
end; $$;
create function private.bump_step() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.id <> old.id or new.task_id <> old.task_id then raise exception 'Step identity is immutable'; end if;
  new.version := old.version + 1;
  return new;
end; $$;
create trigger tasks_version before update on public.tasks for each row execute function private.bump_task();
create trigger steps_version before update on public.steps for each row execute function private.bump_step();

create function public.create_list(p_title text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  insert into public.lists(owner_id, title) values(auth.uid(), trim(p_title)) returning id into v_id;
  insert into public.list_members values(v_id, auth.uid());
  return v_id;
end; $$;

create function public.import_list(p_source text, p_title text, p_tasks jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_id uuid; v_task uuid; item jsonb; step_item jsonb; n integer;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if p_source is null or length(p_source) = 0 or jsonb_typeof(p_tasks) <> 'array' then
    raise exception 'Invalid import';
  end if;
  insert into public.lists(owner_id, title, source_id) values(auth.uid(), trim(p_title), p_source)
    on conflict(owner_id, source_id) do nothing returning id into v_id;
  if v_id is null then
    select id into v_id from public.lists where owner_id = auth.uid() and source_id = p_source;
    return v_id;
  end if;
  insert into public.list_members values(v_id, auth.uid());
  for item in select value from jsonb_array_elements(p_tasks) loop
    insert into public.tasks(list_id, source_id, title, completed, due_at)
      values(v_id, item->>'id', item->>'title', coalesce((item->>'completed')::boolean, false),
        nullif(item->'due_at', 'null'::jsonb)) returning id into v_task;
    n := 0;
    for step_item in select value from jsonb_array_elements(coalesce(item->'steps', '[]'::jsonb)) loop
      insert into public.steps(task_id, title, completed, position)
        values(v_task, step_item->>'title', coalesce((step_item->>'completed')::boolean, false), n);
      n := n + 1;
    end loop;
  end loop;
  return v_id;
end; $$;

create function public.create_invite(p_list uuid, p_token text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or not exists(select 1 from public.lists where id = p_list and owner_id = auth.uid())
    then raise exception 'Only the owner can invite'; end if;
  if length(p_token) < 64 then raise exception 'Invalid token'; end if;
  insert into private.invitations(token_hash, list_id, expires_at)
    values(encode(sha256(convert_to(p_token, 'UTF8')), 'hex'), p_list, now() + interval '7 days');
end; $$;

create function public.accept_invite(p_token text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_inv private.invitations%rowtype;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  select * into v_inv from private.invitations
    where token_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex') for update;
  if not found or v_inv.expires_at <= now() or v_inv.used_at is not null then
    raise exception 'Invitation is invalid, expired or already used';
  end if;
  insert into public.list_members values(v_inv.list_id, auth.uid()) on conflict do nothing;
  update private.invitations set used_by = auth.uid(), used_at = now() where token_hash = v_inv.token_hash;
  return v_inv.list_id;
end; $$;

revoke all on function public.create_list(text), public.import_list(text,text,jsonb),
  public.create_invite(uuid,text), public.accept_invite(text) from public, anon;
grant execute on function public.create_list(text), public.import_list(text,text,jsonb),
  public.create_invite(uuid,text), public.accept_invite(text) to authenticated;
alter publication supabase_realtime add table public.lists, public.list_members, public.tasks, public.steps;


alter table private.invitations enable row level security;
revoke all on private.invitations from public, anon, authenticated;
