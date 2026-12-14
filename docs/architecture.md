# Architecture

## Shape

A modular monolith: one Next.js (App Router) application, one Postgres database, deployed to Vercel.

```
browser ─► proxy.ts (CSP nonce, session refresh)
        ─► app/ (routes, server components, server actions)
        ─► modules/ (domain logic and contracts)
        ─► lib/ (env, Supabase, errors, security)
        ─► Supabase (Postgres + RLS, Auth, Storage)
```

## Layout

```
src/
  app/            routes only; no domain logic
  components/ui/  shadcn/ui components restyled to tokens
  components/brand/
  lib/            env, errors, security, supabase, utils
  modules/        one folder per domain, public API in index.ts
  styles/         tokens.css
  proxy.ts
supabase/migrations/
tests/{unit,integration,e2e,support}/
docs/
```

## Modules

| Module           | Responsibility                      | Current content                            |
| ---------------- | ----------------------------------- | ------------------------------------------ |
| `auth`           | Authentication and authorisation    | Email-link sign-in, page and action guards |
| `workspaces`     | Users, workspaces, roles            | Workspaces, members, invitations           |
| `design-systems` | Design-system management            | Create, rename, delete                     |
| `integrations`   | Source adapters                     | `SourceAdapter`, registry, Figma plugin    |
| `imports`        | Import processing and change review | Stage, review, confirm, discard            |
| `canonical`      | Canonical design-system model       | Zod schema v1.0.0                          |
| `generation`     | Documentation generation            | Pure planner, regeneration service         |
| `editing`        | Documentation editing               | Block schema, page and block services      |
| `publishing`     | Preview and publishing              | Snapshot, publish, public reads            |
| `export`         | Export services                     | Markdown and JSON from a snapshot          |
| `billing`        | Billing and entitlements            | Free plan limits, assert helpers           |
| `audit`          | Audit history                       | `recordAuditEvent`                         |
| `leads`          | Website submissions                 | Waitlist and contact                       |
| `example`        | The read-only sample design system  | Typed sample export, data and docs         |

Nothing is billed yet; `billing` only decides what a plan includes.

**Boundary rules.** Import another module only through `@/modules/<name>` (lint-enforced).
Source-specific code lives only inside an adapter. `lib/` does not depend on routes or on
domain modules, except `canonical` types.

## Website

`app/(marketing)` is public and indexable; everything else is `noindex`. Pages render per request
(the nonce policy requires it) and load no analytics or third-party scripts. The `leads` module
stores waitlist and contact submissions through the service role, after validation, a honeypot check
and rate limits.

## Request flow for changes

```
form ─► server action ─► requireWorkspace(slug, role) ─► module service ─► Supabase as the user (RLS)
```

Services receive the caller's client, so Row Level Security applies to everything they do. The
service role is used only for rate limiting and audit writes. Layouts draw chrome; every page and
action checks access itself.

## Data flow for imports (built in Phase 2)

```
upload ─► private Storage (signed URL) ─► server reads and validates it
adapter.normalise ─► canonical document (validated)
raw bytes ─► Storage (immutable import_snapshot); a "queued" job holds the review summary
compare with current rows (content hashes) ─► the person confirms or discards
apply_import (one transaction) ─► components / tokens / assets / relationships
generate ─► doc_pages / doc_blocks (edited blocks are never replaced)
publish ─► frozen snapshot in `publications.content` ─► public routes read only that
```

Three layers are kept apart: **what the source said** (snapshots), **what we currently hold**
(normalised tables) and **what people wrote** (documentation).

## Canonical model

`src/modules/canonical/schema.ts`, versioned by `CANONICAL_SCHEMA_VERSION`.

- Facts a source may lack are `field()` values: `available`, `unavailable` or `unsupported`.
- Unknown token kinds are kept as `unsupported` rather than coerced.
- Unknown keys are rejected, so source-specific data cannot leak in.
- Cross-references are validated: unique ids, no dangling references, no page or alias cycles.
- Relationships are stored in `source_relationships`. Pages live in the canonical document and the
  snapshot; a component keeps its page name in `page_path`.

## Adding a source

1. Implement `SourceAdapter` in `src/modules/integrations/adapters/<id>/`.
2. Declare `capabilities` honestly and emit warnings for anything skipped.
3. Keep `normalise` pure; use `context.fetchExternal` for all network access.
4. Register it. No migration is needed (`sources.adapter_id` is text).

## Decisions

| Decision                                                                | Reason                                                        |
| ----------------------------------------------------------------------- | ------------------------------------------------------------- |
| Modular monolith                                                        | One team, one deploy; boundaries allow later extraction       |
| RLS as the isolation boundary, composite tenant foreign keys beneath it | Isolation holds even if application code is wrong             |
| Imported data is written only by the server                             | Keeps provenance trustworthy                                  |
| Raw and canonical payloads in Storage, not `jsonb`                      | Avoids duplicating large source data                          |
| `adapter_id` is text, not an enum                                       | No tool is privileged in the schema                           |
| Every page renders dynamically                                          | Required by the nonce-based CSP. Revisit for published sites  |
| Rate limits in Postgres                                                 | Works across serverless instances with no extra service       |
| PGlite for database tests                                               | Runs real migrations and RLS without Docker or a paid service |
| TypeScript 6.0 and ESLint 9, not 7 and 10                               | The Next.js lint toolchain does not support the newer majors  |
| `clsx` + `tailwind-merge`, not the new `cn` package                     | Established, and configurable for custom type tokens          |

## Known risks

- **Figma access.** Which route (REST API, plugin, file export) is available depends on the
  user's Figma plan and on rate limits. Variables in particular may not be readable by REST on
  all plans. Verify before designing the first adapter.
- **Long imports.** Large files may exceed a request's duration. Plan on a durable job runner
  (for example Vercel Workflows or Queues) behind `import_jobs`; check pricing first.
- **Publishing at scale.** Public sites need caching, which conflicts with per-request nonces.
  Published content should get its own route group and policy, ideally its own origin.
- **Change detection** depends on stable external ids. Sources without them need a matching strategy.
