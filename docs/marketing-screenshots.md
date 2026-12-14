# Marketing screenshots

The four screens on the home page's laptop (`public/marketing/screen-*.png`) are **real screenshots of
the working DocuMode app**, not illustrations. This file is their provenance.

| File                | Story step   | What it shows                                                                 | Highlight                                 |
| ------------------- | ------------ | ----------------------------------------------------------------------------- | ----------------------------------------- |
| `screen-read.png`   | Read         | The import review of a first import, before confirming                        | "Nothing has been changed yet."           |
| `screen-record.png` | Record       | The Button component with its properties, tokens, preview and a missing fact  | "The Figma component has no description." |
| `screen-write.png`  | Write        | The documentation editor, with a paragraph "Written by you" above suggestions | The written block                         |
| `screen-again.png`  | Import again | The review of a changed file: added, changed, removed, unchanged              | The "What will change" card               |

## What is real and what is made up

- **Real:** every pixel of the interface. The screens come from a production build of this repository
  (so there are no development overlays), signed in as a temporary user, driving the app the way a
  person would: create a workspace and a design system, upload an export, confirm, generate
  documentation, write a paragraph, upload a second, changed export.
- **Made up:** the design system. "Sample design system" has six components (Avatar, Badge, Button,
  Card, Input, Toggle), eighteen tokens and drawn preview images, all invented for the screenshots
  and written as a valid DocuMode Figma export (`src/modules/example/sample-package.ts`). It is not a
  customer's system and not a real Figma file. The page says so in the caption under the laptop.
- The sample package was **not produced by the Figma plugin inside Figma** (which has not been run
  inside Figma yet; see `docs/phase-2.md`). It has the same format the plugin writes and passes the
  same validation.

## Refreshing them

```bash
npm run build && npx next start -p 3300
node --env-file=.env.local scripts/marketing/capture.mjs http://localhost:3300
```

`scripts/marketing/capture.mjs` creates a temporary user and workspace in the Supabase project named
in `.env.local`, takes the four shots at 1100×688 (16:10) at 2x, writes them to `public/marketing/`,
and records where each highlight sits in `src/content/marketing-screens.json`. It deletes the
temporary user, workspace and stored files afterwards (the audit log keeps its append-only entries).
Retake the shots whenever the screens they show change visibly, and check that the ring still sits on
the right thing: the positions are measured, so a recapture updates them.

Captured 14–15 December 2026 against a production build of this branch.

## Accessibility

Each image has a descriptive `alt` (stored with its position in the JSON). The ring and its label are
decorative (`aria-hidden`); the caption, in a live region, says the same thing in words.
