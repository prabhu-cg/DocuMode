# Security

Status key: **Done** = implemented and tested here. **Partial** = primitive exists, not yet wired
into a feature (there are no features). **Planned** = not built.

## Authentication and authorisation (Done)

- Passwordless email links through Supabase Auth, with cookie sessions refreshed by `proxy.ts`.
  The proxy is **not** an authorisation check.
- Pages use `requirePageUser`; actions use `requireUser` or `requireWorkspace`. RLS checks again.
- Return paths are restricted to this site. Sending links is rate limited per address and per IP.
- Anyone can create an account. They see nothing until they create or join a workspace.
- `/auth/callback` accepts `token_hash` links as well as PKCE codes. Such a link signs in whoever
  opens it, so treat it like a password.

## Passwords are disabled (migration `20261208000300`)

Supabase accepts password sign-ups through its API even though DocuMode offers only email links.
Tested on 8 December 2026: if an outsider registered someone's address with a password and the owner
clicked that confirmation email, the outsider could sign in as them. A trigger on `auth.users` now
discards every password. `tests/live/passwords.spec.ts` checks this against the real project; run
it after Supabase upgrades. Keep **Confirm email** on: invitations depend on it.

The "leaked password protection" advisor warning does not apply while no passwords are stored.

## Invitations (Done)

- 256-bit random token; only its SHA-256 is stored. Shown to the admin once.
- Single use, expires after 7 days, revocable, never grants ownership.
- Only a signed-in user whose confirmed email matches can see details or accept.
- The token is in the URL path, so it can appear in hosting logs. It is useless without access to
  the invited mailbox.

## Website forms

Server-side validation; honeypot; rate limits per hashed network and email address; one waitlist
row per address; repeated contact messages stored once. Tables have RLS and no client access.
Success is shown only after the row is stored (or already was). Not covered: CAPTCHA or bot
detection, notification email, retention and deletion tooling.

Contact notices go to a **public** issue tracker: topic and record id only (enforced by the
function's parameter type and a test). The token must be limited to issues on one repository.

Workspace owners can delete a workspace from its card, which permanently removes its design systems,
invitations and memberships (the audit log is kept). Row Level Security allows this for owners only.

## Workspace isolation (Done, against PGlite)

RLS on every table, anonymous access revoked, column-level update grants, composite tenant
foreign keys, immutable `workspace_id`. Migrations were applied to the hosted
project on 7 December 2026 and its advisors run. Two findings are intentional:
`create_workspace` is a `SECURITY DEFINER` function that signed-in users may call, and
`private.rate_limits` has RLS with no policy (server only). Isolation was tested against the hosted project on 8 December 2026
(`tests/live/isolation.spec.ts`).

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
`lib/security/rate-limit.ts`; sign-in and invitations use it. Also configure Supabase Auth limits and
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

## Phase 2 surfaces

- **Uploaded exports** go straight to the private `imports` bucket through a one-time signed URL
  whose path the server chose. The server accepts a path only if it is inside the design system's own
  folder and named like a file it issued, then parses it with a strict schema (unknown keys rejected,
  every list and string bounded). Errors name fields, never values. A rejected upload is deleted.
- **Imported content is untrusted.** It is stored as data and rendered by our own components. There is
  no raw HTML block type, links are https only with no embedded credentials, and `react/no-danger`
  stays an error. Preview images are PNGs checked by signature and size.
- **Images** (previews and uploaded Image blocks) are served only after an access check, from a private
  bucket, only when marked clean, with `nosniff` and `default-src 'none'; sandbox`.
- **Public sites** read one published row by exact address through the service role and render only
  its stored, re-validated snapshot. The snapshot holds no workspace, member or user data (a test
  asserts that), and only images the pages reference can be fetched from a public address.
- **Privileged writes** (`apply_import`) are callable by the service role only and are reached only
  after the server has checked the caller's role, the plan limits and the shape of every payload.
- **Concurrency.** Saving a page is refused if its version moved; applying an import is one
  transaction; two confirms of one job cannot both claim it.
- **Not covered yet:** malware scanning of images, per-user limits on the number of workspaces, and a
  database-level cap matching the design-system allowance.
