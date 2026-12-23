alter table public.tasks add column if not exists reminder_at timestamptz;

create function public.rename_list(p_list uuid, p_title text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or not exists(select 1 from public.lists where id = p_list and owner_id = auth.uid()) then
    raise exception 'Only the owner can rename the list';
  end if;
  update public.lists set title = trim(p_title) where id = p_list;
end; $$;

create function public.delete_list(p_list uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or not exists(select 1 from public.lists where id = p_list and owner_id = auth.uid()) then
    raise exception 'Only the owner can delete the list';
  end if;
  delete from public.lists where id = p_list;
end; $$;

create function public.leave_list(p_list uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or exists(select 1 from public.lists where id = p_list and owner_id = auth.uid()) then
    raise exception 'The owner cannot leave the list';
  end if;
  delete from public.list_members where list_id = p_list and user_id = auth.uid();
end; $$;

revoke all on function public.rename_list(uuid,text), public.delete_list(uuid), public.leave_list(uuid) from public, anon;
grant execute on function public.rename_list(uuid,text), public.delete_list(uuid), public.leave_list(uuid) to authenticated;

create function public.list_member_profiles(p_list uuid) returns table(user_id uuid, display_name text)
language sql stable security definer set search_path = '' as $$
  select m.user_id, coalesce(nullif(trim(u.raw_user_meta_data->>'full_name'), ''),
    nullif(trim(u.raw_user_meta_data->>'name'), ''), 'Member ' || left(m.user_id::text, 8))
  from public.list_members m join auth.users u on u.id = m.user_id
  where m.list_id = p_list and private.is_member(p_list);
$$;
revoke all on function public.list_member_profiles(uuid) from public, anon;
grant execute on function public.list_member_profiles(uuid) to authenticated;

create or replace function public.import_list(p_source text, p_title text, p_tasks jsonb) returns uuid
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
    insert into public.tasks(list_id, source_id, title, completed, due_at, reminder_at)
      values(v_id, item->>'id', item->>'title', coalesce((item->>'completed')::boolean, false),
        nullif(item->'due_at', 'null'::jsonb), (item->>'reminder_at')::timestamptz)
      returning id into v_task;
    n := 0;
    for step_item in select value from jsonb_array_elements(coalesce(item->'steps', '[]'::jsonb)) loop
      insert into public.steps(task_id, title, completed, position)
        values(v_task, step_item->>'title', coalesce((step_item->>'completed')::boolean, false), n);
      n := n + 1;
    end loop;
  end loop;
  return v_id;
end; $$;
