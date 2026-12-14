# Phase 2: the core product

A person can sign in, create a workspace and a design system, import a Figma file, review what was
extracted, generate documentation, edit it, preview it, publish it and export it.

Decisions made at the start of this phase (they depart from the brief or from earlier notes):

- **Sign-in stays passwordless.** The brief lists password sign-up and reset. Passwords were disabled
  in Phase 0 because anyone could pre-register someone else's address with a password that kept
  working after the real owner confirmed. Sign-up and sign-in are the same emailed-link flow;
  onboarding handles first-time users. There is a profile page; there is no password to reset.
- **Routes moved to `/app/...`** with an implicit active workspace (a cookie, with a switcher).
  `/w/...` addresses redirect.
- **Figma import is by plugin, not by link.** This replaces the "Figma by link" plan in the old
  roadmap. The plugin reads the open file through the Plugin API and writes a JSON package.

## What was built

| Area             | Where                                                             |
| ---------------- | ----------------------------------------------------------------- |
| Routes, UI       | `src/app/(app)/app/`, public site in `src/app/(public)/d/`        |
| Figma plugin     | `figma-plugin/` (source), `public/figma-plugin/` (built, served)  |
| Import package   | `src/modules/integrations/adapters/figma-plugin/`                 |
| Import pipeline  | `src/modules/imports/`                                            |
| Canonical model  | `src/modules/canonical/` (v1.1.0)                                 |
| Generation       | `src/modules/generation/` (`plan.ts` is pure)                     |
| Editing          | `src/modules/editing/` (block schema, page and block services)    |
| Publishing       | `src/modules/publishing/` (snapshot, publish, public reads)       |
| Export           | `src/modules/export/` (Markdown, JSON)                            |
| Entitlements     | `src/modules/billing/plans.ts` (the one place limits are defined) |
| Documentation UI | `src/components/docs/` (renderer and three templates)             |

Routes: `/app`, `/app/design-systems`, `/app/design-systems/new`, `/app/design-systems/[id]` and
`/import`, `/import/[job]`, `/components`, `/tokens`, `/documentation`, `/documentation/preview`,
`/documentation/publish`, `/documentation/export?format=`, `/settings`, `/assets/[assetId]`;
`/app/members`, `/app/profile`, `/app/switch/[slug]`; public `/d/[site]/[page]`.

## The flow, and what protects each step

1. **Import.** The browser uploads the file straight to private Storage through a one-time signed URL
   (a function request body is capped at 4.5 MB). The server then reads it, validates it with Zod and
   normalises it into the canonical model. This creates a _waiting_ import job and stores the original
   as an immutable snapshot. **Nothing in the design system changes yet.**
2. **Review.** The person sees counts, what will change (added, changed, removed, unchanged, by
   content hash), every warning and every property the plugin could not read.
3. **Confirm.** One database function, `apply_import`, writes components, variants, properties,
   tokens, assets and relationships in a single transaction. Rows are matched on
   `(source_id, external_id)`, so identifiers, and the documentation that points at them, survive
   re-imports. Anything the file no longer holds is marked removed, never deleted. Authored
   documentation is never touched.
4. **Generate.** A pure function plans pages and blocks. Each block has a `basis`: `extracted`
   (stated by the file), `suggested` (a prompt for a person) or `authored`. Regeneration refreshes
   only blocks that were generated and never edited; a page a person has saved is never
   restructured; manual pages and blocks are never touched.
5. **Edit.** Eleven block types stored as strict JSON (no raw HTML type). Saving is atomic
   (`save_doc_blocks`) and refused if someone else saved the page in between.
6. **Preview and publish.** A publication is a frozen, validated snapshot stored with the
   publication row. Public routes read only that snapshot, through a single function that selects one
   published row by address. Unedited suggestions are left out of the site and the exports.
7. **Export.** Markdown (one readable file) and JSON (block structure, `basis`/`origin`/`edited` per
   block, source ids per component and token).

## Roles

| Action                 | viewer | editor | admin | owner |
| ---------------------- | ------ | ------ | ----- | ----- |
| Read, preview, export  | yes    | yes    | yes   | yes   |
| Import, generate, edit | no     | yes    | yes   | yes   |
| Publish, unpublish     | no     | no     | yes   | yes   |
| Delete a design system | no     | no     | yes   | yes   |

Enforced three times: the page or action calls `requireDesignSystem(id, role)`, Row Level Security
filters rows, and the publishing function runs as the caller so policies decide.

## Plan limits (Free)

Defined in `src/modules/billing/plans.ts` and enforced in the services, never only in the UI:
1 design system, 50 components per design system, all three templates, public hosting, Markdown and
JSON export, DocuMode branding on published sites. The pricing page reads the same numbers. The
component allowance is checked when an import is staged and again when it is confirmed.

## Database changes

`supabase/migrations/20261214000100_phase2_core_product.sql` (additive):

- `design_systems.template`.
- Canonical v1.1 columns: `components.size`, `preview_external_id`, `links`, `content_hash`;
  `component_variants.size`; `tokens.code_syntax`, `content_hash`.
- `source_relationships` table (RLS: members read, server writes).
- One source per Figma file: unique `(design_system_id, adapter_id, config->>'sourceKey')`.
- `import_jobs.summary` (the review data). `queued` means "uploaded, awaiting confirmation".
- `doc_blocks.basis`, `doc_blocks.generation_key`; `doc_pages.generated_at`.
- `publications.content`, `publications.template`; the published-needs-content check now refers to
  `content` instead of a storage path.
- Functions: `apply_import` (service role only), `save_doc_blocks` and `publish_documentation`
  (run as the caller, so RLS applies).

## Figma plugin

Source: `figma-plugin/src/` (`extract.ts` is the logic and is unit-tested with Figma-shaped objects;
`code.ts` is a thin bridge to the live API; `ui.html` is the panel). Build: `npm run plugin:build`
(also copies to `public/figma-plugin/`, which the Import page links to). Typecheck:
`npm run plugin:typecheck`.

**Install (Figma desktop):** _Plugins → Development → Import plugin from manifest…_ and choose
`figma-plugin/manifest.json` (or the downloaded `manifest.json`, keeping `dist/` beside it).

**Use:** open the design-system file, run **DocuMode Export**, choose pages, **Read this file**, then
**Download export**, and upload that file on the design system's Import tab.

It reads: file name, pages, components and component sets, variants and their sizes, component
properties (variant, boolean, text, instance-swap), documentation links, local variables (all modes,
aliases, scopes, code syntax), local paint, text and effect styles, the variables, styles and nested
components used inside each component, and one PNG preview per component (default variant).

It does **not** read, and says so in every export: auto layout, padding and spacing values, icons and
other image assets (only previews), layout grids, gradient/image paint styles, effect types other than
shadows and blurs, and anything from library files that are not part of the open file (counted, not
followed). It has no network access (`allowedDomains: ["none"]`) and never edits the design, except
for one private id stored on the file so a later export is recognised as the same file.

**Not yet verified inside Figma.** The extraction logic is tested against Figma-shaped objects
and the exported package is validated by the application's schema, but no one has run the built plugin
inside Figma yet. Do that first (see Phase 3).

## Import package specification (`documode.figma-export` 1.0.0)

Defined by the Zod schema in `adapters/figma-plugin/package.ts`. Unknown keys are rejected.

```text
format            "documode.figma-export"
schemaVersion     "1.0.0"
extractedAt       ISO 8601 with offset
generator         { name, version }
source            { fileKey | null, documodeFileId | null, fileName, editorType, scope: "file"|"pages" }
pages[]           { id, name, included }
components[]      { id, name, kind: "component"|"component-set", pageId, description | null,
                    size | null, links[], previewFile | null,
                    properties[]: { id, name, type, defaultValue | null, options | null },
                    variants[]: { id, name, propertyValues, size | null },
                    tokenIds[], instanceOfIds[] }
tokens[]          { id, name, origin, groupPath[], description | null, scopes | null,
                    codeSyntax | null, values[]: { mode, value } }   value = color | float | string |
                    boolean | typography | effects | alias
files{}           key → { mediaType: "image/png", encoding: "base64", data }
unsupported[]     { entityId | null, property, reason }
warnings[]        { code, severity, message, entityId? }
```

A file is recognised on later imports by `fileKey`, else `documodeFileId`, else its name (a
`file-id-not-stored` warning is raised in that last case). Each distinct file is a separate _source_
of the design system, so a design system can combine, say, a foundations file and a components file.

Normalisation to the canonical model (`normalise.ts`) never guesses: a missing fact is `unavailable`
or `unsupported` with a reason; an alias it cannot resolve keeps the token as `unsupported` raw data
with a warning; number variables are classed spacing or dimension only when their Figma scopes say so.

## Known limitations

- The plugin has not been run inside Figma (see above). Real files may expose shapes the fakes do not.
- Page order inside a section, and moving a page to another section, are not supported. Blocks reorder
  with up/down buttons, not drag and drop.
- Markdown cannot embed images; it notes where they are. JSON lists them by id only.
- Previews are one PNG of the default variant, capped at 480 px (up to 2x), 150 per export.
- The Free design-system limit is checked in code, not by a database constraint, so two simultaneous
  requests could both pass. Several workspaces per person are not limited.
- Published sites render per request (the nonce-based CSP requires it). They are not cached or on
  their own origin yet; see `docs/architecture.md` under known risks.
- Scans: uploaded images are checked by signature and size, not by a malware scanner.
- Email is still sent by Supabase's built-in sender, which only reaches the project team.
- A large import runs inside one request. 5,000 components and 50 MB are the validated ceilings; the
  Free plan allows 50 components.
- Source-removed components keep their documentation page, with a notice; nothing is deleted for you.

## Deployment

1. Apply the migration to each Supabase project: `npx supabase db push --remote` (README, Database).
2. Regenerate types if the schema changes: `npx supabase gen types --remote > src/lib/supabase/database.types.ts`.
   (This phase's types were edited by hand to match the migration; regenerating should produce no
   meaningful difference.)
3. No new environment variables. `SUPABASE_SECRET_KEY` is used by import apply, asset serving and the
   public site; keep it server-only.
4. Run `npm run plugin:build` and commit `figma-plugin/dist` and `public/figma-plugin` when the
   plugin changes.
5. Run `npm run check`, then `npm run test:live` against a non-production project.

## Phase 3 suggestions

1. Run the plugin in Figma against a real file and fix what differs; add a recorded real export as a
   test fixture.
2. Move published sites to their own route group, origin and caching policy.
3. Change review across imports as a first-class screen (accept or reject per change).
4. Page reordering, drag and drop, a table block, and inline component previews that render variants.
5. Billing, paid plans, custom domains and private documentation.
6. Retention for snapshots, orphaned Storage files and expired rate-limit rows (see Follow-ups in
   `database-schema.md`).

## Added after the first build

- **A new app shell** (modelled on the product owner's other app, Ordo): a 240px sidebar with the logo, a
  workspace dropdown (with "New workspace"), a "New design system" button and icon navigation; and a slim
  top bar with the page's name, a Quick actions dropdown, a theme toggle and the account menu. The theme is
  kept in a cookie so the server renders it with no flash. Menus use the filled row as their only hover
  state: no ring or border on top (see `DESIGN.md`, Menus).
- **The example design system** (`/app/example`): a read-only tour for people who want to see the result
  before importing their own. It has no database rows, no forms and no actions, so it cannot be changed. It
  is built from `src/modules/example/sample-package.ts`, a typed Figma export (the compiler checks it against
  the real package schema), which is read by the **real** adapter, mapped by the **real** import rows, turned
  into pages by the **real** generator, and shown by the **same** components and published-site renderer as a
  real design system. A few blocks are written "by a person" so all three kinds are on show. It is offered
  from onboarding, the dashboard, the sidebar and Quick actions, and exports Markdown and JSON like any other.
  Its preview images are in `public/example/previews/` (redraw with `node scripts/example/build-previews.mjs`).
- **An internal "unlimited" plan** (`src/modules/billing/plans.ts`): no limits, no DocuMode branding, not sold
  and not on the pricing page. Set it for someone who owns workspaces with
  `node --env-file=.env.local scripts/admin/set-plan.mjs <email> unlimited` (and `free` to undo). It writes to
  the project in `.env.local` with the service role, and a workspace created later starts on Free again.
