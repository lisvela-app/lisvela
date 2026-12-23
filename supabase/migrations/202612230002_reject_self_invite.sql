create or replace function public.accept_invite(p_token text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_inv private.invitations%rowtype;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  select * into v_inv from private.invitations
    where token_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex') for update;
  if not found or v_inv.expires_at <= now() or v_inv.used_at is not null then
    raise exception 'Invitation is invalid, expired or already used';
  end if;
  if exists(select 1 from public.list_members where list_id = v_inv.list_id and user_id = auth.uid()) then
    raise exception 'You are already a member of this list';
  end if;
  insert into public.list_members values(v_inv.list_id, auth.uid());
  update private.invitations set used_by = auth.uid(), used_at = now() where token_hash = v_inv.token_hash;
  return v_inv.list_id;
end; $$;
