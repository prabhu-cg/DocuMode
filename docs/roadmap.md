# Roadmap

Proposed. Only Phase 0 has been specified by the product owner.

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
- [ ] Index the foreign keys flagged by the Supabase performance advisor (new migration).
- [x] Supabase project created and migrations applied.
- [x] GitHub repository created and CI passing.

## Open product decisions

- Sign-in methods (email link, password, Google, SSO).
- How teammates are invited.
- Which Figma route, and which Figma plan users are assumed to have.
- Plan tiers and limits.
- Data region and retention requirements.
- Final name and logo.

## Phase 1 definition of done

- Sign up, sign in, sign out, password or link recovery, rate limited.
- Create and switch workspaces; manage members and invitations.
- Create, rename and delete design systems.
- Generated database types in use.
- Tests for the auth guards, and e2e tests for two users proving isolation.
