-- DocuMode initial schema.
--
-- Tenancy rule: every tenant-owned row carries workspace_id, and child rows reference their
-- parent by (parent_id, workspace_id). The database therefore refuses a row that points into
-- another workspace, independently of Row Level Security.

create schema if not exists private;

create type public.workspace_role as enum ('owner', 'admin', 'editor', 'viewer');
create type public.import_job_status as enum ('queued', 'running', 'succeeded', 'failed', 'cancelled');
create type public.content_origin as enum ('generated', 'manual');

create or replace function private.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ── Identity and tenancy ────────────────────────────────────────────────

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (char_length(display_name) <= 120),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 60),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.workspace_members (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role public.workspace_role not null default 'viewer',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, user_id)
);
create index workspace_members_user_idx on public.workspace_members (user_id);

create table public.design_systems (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 160),
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 60),
  description text check (char_length(description) <= 2000),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, slug),
  unique (id, workspace_id)
);

-- ── Sources and imports ─────────────────────────────────────────────────

create table public.sources (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  design_system_id uuid not null,
  -- Free text on purpose: adding an integration must not require a migration.
  adapter_id text not null check (adapter_id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  display_name text not null check (char_length(display_name) between 1 and 160),
  -- Non-secret settings only. Credentials never belong in this table.
  config jsonb not null default '{}'::jsonb check (jsonb_typeof(config) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, workspace_id),
  unique (id, design_system_id),
  foreign key (design_system_id, workspace_id)
    references public.design_systems (id, workspace_id) on delete cascade
);
create index sources_design_system_idx on public.sources (design_system_id);
create index sources_workspace_idx on public.sources (workspace_id);

-- Immutable record of what a source returned. The bytes live in Storage, not in the database.
create table public.import_snapshots (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  source_id uuid not null,
  adapter_version text not null,
  canonical_schema_version text not null,
  raw_storage_path text not null,
  canonical_storage_path text not null,
  checksum_sha256 text not null check (checksum_sha256 ~ '^[0-9a-f]{64}$'),
  byte_size bigint not null check (byte_size >= 0),
  warnings jsonb not null default '[]'::jsonb check (jsonb_typeof(warnings) = 'array'),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (source_id, checksum_sha256, adapter_version),
  unique (id, workspace_id),
  foreign key (source_id, workspace_id) references public.sources (id, workspace_id) on delete cascade
);
create index import_snapshots_source_idx on public.import_snapshots (source_id, created_at desc);

create table public.import_jobs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  source_id uuid not null,
  snapshot_id uuid,
  status public.import_job_status not null default 'queued',
  idempotency_key text not null,
  attempts integer not null default 0 check (attempts >= 0),
  error_code text,
  -- Must be safe to show to a user. Internal detail goes to server logs.
  error_message text check (char_length(error_message) <= 500),
  requested_by uuid references public.profiles (id) on delete set null,
  started_at timestamptz,
  finished_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (source_id, idempotency_key),
  foreign key (source_id, workspace_id) references public.sources (id, workspace_id) on delete cascade,
  foreign key (snapshot_id, workspace_id)
    references public.import_snapshots (id, workspace_id) on delete set null (snapshot_id)
);
create index import_jobs_source_idx on public.import_jobs (source_id, created_at desc);
create index import_jobs_pending_idx on public.import_jobs (created_at) where status in ('queued', 'running');

-- ── Normalised design-system data ───────────────────────────────────────
-- Current state only. History is in import_snapshots; authored prose is in doc_*.
-- field_status records why a column is empty: {"description": "unsupported"}.

create table public.components (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  design_system_id uuid not null,
  source_id uuid not null,
  external_id text not null,
  kind text not null check (kind in ('component', 'component-set')),
  name text not null,
  description text,
  page_path text[] not null default '{}',
  provenance jsonb not null default '{}'::jsonb,
  field_status jsonb not null default '{}'::jsonb,
  last_snapshot_id uuid,
  removed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (source_id, external_id),
  unique (id, workspace_id),
  unique (id, design_system_id),
  foreign key (design_system_id, workspace_id)
    references public.design_systems (id, workspace_id) on delete cascade,
  foreign key (source_id, design_system_id)
    references public.sources (id, design_system_id) on delete cascade,
  foreign key (source_id, workspace_id) references public.sources (id, workspace_id) on delete cascade,
  foreign key (last_snapshot_id, workspace_id)
    references public.import_snapshots (id, workspace_id) on delete set null (last_snapshot_id)
);
create index components_design_system_idx on public.components (design_system_id, name);
create index components_workspace_idx on public.components (workspace_id);

create table public.component_properties (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  component_id uuid not null,
  external_id text not null,
  name text not null,
  type text not null check (type in ('variant', 'boolean', 'text', 'instance-swap', 'unsupported')),
  default_value jsonb,
  options jsonb,
  field_status jsonb not null default '{}'::jsonb,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (component_id, external_id),
  foreign key (component_id, workspace_id)
    references public.components (id, workspace_id) on delete cascade
);
create index component_properties_workspace_idx on public.component_properties (workspace_id);

create table public.component_variants (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  component_id uuid not null,
  external_id text not null,
  name text not null,
  property_values jsonb not null default '{}'::jsonb,
  provenance jsonb not null default '{}'::jsonb,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (component_id, external_id),
  foreign key (component_id, workspace_id)
    references public.components (id, workspace_id) on delete cascade
);
create index component_variants_workspace_idx on public.component_variants (workspace_id);

create table public.tokens (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  design_system_id uuid not null,
  source_id uuid not null,
  external_id text not null,
  name text not null,
  group_path text[] not null default '{}',
  type text not null check (type in
    ('color', 'typography', 'spacing', 'dimension', 'effect', 'number', 'string', 'boolean', 'unsupported')),
  -- One entry per mode, each a literal value or an alias to another token.
  values jsonb not null check (jsonb_typeof(values) = 'array'),
  description text,
  provenance jsonb not null default '{}'::jsonb,
  field_status jsonb not null default '{}'::jsonb,
  last_snapshot_id uuid,
  removed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (source_id, external_id),
  foreign key (design_system_id, workspace_id)
    references public.design_systems (id, workspace_id) on delete cascade,
  foreign key (source_id, design_system_id)
    references public.sources (id, design_system_id) on delete cascade,
  foreign key (source_id, workspace_id) references public.sources (id, workspace_id) on delete cascade,
  foreign key (last_snapshot_id, workspace_id)
    references public.import_snapshots (id, workspace_id) on delete set null (last_snapshot_id)
);
create index tokens_design_system_idx on public.tokens (design_system_id, type, name);
create index tokens_workspace_idx on public.tokens (workspace_id);

create table public.assets (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  design_system_id uuid not null,
  source_id uuid,
  external_id text,
  name text not null,
  media_type text not null check (media_type in
    ('image/svg+xml', 'image/png', 'image/jpeg', 'image/webp', 'font/woff2')),
  storage_path text not null unique,
  byte_size bigint not null check (byte_size between 0 and 10485760),
  checksum_sha256 text not null check (checksum_sha256 ~ '^[0-9a-f]{64}$'),
  -- Only 'clean' assets may ever be served to a browser.
  scan_status text not null default 'pending' check (scan_status in ('pending', 'clean', 'rejected')),
  provenance jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (source_id, external_id),
  foreign key (design_system_id, workspace_id)
    references public.design_systems (id, workspace_id) on delete cascade,
  foreign key (source_id, workspace_id)
    references public.sources (id, workspace_id) on delete set null (source_id),
  check (starts_with(storage_path, workspace_id::text || '/'))
);
create index assets_design_system_idx on public.assets (design_system_id);
create index assets_workspace_idx on public.assets (workspace_id);

-- ── Authored documentation ──────────────────────────────────────────────
-- Imports must never overwrite a block where edited_at is set.

create table public.doc_pages (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  design_system_id uuid not null,
  parent_id uuid,
  component_id uuid,
  title text not null check (char_length(title) between 1 and 200),
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 80),
  position integer not null default 0,
  origin public.content_origin not null default 'manual',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (design_system_id, slug),
  unique (id, workspace_id),
  unique (id, design_system_id),
  check (parent_id is distinct from id),
  foreign key (design_system_id, workspace_id)
    references public.design_systems (id, workspace_id) on delete cascade,
  foreign key (parent_id, design_system_id)
    references public.doc_pages (id, design_system_id) on delete cascade,
  foreign key (component_id, design_system_id)
    references public.components (id, design_system_id) on delete set null (component_id)
);
create index doc_pages_tree_idx on public.doc_pages (design_system_id, parent_id, position);
create index doc_pages_workspace_idx on public.doc_pages (workspace_id);

create table public.doc_blocks (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  page_id uuid not null,
  type text not null check (type ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  -- Structured JSON. Raw HTML is not a supported content type.
  content jsonb not null default '{}'::jsonb check (jsonb_typeof(content) = 'object'),
  position integer not null default 0,
  origin public.content_origin not null default 'manual',
  edited_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (page_id, workspace_id) references public.doc_pages (id, workspace_id) on delete cascade
);
create index doc_blocks_page_idx on public.doc_blocks (page_id, position);
create index doc_blocks_workspace_idx on public.doc_blocks (workspace_id);

create table public.publications (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  design_system_id uuid not null,
  version integer not null check (version > 0),
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 60),
  status text not null default 'draft' check (status in ('draft', 'published', 'unpublished')),
  visibility text not null default 'private' check (visibility in ('private', 'public')),
  content_storage_path text,
  published_by uuid references public.profiles (id) on delete set null,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (design_system_id, version),
  foreign key (design_system_id, workspace_id)
    references public.design_systems (id, workspace_id) on delete cascade,
  check (status <> 'published' or (published_at is not null and content_storage_path is not null))
);
-- A public address serves one live publication.
create unique index publications_live_slug_idx on public.publications (slug) where status = 'published';
create index publications_workspace_idx on public.publications (workspace_id);

-- ── Billing and audit ───────────────────────────────────────────────────

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null unique references public.workspaces (id) on delete cascade,
  plan text not null default 'free',
  status text not null default 'active'
    check (status in ('active', 'trialing', 'past_due', 'cancelled')),
  provider text,
  provider_customer_id text,
  provider_subscription_id text unique,
  current_period_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Append-only. No foreign keys, so history survives deletion of its subject.
create table public.audit_events (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  actor_id uuid,
  action text not null check (action ~ '^[a-z_]+\.[a-z_]+$'),
  entity_type text not null,
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index audit_events_workspace_idx on public.audit_events (workspace_id, created_at desc);
