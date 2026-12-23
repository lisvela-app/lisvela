-- Update the fallback label for installations that already applied migration 004.
create or replace function public.list_member_profiles(p_list uuid) returns table(user_id uuid, display_name text)
language sql stable security definer set search_path = '' as $$
  select m.user_id, coalesce(nullif(trim(u.raw_user_meta_data->>'full_name'), ''),
    nullif(trim(u.raw_user_meta_data->>'name'), ''), 'Member ' || left(m.user_id::text, 8))
  from public.list_members m join auth.users u on u.id = m.user_id
  where m.list_id = p_list and private.is_member(p_list);
$$;
revoke all on function public.list_member_profiles(uuid) from public, anon;
grant execute on function public.list_member_profiles(uuid) to authenticated;
