-- Teammate invitations by copyable link, and member email addresses.

-- Co-members need to know who each other are. Mirrors auth.users; clients cannot write it.
alter table public.profiles add column email text;
update public.profiles p set email = lower(u.email) from auth.users u where u.id = p.id;

create or replace function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email) values (new.id, lower(new.email))
  on conflict (id) do update set email = excluded.email;
  return new;
end $$;

create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row execute function private.handle_new_user();

create table public.workspace_invitations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  email text not null check (email = lower(email) and char_length(email) between 3 and 320),
  -- Ownership is never granted by link; an owner promotes a member afterwards.
  role public.workspace_role not null check (role <> 'owner'),
  -- SHA-256 of the link token. The token itself is never stored.
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  invited_by uuid default auth.uid() references public.profiles (id) on delete set null,
  expires_at timestamptz not null default now() + interval '7 days',
  accepted_at timestamptz,
  accepted_by uuid references public.profiles (id) on delete set null,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index workspace_invitations_pending_idx on public.workspace_invitations
  (workspace_id, email) where accepted_at is null and revoked_at is null;
create index workspace_invitations_workspace_idx on public.workspace_invitations (workspace_id);
create index workspace_invitations_invited_by_idx on public.workspace_invitations (invited_by);
create index workspace_invitations_accepted_by_idx on public.workspace_invitations (accepted_by);

create trigger set_updated_at before update on public.workspace_invitations
  for each row execute function private.set_updated_at();
create trigger forbid_tenant_move before update on public.workspace_invitations
  for each row execute function private.forbid_tenant_move();
create trigger audit_workspace_invitations
  after insert or update or delete on public.workspace_invitations
  for each row execute function private.audit_change('workspace_invitation');

-- Admins create and revoke. Expiry, inviter and acceptance cannot be set by a client.
revoke all on public.workspace_invitations from anon, authenticated;
grant select on public.workspace_invitations to authenticated;
grant insert (workspace_id, email, role, token_hash) on public.workspace_invitations to authenticated;
grant update (revoked_at) on public.workspace_invitations to authenticated;

alter table public.workspace_invitations enable row level security;
create policy invitations_select on public.workspace_invitations for select to authenticated
  using (private.has_role(workspace_id, '{owner,admin}'));
create policy invitations_insert on public.workspace_invitations for insert to authenticated
  with check (private.has_role(workspace_id, '{owner,admin}'));
create policy invitations_update on public.workspace_invitations for update to authenticated
  using (private.has_role(workspace_id, '{owner,admin}'))
  with check (private.has_role(workspace_id, '{owner,admin}'));

-- What the invitee may learn before joining. Details only when signed in with the invited email.
create or replace function public.get_invitation(p_token text)
returns table (status text, workspace_name text, invited_role public.workspace_role)
language plpgsql stable security definer set search_path = '' as $$
declare
  v_invite public.workspace_invitations;
  v_email text;
begin
  select lower(u.email) into v_email from auth.users u
    where u.id = (select auth.uid()) and u.email_confirmed_at is not null;
  select * into v_invite from public.workspace_invitations i
    where i.token_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex')
      and i.accepted_at is null and i.revoked_at is null and i.expires_at > now();

  if v_invite.id is null then
    return query select 'invalid', null::text, null::public.workspace_role;
  elsif v_email is distinct from v_invite.email then
    return query select 'wrong_email', null::text, null::public.workspace_role;
  else
    return query select 'ready', w.name, v_invite.role
      from public.workspaces w where w.id = v_invite.workspace_id;
  end if;
end $$;

create or replace function public.accept_invitation(p_token text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := (select auth.uid());
  v_email text;
  v_invite public.workspace_invitations;
begin
  select lower(u.email) into v_email from auth.users u
    where u.id = v_user and u.email_confirmed_at is not null;
  if v_email is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  -- Locked, so one link cannot be redeemed twice concurrently.
  select * into v_invite from public.workspace_invitations i
    where i.token_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex')
    for update;

  if v_invite.id is null or v_invite.accepted_at is not null
     or v_invite.revoked_at is not null or v_invite.expires_at <= now()
     or v_invite.email <> v_email then
    raise exception 'invitation_invalid' using errcode = 'P0001';
  end if;

  -- An existing member keeps their current role.
  insert into public.workspace_members (workspace_id, user_id, role)
    values (v_invite.workspace_id, v_user, v_invite.role)
    on conflict (workspace_id, user_id) do nothing;
  update public.workspace_invitations set accepted_at = now(), accepted_by = v_user
    where id = v_invite.id;

  return (select w.slug from public.workspaces w where w.id = v_invite.workspace_id);
end $$;

revoke all on function public.get_invitation(text) from public, anon;
revoke all on function public.accept_invitation(text) from public, anon;
grant execute on function public.get_invitation(text) to authenticated;
grant execute on function public.accept_invitation(text) to authenticated;
