-- Private buckets. Object names are `<workspace_id>/...`.
-- Clients get no write policy: uploads use signed upload URLs that the server issues after
-- checking role, rate limit and declared size. Limits mirror src/lib/security/limits.ts.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('imports', 'imports', false, 52428800,
    array['application/json', 'application/zip']),
  ('assets', 'assets', false, 10485760,
    array['image/svg+xml', 'image/png', 'image/jpeg', 'image/webp', 'font/woff2'])
on conflict (id) do nothing;

create or replace function private.object_workspace(p_name text) returns uuid
language sql immutable set search_path = '' as $$
  select case
    when split_part(p_name, '/', 1) ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
    then split_part(p_name, '/', 1)::uuid
  end;
$$;
grant execute on function private.object_workspace(text) to authenticated;

-- Raw imports only. Assets are served by the application once marked clean.
create policy imports_member_read on storage.objects for select to authenticated
  using (bucket_id = 'imports' and private.is_member(private.object_workspace(name)));
