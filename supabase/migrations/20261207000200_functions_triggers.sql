-- ── Authorisation helpers ───────────────────────────────────────────────
-- SECURITY DEFINER avoids recursive RLS on workspace_members. They live in `private`,
-- which is not exposed through the API.

create or replace function private.is_member(p_workspace_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.workspace_members m
    where m.workspace_id = p_workspace_id and m.user_id = (select auth.uid())
  );
$$;

create or replace function private.has_role(p_workspace_id uuid, p_roles public.workspace_role[])
returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.workspace_members m
    where m.workspace_id = p_workspace_id
      and m.user_id = (select auth.uid())
      and m.role = any (p_roles)
  );
$$;

create or replace function private.shares_workspace(p_user_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.workspace_members mine
    join public.workspace_members theirs using (workspace_id)
    where mine.user_id = (select auth.uid()) and theirs.user_id = p_user_id
  );
$$;

-- ── Account and workspace creation ──────────────────────────────────────

create or replace function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id) values (new.id) on conflict (id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- The only way a client creates a workspace: workspace, owner and audit entry are atomic.
create or replace function public.create_workspace(p_name text, p_slug text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := (select auth.uid());
  v_workspace uuid;
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  insert into public.workspaces (name, slug, created_by)
    values (p_name, p_slug, v_user) returning id into v_workspace;
  insert into public.workspace_members (workspace_id, user_id, role)
    values (v_workspace, v_user, 'owner');
  insert into public.subscriptions (workspace_id) values (v_workspace);
  return v_workspace;
end $$;

-- ── Invariants ──────────────────────────────────────────────────────────

create or replace function private.protect_last_owner() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.role = 'owner' and (tg_op = 'DELETE' or new.role <> 'owner') then
    -- Lock the workspace so two concurrent demotions cannot both succeed.
    perform 1 from public.workspaces w where w.id = old.workspace_id for update;
    -- No row means the whole workspace is being deleted, which is allowed.
    if found and not exists (
      select 1 from public.workspace_members m
      where m.workspace_id = old.workspace_id and m.role = 'owner' and m.id <> old.id
    ) then
      raise exception 'a workspace must keep at least one owner' using errcode = '23514';
    end if;
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;

create trigger workspace_members_keep_owner
  before update or delete on public.workspace_members
  for each row execute function private.protect_last_owner();

create or replace function private.forbid_tenant_move() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.workspace_id <> old.workspace_id then
    raise exception 'workspace_id is immutable' using errcode = '23514';
  end if;
  return new;
end $$;

-- Snapshots never change. The one exception is the FK clearing created_by on account deletion.
create or replace function private.freeze_snapshot() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.created_by is null and (to_jsonb(new) - 'created_by') = (to_jsonb(old) - 'created_by') then
    return new;
  end if;
  raise exception 'import snapshots are immutable' using errcode = '23514';
end $$;

create trigger import_snapshots_immutable
  before update on public.import_snapshots
  for each row execute function private.freeze_snapshot();

create or replace function private.freeze_audit() returns trigger
language plpgsql set search_path = '' as $$
begin
  raise exception 'audit events are append-only' using errcode = '23514';
end $$;

create trigger audit_events_append_only
  before update or delete on public.audit_events
  for each row execute function private.freeze_audit();

-- ── Audit of sensitive changes ──────────────────────────────────────────
-- Records identifiers and the operation only, never row contents.

create or replace function private.audit_change() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_row jsonb := to_jsonb(case when tg_op = 'DELETE' then old else new end);
begin
  insert into public.audit_events (workspace_id, actor_id, action, entity_type, entity_id, metadata)
  values (
    (v_row ->> 'workspace_id')::uuid,
    (select auth.uid()),
    tg_argv[0] || '.' || case tg_op
      when 'INSERT' then 'created' when 'UPDATE' then 'updated' else 'deleted' end,
    tg_argv[0],
    (v_row ->> 'id')::uuid,
    case when v_row ? 'role' then jsonb_build_object('role', v_row ->> 'role') else '{}'::jsonb end
  );
  return null;
end $$;

create trigger audit_workspace_members after insert or update or delete on public.workspace_members
  for each row execute function private.audit_change('workspace_member');
create trigger audit_design_systems after insert or update or delete on public.design_systems
  for each row execute function private.audit_change('design_system');
create trigger audit_sources after insert or update or delete on public.sources
  for each row execute function private.audit_change('source');
create trigger audit_publications after insert or update or delete on public.publications
  for each row execute function private.audit_change('publication');

-- ── updated_at and tenant immutability ──────────────────────────────────

do $$
declare t text;
begin
  foreach t in array array[
    'profiles', 'workspaces', 'workspace_members', 'design_systems', 'sources', 'import_jobs',
    'components', 'component_properties', 'component_variants', 'tokens', 'assets',
    'doc_pages', 'doc_blocks', 'publications', 'subscriptions'
  ] loop
    execute format(
      'create trigger set_updated_at before update on public.%I
         for each row execute function private.set_updated_at()', t);
  end loop;

  foreach t in array array[
    'workspace_members', 'design_systems', 'sources', 'import_jobs', 'components',
    'component_properties', 'component_variants', 'tokens', 'assets', 'doc_pages',
    'doc_blocks', 'publications', 'subscriptions'
  ] loop
    execute format(
      'create trigger forbid_tenant_move before update on public.%I
         for each row execute function private.forbid_tenant_move()', t);
  end loop;
end $$;

-- ── Rate limiting ───────────────────────────────────────────────────────

create table private.rate_limits (
  key text primary key,
  window_start timestamptz not null,
  hits integer not null
);

create or replace function public.consume_rate_limit(
  p_key text, p_limit integer, p_window_seconds integer
) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_hits integer;
begin
  insert into private.rate_limits as r (key, window_start, hits)
  values (p_key, now(), 1)
  on conflict (key) do update set
    window_start = case when r.window_start <= now() - make_interval(secs => p_window_seconds)
                        then now() else r.window_start end,
    hits = case when r.window_start <= now() - make_interval(secs => p_window_seconds)
                then 1 else r.hits + 1 end
  returning hits into v_hits;
  return v_hits <= p_limit;
end $$;
