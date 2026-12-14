# Brand implementation

Reference: [Yedara `DESIGN.md`](https://github.com/prabhu-cg/Yedara/blob/main/DESIGN.md) (the
"Butter" system) and Yedara's `src/app/globals.css`, both read on 7 December 2026. Colour values
come from those files.

DocuMode brief: modern, professional, bold, geometric, intelligent, minimal, confident,
technically sophisticated, enterprise-ready.

## Kept from the reference

- Colour system, light and dark: white **paper**, butter **desk** for chrome, one amber accent.
- Amber is a fill only. Accent text is ochre (`primary-text`); text on amber is charcoal.
- Pill buttons, 8px inputs, ~11px menus, 20px cards.
- Flat at rest: depth is a hairline and a change of ground; shadows only for overlays (the website's laptop is the one exception, below).
- Selection is butter (`accent`), hover is sand (`muted`).
- Destructive actions are outlined with red text. One filled primary per view.
- Sentence case. No gradients, glows or second accent.
- Control heights 28 / 36 / 40 / 48px. App width 1400px, marketing 1152px, 288px sidebar.

- Newsreader 500 for every `h1`, `h2` and `.font-display`; DM Sans for everything else. The product
  owner confirmed the serif on 7 December 2026: "bold and geometric" is carried by shape, colour
  and layout, not by changing the headline face.

## Differences from the reference

| Reference                                     | DocuMode                           | Why                                       |
| --------------------------------------------- | ---------------------------------- | ----------------------------------------- |
| No monospace face                             | DM Mono for token names and values | Technical content; same family as DM Sans |
| Marketing section titles 36px, 48px from `sm` | `text-section` 36px                | One step is enough                        |
| 3px focus ring at 40% (inputs 30%)            | One 3px ring at 45%                | One consistent state                      |
| `--shadow-card`                               | Omitted                            | Flat cards                                |
| Flat 40% scrim                                | `--scrim` token added              | Centralise it                             |

Not carried over: Yedara's logo and product components. A laptop drawing and some marketing
patterns were added to the website later (see below).

## Website

Marketing adds `text-copy` 16, `text-section` 36, `text-hero` 72 and `spacing-section`. Bands
alternate desk and paper. The logo and favicon are the supplied SVG.

The home page was recomposed on 8 December 2026, following the product owner's other site, Ordo.
These are exceptions for the public website only:

- Centred hero with the second headline line in ochre; page heroes and closing bands centred.
- A MacBook-shaped laptop (`device-bezel`, `device-deck`, `shadow-device`) is the one resting object
  with a shadow, straddling a hard desk and paper split. Its screen shows real screenshots of the app
  (made-up sample data, labelled; provenance in `marketing-screenshots.md`).
- One hero entrance on load (the lid opens and the screen wakes) and one pinned scroll story (Read,
  Record, Write, Import again) that draws the next screenshot across the last. Phones, short
  windows, reduced motion and no JavaScript get an unpinned, finished state.
- Alternating feature rows with small made-up previews, and a questions accordion.

## Application collections

Workspaces and design systems follow the product owner's SiteNest layout: title and count with one
primary "New" button, a three-column card grid ending in a dashed tile, and a dashed empty state.
Creating happens in a dialog; rename is inline on the card; delete is confirmed. Card actions appear
on hover or focus, and always on touch screens. The header has an initial-avatar account menu.

## Logo

The logo is `public/brand/documode-logo.svg`, supplied by the product owner on 14 December 2026
(a yellow pill with a white circle holding a document-and-pencil mark); the owner replaced the
file twice more the same day, and the current file is the last one supplied. `components/brand/wordmark.tsx`
shows it beside the typeset name. The same file is the favicon (`src/app/icon.svg`). Do not redraw or
recolour it. The name itself is still a working name.

## Tokens

All in `src/styles/tokens.css`, the only file allowed to contain colour literals.

| Group       | Tokens / utilities                                                                                                                                                                                                                                                               |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Colour      | `background`, `surface`, `card`, `popover`, `ink`, `foreground`, `muted(-foreground)`, `primary(-hover, -soft, -text, -foreground)`, `accent(-foreground)`, `secondary`, `border(-strong)`, `input`, `ring`, `success`, `warning`, `info`, `destructive` (each `-soft`), `scrim` |
| Typography  | `font-sans`, `font-display`, `font-mono`; `text-label` 12, `body` 14, `title` 15, `lead` 18, `headline` 28, `display` 48                                                                                                                                                         |
| Spacing     | 4px grid; `gutter`, `gutter-lg`, `sidebar`, `control(-xs, -sm, -lg)`                                                                                                                                                                                                             |
| Radius      | `rounded-input`, `-menu`, `-card`, `-pill`                                                                                                                                                                                                                                       |
| Shadow      | `shadow-raised`, `shadow-drawer`, `shadow-device` (website)                                                                                                                                                                                                                      |
| Borders     | `--border-width`, `border`, `border-strong`, `input`                                                                                                                                                                                                                             |
| Layout      | `max-w-prose`, `-marketing`, `-app`                                                                                                                                                                                                                                              |
| Breakpoints | `sm` 640, `md` 768, `lg` 1024, `xl` 1280, `2xl` 1536                                                                                                                                                                                                                             |
| Interaction | `focus-ring`, `pressable`, `--disabled-opacity`, `--press-scale`, `--duration-fast`, `--duration-overlay`                                                                                                                                                                        |

Tailwind's default colour and shadow palettes are removed, so off-system values produce no style.

## Rules enforced by tests

- No hex or colour functions, `bg-white` or `text-black` outside `tokens.css`.
- Listed text pairs meet 4.5:1, and input and focus colours 3:1, in both themes.

## Themes

Both are defined (`.light`, `.dark`). The app has a toggle in its top bar. The choice is kept in a
`documode-theme` cookie (not local storage), so the server puts the class on `<html>` in the first
response: no flash, and no inline script for the CSP to allow. The default is light, with no system
option. The marketing site follows the same saved choice.

## Components

shadcn/ui (`components.json`), restyled: Button, Input, Label, Card, Badge. Newly added shadcn
components arrive with default styling and possibly new dependencies: restyle them to tokens and
review `package.json` before committing. Dialogs, drawers, menus and toasts should follow the
reference's patterns when first needed.
