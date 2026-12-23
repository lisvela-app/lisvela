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
    insert into public.tasks(list_id, source_id, title, completed, due_at, reminder_at, created_at)
      values(v_id, item->>'id', item->>'title', coalesce((item->>'completed')::boolean, false),
        nullif(item->'due_at', 'null'::jsonb), (item->>'reminder_at')::timestamptz, clock_timestamp())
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
