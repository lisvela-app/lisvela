-- DELETE events in Postgres Changes are not filtered by RLS.
-- This project publishes only inserts and updates.
alter publication supabase_realtime set (publish = 'insert, update');

create function public.remove_member(p_list uuid, p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or not exists (
    select 1 from public.lists where id = p_list and owner_id = auth.uid()
  ) then raise exception 'Only the owner can remove members'; end if;
  if p_user = auth.uid() then raise exception 'The owner cannot be removed'; end if;
  delete from public.list_members where list_id = p_list and user_id = p_user;
end; $$;
revoke all on function public.remove_member(uuid, uuid) from public, anon;
grant execute on function public.remove_member(uuid, uuid) to authenticated;
