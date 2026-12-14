-- Phase 2: the core product. Imports are applied atomically, documentation blocks are saved
-- atomically, and publications carry their own immutable content.
--
-- Everything here keeps the rules of earlier migrations: imported data is written only by the
-- server (service role), authored data is written as the user so Row Level Security applies.

-- ── Design systems: chosen template ─────────────────────────────────────

alter table public.design_systems
  add column template text not null default 'minimal'
    check (template in ('minimal', 'editorial', 'technical'));

-- ── Canonical model v1.1 ────────────────────────────────────────────────
-- Dimensions, a preview image, documentation links, developer code syntax and a content hash
-- that lets an import show what changed. A NULL column with an entry in field_status means the
-- source did not (or cannot) provide the value; it is never replaced by a guess.

alter table public.components
  add column size jsonb check (size is null or jsonb_typeof(size) = 'object'),
  add column preview_external_id text,
  add column links jsonb check (links is null or jsonb_typeof(links) = 'array'),
  add column content_hash text;

alter table public.component_variants
  add column size jsonb check (size is null or jsonb_typeof(size) = 'object');

alter table public.tokens
  add column code_syntax jsonb check (code_syntax is null or jsonb_typeof(code_syntax) = 'object'),
  add column content_hash text;

-- ── Sources: one per file ───────────────────────────────────────────────
-- A design system may be built from several files (foundations, components, icons). Each file
-- is one source, found again by the stable key the export package carries.

create unique index sources_identity_idx
  on public.sources (design_system_id, adapter_id, (config ->> 'sourceKey'))
  where config ? 'sourceKey';

-- ── Import jobs: the review step ────────────────────────────────────────
-- queued = uploaded, validated and waiting for the person to confirm.

alter table public.import_jobs
  add column summary jsonb check (summary is null or jsonb_typeof(summary) = 'object');

-- ── Source relationships ────────────────────────────────────────────────

create table public.source_relationships (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  design_system_id uuid not null,
  source_id uuid not null,
  type text not null check (type in ('contains', 'instance-of', 'uses-token', 'uses-asset')),
  from_external_id text not null,
  to_external_id text not null,
  last_snapshot_id uuid,
  created_at timestamptz not null default now(),
  unique (source_id, type, from_external_id, to_external_id),
  foreign key (design_system_id, workspace_id)
    references public.design_systems (id, workspace_id) on delete cascade,
  foreign key (source_id, design_system_id)
    references public.sources (id, design_system_id) on delete cascade,
  foreign key (last_snapshot_id, workspace_id)
    references public.import_snapshots (id, workspace_id) on delete set null (last_snapshot_id)
);
create index source_relationships_design_system_idx
  on public.source_relationships (design_system_id, workspace_id, type);
create index source_relationships_source_idx
  on public.source_relationships (source_id, design_system_id);
create index source_relationships_workspace_idx on public.source_relationships (workspace_id);
create index source_relationships_snapshot_idx on public.source_relationships (last_snapshot_id, workspace_id);

alter table public.source_relationships enable row level security;
revoke all on public.source_relationships from anon, authenticated;
grant select on public.source_relationships to authenticated;
create policy source_relationships_select on public.source_relationships for select to authenticated
  using (private.is_member(workspace_id));

-- ── Documentation blocks ────────────────────────────────────────────────
-- basis says what a block rests on, so extracted facts and suggestions stay distinguishable:
--   extracted  copied from the source file
--   suggested  structure or prompts we propose; not a claim about the design system
--   authored   written by a person
-- generation_key lets regeneration find "the same" block again without overwriting edits.

alter table public.doc_blocks
  add column basis text not null default 'authored'
    check (basis in ('extracted', 'suggested', 'authored')),
  add column generation_key text check (generation_key ~ '^[a-z0-9:_-]{1,120}$');

create unique index doc_blocks_generation_key_idx
  on public.doc_blocks (page_id, generation_key) where generation_key is not null;

-- generated_at lets regeneration tell whether a person has touched a page since it was generated:
-- any save bumps updated_at past it. Touched pages are never restructured.
alter table public.doc_pages add column generated_at timestamptz;

-- ── Publications carry their own content ────────────────────────────────
-- A publication is an immutable snapshot of the documentation as it was when published.
-- Public pages read only this column, never the live workspace tables.

alter table public.publications
  add column content jsonb check (content is null or jsonb_typeof(content) = 'object'),
  add column template text check (template in ('minimal', 'editorial', 'technical'));

alter table public.publications drop constraint if exists publications_check;
alter table public.publications add constraint publications_live_has_content
  check (status <> 'published' or (published_at is not null and content is not null));

-- ── Applying an import, atomically ──────────────────────────────────────
-- Called by the server only, after it has checked the caller's role, the plan limits and the
-- shape of every payload. Rows are matched on (source_id, external_id) so identifiers (and the
-- documentation that points at them) survive re-imports. Anything the file no longer contains
-- is marked removed, never deleted. Authored documentation is not touched here.

create or replace function public.apply_import(
  p_design_system_id uuid,
  p_source_id uuid,
  p_snapshot_id uuid,
  p_components jsonb,
  p_tokens jsonb,
  p_assets jsonb,
  p_relationships jsonb
) returns jsonb
language plpgsql set search_path = '' as $$
declare
  v_workspace uuid;
  v_item jsonb;
  v_id uuid;
  v_existed boolean;
  v_seen text[];
  v_counts jsonb := jsonb_build_object(
    'componentsAdded', 0, 'componentsUpdated', 0, 'componentsRemoved', 0,
    'tokensAdded', 0, 'tokensUpdated', 0, 'tokensRemoved', 0, 'assets', 0, 'relationships', 0);
  v_removed integer;
begin
  select workspace_id into v_workspace from public.design_systems where id = p_design_system_id;
  if v_workspace is null then
    raise exception 'design system not found' using errcode = 'P0002';
  end if;
  if not exists (
    select 1 from public.sources
    where id = p_source_id and design_system_id = p_design_system_id
  ) then
    raise exception 'source does not belong to the design system' using errcode = '23514';
  end if;

  -- Serialise imports into one design system.
  perform 1 from public.design_systems where id = p_design_system_id for update;

  -- Components, with their properties and variants.
  v_seen := '{}';
  for v_item in select * from jsonb_array_elements(p_components) loop
    v_seen := v_seen || (v_item ->> 'external_id');
    select id into v_id from public.components
      where source_id = p_source_id and external_id = v_item ->> 'external_id';
    v_existed := v_id is not null;

    insert into public.components as c (
      workspace_id, design_system_id, source_id, external_id, kind, name, description, page_path,
      provenance, field_status, size, preview_external_id, links, content_hash, last_snapshot_id
    ) values (
      v_workspace, p_design_system_id, p_source_id, v_item ->> 'external_id', v_item ->> 'kind',
      v_item ->> 'name', v_item ->> 'description',
      coalesce(array(select jsonb_array_elements_text(v_item -> 'page_path')), '{}'),
      coalesce(v_item -> 'provenance', '{}'), coalesce(v_item -> 'field_status', '{}'),
      nullif(v_item -> 'size', 'null'::jsonb), v_item ->> 'preview_external_id',
      nullif(v_item -> 'links', 'null'::jsonb),
      v_item ->> 'content_hash', p_snapshot_id
    )
    on conflict (source_id, external_id) do update set
      kind = excluded.kind, name = excluded.name, description = excluded.description,
      page_path = excluded.page_path, provenance = excluded.provenance,
      field_status = excluded.field_status, size = excluded.size,
      preview_external_id = excluded.preview_external_id, links = excluded.links,
      content_hash = excluded.content_hash, last_snapshot_id = excluded.last_snapshot_id,
      removed_at = null
    returning c.id into v_id;

    v_counts := jsonb_set(v_counts,
      array[case when v_existed then 'componentsUpdated' else 'componentsAdded' end],
      to_jsonb((v_counts ->> case when v_existed then 'componentsUpdated' else 'componentsAdded' end)::int + 1));

    delete from public.component_properties where component_id = v_id;
    insert into public.component_properties (
      workspace_id, component_id, external_id, name, type, default_value, options, field_status, position
    )
    select v_workspace, v_id, p ->> 'external_id', p ->> 'name', p ->> 'type',
           nullif(p -> 'default_value', 'null'::jsonb), nullif(p -> 'options', 'null'::jsonb),
           coalesce(p -> 'field_status', '{}'),
           (ordinality - 1)::int
    from jsonb_array_elements(coalesce(v_item -> 'properties', '[]')) with ordinality as t(p, ordinality);

    delete from public.component_variants where component_id = v_id;
    insert into public.component_variants (
      workspace_id, component_id, external_id, name, property_values, provenance, size, position
    )
    select v_workspace, v_id, x ->> 'external_id', x ->> 'name',
           coalesce(x -> 'property_values', '{}'), coalesce(x -> 'provenance', '{}'),
           nullif(x -> 'size', 'null'::jsonb),
           (ordinality - 1)::int
    from jsonb_array_elements(coalesce(v_item -> 'variants', '[]')) with ordinality as t(x, ordinality);
  end loop;

  update public.components set removed_at = now()
    where source_id = p_source_id and removed_at is null and external_id <> all (v_seen);
  get diagnostics v_removed = row_count;
  v_counts := jsonb_set(v_counts, '{componentsRemoved}', to_jsonb(v_removed));

  -- Tokens.
  v_seen := '{}';
  for v_item in select * from jsonb_array_elements(p_tokens) loop
    v_seen := v_seen || (v_item ->> 'external_id');
    select id into v_id from public.tokens
      where source_id = p_source_id and external_id = v_item ->> 'external_id';
    v_existed := v_id is not null;

    insert into public.tokens (
      workspace_id, design_system_id, source_id, external_id, name, group_path, type, values,
      description, code_syntax, provenance, field_status, content_hash, last_snapshot_id
    ) values (
      v_workspace, p_design_system_id, p_source_id, v_item ->> 'external_id', v_item ->> 'name',
      coalesce(array(select jsonb_array_elements_text(v_item -> 'group_path')), '{}'),
      v_item ->> 'type', v_item -> 'values', v_item ->> 'description',
      nullif(v_item -> 'code_syntax', 'null'::jsonb),
      coalesce(v_item -> 'provenance', '{}'), coalesce(v_item -> 'field_status', '{}'),
      v_item ->> 'content_hash', p_snapshot_id
    )
    on conflict (source_id, external_id) do update set
      name = excluded.name, group_path = excluded.group_path, type = excluded.type,
      values = excluded.values, description = excluded.description,
      code_syntax = excluded.code_syntax, provenance = excluded.provenance,
      field_status = excluded.field_status, content_hash = excluded.content_hash,
      last_snapshot_id = excluded.last_snapshot_id, removed_at = null;

    v_counts := jsonb_set(v_counts,
      array[case when v_existed then 'tokensUpdated' else 'tokensAdded' end],
      to_jsonb((v_counts ->> case when v_existed then 'tokensUpdated' else 'tokensAdded' end)::int + 1));
  end loop;

  update public.tokens set removed_at = now()
    where source_id = p_source_id and removed_at is null and external_id <> all (v_seen);
  get diagnostics v_removed = row_count;
  v_counts := jsonb_set(v_counts, '{tokensRemoved}', to_jsonb(v_removed));

  -- Assets: metadata only. The bytes were stored by the server before this call.
  for v_item in select * from jsonb_array_elements(p_assets) loop
    insert into public.assets (
      workspace_id, design_system_id, source_id, external_id, name, media_type, storage_path,
      byte_size, checksum_sha256, scan_status, provenance
    ) values (
      v_workspace, p_design_system_id, p_source_id, v_item ->> 'external_id', v_item ->> 'name',
      v_item ->> 'media_type', v_item ->> 'storage_path', (v_item ->> 'byte_size')::bigint,
      v_item ->> 'checksum_sha256', v_item ->> 'scan_status', coalesce(v_item -> 'provenance', '{}')
    )
    on conflict (source_id, external_id) do update set
      name = excluded.name, media_type = excluded.media_type, storage_path = excluded.storage_path,
      byte_size = excluded.byte_size, checksum_sha256 = excluded.checksum_sha256,
      scan_status = excluded.scan_status, provenance = excluded.provenance;
    v_counts := jsonb_set(v_counts, '{assets}', to_jsonb((v_counts ->> 'assets')::int + 1));
  end loop;

  -- Relationships are rebuilt from the file each time.
  delete from public.source_relationships where source_id = p_source_id;
  insert into public.source_relationships (
    workspace_id, design_system_id, source_id, type, from_external_id, to_external_id, last_snapshot_id
  )
  select distinct v_workspace, p_design_system_id, p_source_id, r ->> 'type',
         r ->> 'from_external_id', r ->> 'to_external_id', p_snapshot_id
  from jsonb_array_elements(p_relationships) as t(r);
  v_counts := jsonb_set(v_counts, '{relationships}',
    to_jsonb((select count(*) from public.source_relationships where source_id = p_source_id)));

  return v_counts;
end $$;

revoke all on function public.apply_import(uuid, uuid, uuid, jsonb, jsonb, jsonb, jsonb)
  from public, anon, authenticated;
grant execute on function public.apply_import(uuid, uuid, uuid, jsonb, jsonb, jsonb, jsonb)
  to service_role;

-- ── Saving a page's blocks, atomically ──────────────────────────────────
-- Runs as the caller, so Row Level Security decides who may edit. p_blocks is the complete,
-- ordered list: [{id?, type, content}]. A block whose type or content changed is stamped
-- edited_at, which is what protects it from regeneration. New blocks are manual.
-- p_expected is the page's updated_at when the person opened it: if someone saved since, the
-- save is refused rather than silently overwriting their work.

create or replace function public.save_doc_blocks(
  p_page_id uuid, p_expected timestamptz, p_blocks jsonb
) returns timestamptz
language plpgsql set search_path = '' as $$
declare
  v_workspace uuid;
  v_current timestamptz;
  v_item jsonb;
  v_position integer := 0;
  v_rows integer;
  v_keep uuid[];
  v_updated timestamptz;
begin
  if jsonb_typeof(p_blocks) <> 'array' then
    raise exception 'blocks must be an array' using errcode = '22023';
  end if;
  select workspace_id, updated_at into v_workspace, v_current
    from public.doc_pages where id = p_page_id for update;
  if not found then
    raise exception 'page not found' using errcode = 'P0002';
  end if;
  if v_current <> p_expected then
    raise exception 'page was changed elsewhere' using errcode = '40001';
  end if;

  select coalesce(array_agg((b ->> 'id')::uuid), '{}') into v_keep
    from jsonb_array_elements(p_blocks) b where b ->> 'id' is not null;
  delete from public.doc_blocks where page_id = p_page_id and id <> all (v_keep);

  for v_item in select * from jsonb_array_elements(p_blocks) loop
    if v_item ->> 'id' is not null then
      update public.doc_blocks set
        position = v_position,
        edited_at = case
          when (type, content) is distinct from (v_item ->> 'type', v_item -> 'content')
            then now() else edited_at end,
        type = v_item ->> 'type',
        content = v_item -> 'content'
      where id = (v_item ->> 'id')::uuid and page_id = p_page_id;
      get diagnostics v_rows = row_count;
      if v_rows = 0 then
        raise exception 'block does not belong to this page' using errcode = '23514';
      end if;
    else
      insert into public.doc_blocks (
        workspace_id, page_id, type, content, position, origin, basis, edited_at
      ) values (
        v_workspace, p_page_id, v_item ->> 'type', v_item -> 'content', v_position,
        'manual', 'authored', now()
      );
    end if;
    v_position := v_position + 1;
  end loop;

  -- A page with no changes to its row still needs a new version number.
  update public.doc_pages set title = title where id = p_page_id returning updated_at into v_updated;
  return v_updated;
end $$;

revoke all on function public.save_doc_blocks(uuid, timestamptz, jsonb) from public, anon;
grant execute on function public.save_doc_blocks(uuid, timestamptz, jsonb) to authenticated;

-- ── Publishing ──────────────────────────────────────────────────────────
-- One live publication per design system: publishing again retires the previous one. Runs as
-- the caller, so only owners and admins can do it (publications policies). The slug is a global
-- public address; a taken one fails on the unique live-slug index.

create or replace function public.publish_documentation(
  p_design_system_id uuid, p_slug text, p_template text, p_content jsonb
) returns uuid
language plpgsql set search_path = '' as $$
declare
  v_workspace uuid;
  v_version integer;
  v_id uuid;
begin
  select workspace_id into v_workspace
    from public.design_systems where id = p_design_system_id for update;
  if v_workspace is null then
    raise exception 'design system not found' using errcode = 'P0002';
  end if;

  update public.publications set status = 'unpublished'
    where design_system_id = p_design_system_id and status = 'published';
  select coalesce(max(version), 0) + 1 into v_version
    from public.publications where design_system_id = p_design_system_id;

  insert into public.publications (
    workspace_id, design_system_id, version, slug, status, visibility, template, content,
    published_by, published_at
  ) values (
    v_workspace, p_design_system_id, v_version, p_slug, 'published', 'public', p_template,
    p_content, (select auth.uid()), now()
  ) returning id into v_id;
  return v_id;
end $$;

revoke all on function public.publish_documentation(uuid, text, text, jsonb) from public, anon;
grant execute on function public.publish_documentation(uuid, text, text, jsonb) to authenticated;

-- Index for the public lookup by address.
create index publications_slug_status_idx on public.publications (slug, status);
