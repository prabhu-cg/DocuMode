# Database schema

Source of truth: `supabase/migrations/`.

| Migration                               | Contents                                  |
| --------------------------------------- | ----------------------------------------- |
| `…000100_schema`                        | Types, tables, constraints, indexes       |
| `…000200_functions_triggers`            | Helpers, invariants, audit, rate limiting |
| `…000300_rls`                           | Grants and Row Level Security policies    |
| `…000400_storage`                       | Private buckets and object read policy    |
| `20261208000100_invitations`            | Invitations, member email addresses       |
| `20261208000200_foreign_key_indexes`    | An index for every foreign key            |
| `20261208000300_disable_passwords`      | No password is ever stored                |
| `20261208000400_doc_pages_parent_index` | Missing foreign key index                 |
| `20261209000100_leads`                  | Waitlist and contact messages             |
| `20261214000100_phase2_core_product`    | Import apply, block save, publish, v1.1   |

## Relationships

```
auth.users ─1:1─ profiles ─< workspace_members >─ workspaces ─1:1─ subscriptions
workspaces ─< design_systems
workspaces ─< workspace_invitations
design_systems ─< sources ─< import_snapshots
                  sources ─< import_jobs >─ import_snapshots
design_systems ─< components ─< component_properties
                              ─< component_variants
design_systems ─< tokens
design_systems ─< assets
design_systems ─< doc_pages ─< doc_blocks      (doc_pages may link a component and a parent page)
design_systems ─< publications
audit_events (no foreign keys)
waitlist_entries, contact_messages (website; no workspace, server access only)
```

## Tables

| Table                                        | Holds                             | Notable constraints                                                            |
| -------------------------------------------- | --------------------------------- | ------------------------------------------------------------------------------ |
| `profiles`                                   | Public user data, including email | Mirrored from `auth.users` by trigger                                          |
| `workspace_invitations`                      | Pending and used invitations      | Stores a token hash; 7-day expiry; never grants owner; one pending per address |
| `workspaces`                                 | Tenant                            | Unique slug; created only via `create_workspace()`                             |
| `workspace_members`                          | Role per user                     | Unique per workspace; last owner protected                                     |
| `design_systems`                             | Container                         | Slug unique per workspace                                                      |
| `sources`                                    | Connected source                  | `adapter_id` text; **no credentials**                                          |
| `import_snapshots`                           | Pointer to captured data          | Immutable; deduplicated by checksum                                            |
| `import_jobs`                                | Processing state                  | Idempotency key per source                                                     |
| `components`                                 | Current components and sets       | Unique `(source_id, external_id)`; `removed_at`                                |
| `component_properties`, `component_variants` | Children of components            |                                                                                |
| `tokens`                                     | Current tokens, all modes         | `values` jsonb array                                                           |
| `assets`                                     | File metadata                     | 10 MiB cap; `scan_status`; path inside workspace                               |
| `doc_pages`, `doc_blocks`                    | Authored and generated docs       | `origin`, `edited_at`; structured JSON only                                    |
| `publications`                               | Versioned releases                | One live publication per slug                                                  |
| `subscriptions`                              | Plan state                        | One per workspace                                                              |
| `audit_events`                               | History                           | Append-only; survives workspace deletion                                       |

Every table has a UUID `id` and `created_at`; mutable tables have `updated_at`.
`private.rate_limits` is an internal counter table, not exposed by the API.

`field_status` columns record why a value is empty (`unavailable` or `unsupported`).

## Tenancy

Tenant tables carry `workspace_id`, which is immutable. Child rows reference parents by
`(parent_id, workspace_id)` or `(parent_id, design_system_id)`, so cross-tenant links are rejected
by the database itself.

## Access matrix

`R` read, `W` write, `—` none. "Server" is the service role, after application authorisation.

| Data                                                       | viewer | editor            | admin             | owner              |
| ---------------------------------------------------------- | ------ | ----------------- | ----------------- | ------------------ |
| Design systems, sources                                    | R      | R, create, update | + delete          | + delete           |
| Doc pages and blocks                                       | R      | RW                | RW                | RW                 |
| Publications                                               | R      | R                 | RW                | RW                 |
| Members                                                    | R      | R                 | manage non-owners | manage all         |
| Invitations                                                | —      | —                 | create, revoke    | create, revoke     |
| Workspace                                                  | R      | R                 | rename            | rename, delete     |
| Snapshots, jobs, components, tokens, assets, subscriptions | R      | R                 | R                 | R (writes: server) |
| Audit events                                               | —      | —                 | R                 | R                  |

Anonymous users have no table access. Public pages read a frozen publication through the service
role, by exact address, returning only the stored snapshot (`getPublicSite`). Publishing and
unpublishing need owner or admin; saving blocks, importing and generating need editor.

## Follow-ups

- Cleanup of expired invitations.
- Retention for `audit_events`, old snapshots and expired rate-limit rows.
- Storage cleanup when rows are deleted: cascades do not remove files.
- A user who is the only owner of a workspace cannot be deleted until ownership moves or the
  workspace is deleted. The account-deletion flow must handle this.
