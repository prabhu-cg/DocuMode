# Roadmap

Proposed. Phases 2 onwards are not yet specified by the product owner.

| Phase                      | Outcome                                                         |
| -------------------------- | --------------------------------------------------------------- |
| **0. Foundation**          | Architecture, schema, RLS, canonical model, tokens (this phase) |
| 1. Accounts and workspaces | Sign-in, workspaces, members, design-system CRUD, app shell     |
| 2. First import            | Upload flow, job processing, Figma adapter, snapshots           |
| 3. Generation and editing  | Generated pages, block editor, ordering                         |
| 4. Preview and publishing  | Versioned publications, public sites                            |
| 5. Change review           | Reimport diff, accept or reject                                 |
| 6. Export                  | Documentation and developer-ready data                          |
| 7. Billing                 | Plans and entitlements                                          |
| Later                      | More source adapters                                            |

## Before Phase 1

- [x] Typography confirmed: Newsreader headlines.
- [x] Foreign keys indexed (migration `20261208000200`).
- [x] Supabase project created and migrations applied.
- [x] GitHub repository created and CI passing.

## Open product decisions

- Which Figma route, and which Figma plan users are assumed to have.
- Plan tiers and limits.
- Data region and retention requirements.
- Final name and logo.

Decided: passwordless email links (codes once an email provider is connected); invitations by
copyable link; Google sign-in parked.

## Phase 1 status

Built: sign-in and sign-out, workspaces, members, invitations, design systems, generated types,
guard tests.

Remaining:

- [x] Phase 1 migrations applied to the hosted project; types regenerated.
- [x] Live tests pass: isolation, invitations and the password attack (8 December 2026).
- [ ] Connect an email provider, then switch links to codes.

Deferred: theme toggle, workspace rename and delete, account deletion, display names.
