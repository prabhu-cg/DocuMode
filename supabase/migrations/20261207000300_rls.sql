-- Row Level Security. Default deny: a table with RLS and no matching policy returns nothing.
--
--   viewer  read workspace content
--   editor  viewer + author design systems, sources and documentation
--   admin   editor + delete design systems, manage non-owner members, publish, read audit
--   owner   admin  + manage owners, delete the workspace
--
-- Imported data, jobs, assets, billing and audit are written only by the server (service role,
-- which bypasses RLS) after it has authorised the caller.

-- ── Privileges (the layer beneath RLS) ──────────────────────────────────

revoke all on all tables in schema public from anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;
revoke all on schema private from public, anon;
revoke all on all functions in schema private from public, anon, authenticated;
revoke all on all tables in schema private from public, anon, authenticated;

grant usage on schema private to authenticated;
grant execute on function private.is_member(uuid) to authenticated;
grant execute on function private.has_role(uuid, public.workspace_role[]) to authenticated;
grant execute on function private.shares_workspace(uuid) to authenticated;
grant execute on function public.create_workspace(text, text) to authenticated;
grant execute on function public.consume_rate_limit(text, integer, integer) to service_role;

grant select on all tables in schema public to authenticated;
grant update (display_name) on public.profiles to authenticated;
grant update (name, slug) on public.workspaces to authenticated;
grant delete on public.workspaces to authenticated;
grant insert, delete on public.workspace_members to authenticated;
grant update (role) on public.workspace_members to authenticated;
grant insert, update, delete on
  public.design_systems, public.sources, public.doc_pages, public.doc_blocks, public.publications
  to authenticated;

do $$
declare t text;
begin
  foreach t in array array[
    'profiles', 'workspaces', 'workspace_members', 'design_systems', 'sources',
    'import_snapshots', 'import_jobs', 'components', 'component_properties',
    'component_variants', 'tokens', 'assets', 'doc_pages', 'doc_blocks', 'publications',
    'subscriptions', 'audit_events'
  ] loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;
alter table private.rate_limits enable row level security;

-- ── Identity and tenancy ────────────────────────────────────────────────

create policy profiles_select on public.profiles for select to authenticated
  using (id = (select auth.uid()) or private.shares_workspace(id));
create policy profiles_update on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy workspaces_select on public.workspaces for select to authenticated
  using (private.is_member(id));
create policy workspaces_update on public.workspaces for update to authenticated
  using (private.has_role(id, '{owner,admin}'))
  with check (private.has_role(id, '{owner,admin}'));
create policy workspaces_delete on public.workspaces for delete to authenticated
  using (private.has_role(id, '{owner}'));

create policy members_select on public.workspace_members for select to authenticated
  using (private.is_member(workspace_id));
create policy members_insert on public.workspace_members for insert to authenticated
  with check (
    private.has_role(workspace_id, '{owner}')
    or (role <> 'owner' and private.has_role(workspace_id, '{admin}'))
  );
create policy members_update on public.workspace_members for update to authenticated
  using (
    private.has_role(workspace_id, '{owner}')
    or (role <> 'owner' and private.has_role(workspace_id, '{admin}'))
  )
  with check (
    private.has_role(workspace_id, '{owner}')
    or (role <> 'owner' and private.has_role(workspace_id, '{admin}'))
  );
-- Anyone may leave; the last-owner trigger still applies.
create policy members_delete on public.workspace_members for delete to authenticated
  using (
    user_id = (select auth.uid())
    or private.has_role(workspace_id, '{owner}')
    or (role <> 'owner' and private.has_role(workspace_id, '{admin}'))
  );

-- ── Content: every member reads ─────────────────────────────────────────

do $$
declare t text;
begin
  foreach t in array array[
    'design_systems', 'sources', 'import_snapshots', 'import_jobs', 'components',
    'component_properties', 'component_variants', 'tokens', 'assets', 'doc_pages',
    'doc_blocks', 'publications', 'subscriptions'
  ] loop
    execute format(
      'create policy %I on public.%I for select to authenticated
         using (private.is_member(workspace_id))', t || '_select', t);
  end loop;

  foreach t in array array['design_systems', 'sources', 'doc_pages', 'doc_blocks'] loop
    execute format(
      'create policy %I on public.%I for insert to authenticated
         with check (private.has_role(workspace_id, ''{owner,admin,editor}''))', t || '_insert', t);
    execute format(
      'create policy %I on public.%I for update to authenticated
         using (private.has_role(workspace_id, ''{owner,admin,editor}''))
         with check (private.has_role(workspace_id, ''{owner,admin,editor}''))', t || '_update', t);
  end loop;
end $$;

create policy design_systems_delete on public.design_systems for delete to authenticated
  using (private.has_role(workspace_id, '{owner,admin}'));
create policy sources_delete on public.sources for delete to authenticated
  using (private.has_role(workspace_id, '{owner,admin}'));
create policy doc_pages_delete on public.doc_pages for delete to authenticated
  using (private.has_role(workspace_id, '{owner,admin,editor}'));
create policy doc_blocks_delete on public.doc_blocks for delete to authenticated
  using (private.has_role(workspace_id, '{owner,admin,editor}'));

create policy publications_insert on public.publications for insert to authenticated
  with check (private.has_role(workspace_id, '{owner,admin}'));
create policy publications_update on public.publications for update to authenticated
  using (private.has_role(workspace_id, '{owner,admin}'))
  with check (private.has_role(workspace_id, '{owner,admin}'));
create policy publications_delete on public.publications for delete to authenticated
  using (private.has_role(workspace_id, '{owner,admin}'));

create policy audit_events_select on public.audit_events for select to authenticated
  using (private.has_role(workspace_id, '{owner,admin}'));
