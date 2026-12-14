# Roadmap

Phase 0 and Phase 1 follow the product owner's briefs. Later steps are proposals.

| Step                    | Outcome                                        | State    |
| ----------------------- | ---------------------------------------------- | -------- |
| Phase 0. Foundation     | Architecture, schema, security, tokens         | Done     |
| Accounts and workspaces | Sign-in, members, invitations, design systems  | Done     |
| Phase 1. Website        | Public pages, waitlist, contact, SEO           | Built    |
| Phase 2. Core product   | Plugin import, review, generate, edit, publish | Built    |
| Generation and editing  | Generated pages, block editor                  | Built    |
| Publishing              | Versioned publications, public sites           | Built    |
| Later                   | Change review, export, billing, more sources   | Proposed |

## Phase 2

Built; see [phase-2.md](phase-2.md). The notes below were written before it, and the decision to import
by plugin replaces "Figma by link".

### Settled before Phase 2 (historical)

Tracked in [issue 4](https://github.com/prabhu-cg/DocuMode/issues/4). Decided: personal access token
first; built and tested with a free Starter seat, so mostly against saved sample responses.

- **Access:** a Figma OAuth app (recommended) or a personal access token per user. Tokens must be
  encrypted at rest.
- **Limits:** Figma limits file requests by seat type and by the plan that owns the file. View and
  Collab seats, and Starter files, get very few per month. Check the current table:
  https://developers.figma.com/docs/rest-api/rate-limits
- **Variables:** Figma's Variables REST API requires a full seat in an Enterprise organisation.
  Everyone else needs an exported token JSON file or a plugin for variables.

## Before opening to the public

- [ ] Connect an email provider (needs a domain), then switch sign-in links to codes.
- [ ] Add the GitHub token so contact messages open an issue; decide how waitlist sign-ups are noticed.
- [ ] Replace the privacy and terms placeholders with reviewed text.
- [ ] Approve the final name. (Logo and favicon: supplied 14 December 2026.)
- [ ] Use a separate Supabase project for development.

## Done

- [x] Waitlist and contact forms tested against the hosted project (9 December 2026).
- [x] Newsreader headlines confirmed.
- [x] Passwords disabled; isolation, invitations and the password attack tested live.
- [x] GitHub connected to Vercel; merges to `main` deploy to production.

## Open product decisions

Plan tiers and limits; data region and retention; final name and logo.

Decided: passwordless email links; invitations by copyable link; Google sign-in parked; Figma files
arrive by link.

Deferred: account deletion, display names.
