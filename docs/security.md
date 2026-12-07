# Security

Status key: **Done** = implemented and tested here. **Partial** = primitive exists, not yet wired
into a feature (there are no features). **Planned** = not built.

## Authentication and authorisation (Partial)

- Supabase Auth with cookie sessions; `proxy.ts` refreshes them. The proxy is **not** an
  authorisation check.
- Every server action, route handler and protected page calls `requireUser` or
  `requireWorkspaceRole`.
- Guards are not yet covered by tests and no sign-in flow exists (Phase 1).

## Workspace isolation (Done, against PGlite)

RLS on every table, anonymous access revoked, column-level update grants, composite tenant
foreign keys, immutable `workspace_id`. Migrations were applied to the hosted
project on 7 December 2026 and its advisors run. Two findings are intentional:
`create_workspace` is a `SECURITY DEFINER` function that signed-in users may call, and
`private.rate_limits` has RLS with no policy (server only). Isolation behaviour has not been
tested against the hosted project.

## Service-role key (Done)

Used only in `lib/supabase/admin.ts`, which imports `server-only`, so a client import fails the
build. The service role bypasses RLS: authorise the caller first, and filter by `workspace_id`.

## Server-side validation (Partial)

Validate all external input with `parseInput(schema, value)`. Client validation is convenience only.

## Errors and logging (Done)

Only `toPublicError` output reaches clients. `logError` redacts sensitive keys. Do not log raw
imported content.

## Environment variables (Done)

`.env*` is ignored except `.env.example`. Server variables are read through `lib/env/server.ts`.
Enable GitHub secret scanning and push protection on the repository.

## Browser hardening (Done)

Nonce-based CSP with `strict-dynamic`; `frame-ancestors 'none'`, `nosniff`, HSTS, referrer and
permissions policies. `style-src` allows inline styles (needed by React and Radix).

## File uploads (Partial: limits and buckets exist, flow Planned)

1. Server checks role, rate limit, declared size and type.
2. Server issues a signed upload URL for `<workspace_id>/<uuid>`; the client never picks the path.
3. After upload, the server verifies size and magic bytes, computes the checksum, and sanitises.
4. Assets stay `pending` until verified; only `clean` assets are served.
5. Serve user files with `Content-Disposition` and `nosniff`, preferably from a separate origin.

Buckets are private, with size and MIME limits. Clients have no storage write policy.

## Malicious SVG and HTML (Partial)

- `sanitizeSvg`: allow-list; removes scripts, handlers, `style`, `foreignObject`, animation and
  external references; rejects entity declarations.
- Render SVG with `<img>`, never inline.
- No raw HTML block type; `dangerouslySetInnerHTML` is a lint error.
- Revisit before supporting rich text or custom embeds.

## Archives (Partial)

`assertArchiveWithinLimits`: 5,000 entries, 50 MiB per entry, 500 MiB total, 100:1 ratio, no path
traversal. Declared sizes can be forged, so the future extractor must also count bytes while
inflating, reject symlinks and refuse nested archives.

## External URLs (Done as a library)

Use `safeFetch` only: https, no credentials or odd ports, public addresses only (checked again at
DNS resolution), no redirects, timeout and size cap. Pass `allowedHosts` for a known API.
The network path has no live integration test.

## Rate limiting (Partial)

Postgres fixed window via `enforceRateLimit`, failing closed. Budgets are in
`lib/security/rate-limit.ts`; nothing calls it yet. Also configure Supabase Auth limits and
Vercel Firewall for unauthenticated traffic.

## Audit logging (Done for row changes)

Triggers record membership, design-system, source and publication changes (identifiers only).
`recordAuditEvent` covers other events. The log is append-only.

## Source credentials (Planned)

OAuth tokens for integrations must be encrypted at rest (for example Supabase Vault), readable by
the server only, and never stored in `sources.config`. Design this with the first adapter.

## Not yet addressed

Penetration testing, dependency update automation, backups and recovery, data-retention and
privacy policy, account deletion, incident response.
