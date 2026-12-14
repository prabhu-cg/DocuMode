# DocuMode

Turns design-system source files into structured, editable documentation. _Working product name._

**Status:** website, accounts, workspaces and the core product (Figma plugin import, review, generation,
editing, publishing, export) are built. See [docs/phase-2.md](docs/phase-2.md). Product facts are in [PRODUCT.md](PRODUCT.md). `/foundation` shows a UI reference sheet (not served in production).

## Requirements

- Node.js 24 (`.nvmrc`)
- A Supabase project, or Docker for a local one. Neither is needed to start the app or run tests.

## Quick start

The app runs at http://localhost:3000. `.env.local` is optional until you use auth or data.

```bash
npm install
cp .env.example .env.local
npm run dev
```

## Scripts

| Command                | What it does                                                   |
| ---------------------- | -------------------------------------------------------------- |
| `npm run dev`          | Development server                                             |
| `npm run check`        | Format check, lint, typecheck, unit and database tests, build  |
| `npm test`             | Vitest: unit tests and migration/RLS tests                     |
| `npm run test:e2e`     | Playwright against a production build, on port 3100            |
| `npm run test:live`    | Two-account isolation test against the project in `.env.local` |
| `npm run format`       | Apply Prettier                                                 |
| `npm run plugin:build` | Bundle the Figma plugin into `figma-plugin/dist` and `public/` |

First e2e run: `npx playwright install chromium`.

`test:live` writes to that Supabase project: it creates temporary users and workspaces and deletes
them afterwards. Their audit events remain, because the log is append-only.

## Website

Pages are in `src/app/(marketing)/`. Claims, plan prices and feature statuses live in
`src/content/`; change a status only when something ships and is open to people.

Waitlist sign-ups and contact messages are stored in `waitlist_entries` and `contact_messages`. Read
them in the Supabase dashboard (Table Editor).

With `GITHUB_ISSUES_TOKEN` and `GITHUB_ISSUES_REPO` set, each new contact message also opens an
issue labelled `contact`, holding only the topic and record id, because the repository is public. At
most 20 a day. Waitlist sign-ups open nothing.

`NEXT_PUBLIC_SITE_URL` also sets canonical URLs, the sitemap and social image addresses.

## Sign-in setup

In Supabase under **Authentication → URL Configuration**, set the Site URL to your origin and allow
`<origin>/auth/callback`. `NEXT_PUBLIC_SITE_URL` must be the same origin: it is used in sign-in and
invitation links. The built-in email sender is for testing only; connect your own SMTP provider
before inviting real users.

## Environment variables

| Name                                   | Visibility      | Purpose                                         |
| -------------------------------------- | --------------- | ----------------------------------------------- |
| `NEXT_PUBLIC_SITE_URL`                 | public          | Canonical origin. Defaults to localhost         |
| `NEXT_PUBLIC_SUPABASE_URL`             | public          | Supabase project URL                            |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | public          | Publishable (or legacy anon) key                |
| `SUPABASE_SECRET_KEY`                  | **server only** | Secret (or legacy service_role). Bypasses RLS   |
| `GITHUB_ISSUES_TOKEN`                  | **server only** | Optional. Issues-only token for contact notices |
| `GITHUB_ISSUES_REPO`                   | server only     | Optional. `owner/name` of the repository        |

`NEXT_PUBLIC_*` values are inlined at build time: rebuild after changing them. A privileged key
placed in the publishable variable is rejected at runtime, but by then it is already in the bundle,
so rotate it.

## Database

Migrations are in `supabase/migrations/`.

These commands are for Supabase CLI 3.x, which **targets the local database by default**. Without
`--remote`, they try `127.0.0.1:54322` and fail with `ECONNREFUSED` unless a local stack is running.

Hosted project. `init` is needed once per checkout that has no `supabase/config.jsonc`:

```bash
npx supabase login
npx supabase init
npx supabase link --project-ref <ref>
npx supabase db push --remote --dry-run
npx supabase db push --remote
npx supabase migration list --remote
npx supabase issues --remote --type security
npx supabase gen types --remote > src/lib/supabase/database.types.ts
```

Local stack instead (needs Docker):

```bash
npx supabase start
npx supabase db reset
```

`npm test` runs the migrations in an embedded Postgres (PGlite) with stand-ins for Supabase's
`auth` and `storage` schemas. That is not a substitute for applying them to real Supabase.

## Deployment prerequisites (Vercel)

1. Push the repository to GitHub and import it into Vercel (framework: Next.js, Node 24).
2. Create separate Supabase projects for production and preview.
3. Add the variables above per environment. Mark `SUPABASE_SECRET_KEY` as sensitive.
4. Apply migrations to each project before deploying code that depends on them.
5. In Supabase Auth, set the Site URL and allowed redirect URLs, require email confirmation,
   and enable leaked-password protection and CAPTCHA where the plan allows.
6. Note that Vercel Functions cap request bodies at 4.5 MB: uploads must go direct to Storage.

## Documentation

- [Phase 2: the core product](docs/phase-2.md)
- [Architecture](docs/architecture.md)
- [Database schema](docs/database-schema.md)
- [Brand implementation](docs/brand-implementation.md)
- [Security](docs/security.md)
- [Roadmap](docs/roadmap.md)
