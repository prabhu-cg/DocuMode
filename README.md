# DocuMode

Turns design-system source files into structured, editable documentation. _Working product name._

**Status: Phase 0 (foundation).** There are no product features yet. `/` shows a UI reference sheet.

## Requirements

- Node.js 24 (`.nvmrc`)
- A Supabase project, or Docker for a local one. Neither is needed to start the app or run tests.

## Quick start

```bash
npm install
cp .env.example .env.local   # optional until you use auth or data
npm run dev                  # http://localhost:3000
```

## Scripts

| Command            | What it does                                                  |
| ------------------ | ------------------------------------------------------------- |
| `npm run dev`      | Development server                                            |
| `npm run check`    | Format check, lint, typecheck, unit and database tests, build |
| `npm test`         | Vitest: unit tests and migration/RLS tests                    |
| `npm run test:e2e` | Playwright against a production build, on port 3100           |
| `npm run format`   | Apply Prettier                                                |

First e2e run: `npx playwright install chromium`.

## Environment variables

| Name                                   | Visibility      | Purpose                                       |
| -------------------------------------- | --------------- | --------------------------------------------- |
| `NEXT_PUBLIC_SITE_URL`                 | public          | Canonical origin. Defaults to localhost       |
| `NEXT_PUBLIC_SUPABASE_URL`             | public          | Supabase project URL                          |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | public          | Publishable (or legacy anon) key              |
| `SUPABASE_SECRET_KEY`                  | **server only** | Secret (or legacy service_role). Bypasses RLS |

`NEXT_PUBLIC_*` values are inlined at build time: rebuild after changing them. A privileged key
placed in the publishable variable is rejected at runtime, but by then it is already in the bundle,
so rotate it.

## Database

Migrations are in `supabase/migrations/`.

```bash
# Local (needs Docker)
npx supabase init            # once, creates supabase/config.toml; commit it
npx supabase start
npx supabase db reset

# Hosted
npx supabase login
npx supabase link --project-ref <ref>
npx supabase db push

# Typed client (after either)
npx supabase gen types typescript --local > src/lib/supabase/database.types.ts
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

- [Architecture](docs/architecture.md)
- [Database schema](docs/database-schema.md)
- [Brand implementation](docs/brand-implementation.md)
- [Security](docs/security.md)
- [Roadmap](docs/roadmap.md)
