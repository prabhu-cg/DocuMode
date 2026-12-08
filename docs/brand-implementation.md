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
- Flat at rest: depth is a hairline and a change of ground; shadows only for overlays.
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
| `--shadow-card`, `--shadow-device`            | Omitted                            | Flat cards; no device mockup              |
| Flat 40% scrim                                | `--scrim` token added              | Centralise it                             |

Not carried over: Yedara's logo, laptop mockup, marketing patterns and product components.

## Website

Marketing adds `text-copy` 16, `text-section` 36, `text-hero` 72 and `spacing-section`. Bands
alternate desk and paper. Content sits in hairline-ruled rows rather than card grids. The one
signature element is the three-column ledger (file, record, writing): gaps are dashed boxes and a
pending change is amber-tinted. No logo or favicon exists; an empty data icon is declared.

## Logo

DocuMode has no approved logo. `components/brand/wordmark.tsx` typesets the name. Do not
substitute an icon. No favicon is included for the same reason.

## Tokens

All in `src/styles/tokens.css`, the only file allowed to contain colour literals.

| Group       | Tokens / utilities                                                                                                                                                                                                                                                               |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Colour      | `background`, `surface`, `card`, `popover`, `ink`, `foreground`, `muted(-foreground)`, `primary(-hover, -soft, -text, -foreground)`, `accent(-foreground)`, `secondary`, `border(-strong)`, `input`, `ring`, `success`, `warning`, `info`, `destructive` (each `-soft`), `scrim` |
| Typography  | `font-sans`, `font-display`, `font-mono`; `text-label` 12, `body` 14, `title` 15, `lead` 18, `headline` 28, `display` 48                                                                                                                                                         |
| Spacing     | 4px grid; `gutter`, `gutter-lg`, `sidebar`, `control(-xs, -sm, -lg)`                                                                                                                                                                                                             |
| Radius      | `rounded-input`, `-menu`, `-card`, `-pill`                                                                                                                                                                                                                                       |
| Shadow      | `shadow-raised`, `shadow-drawer`                                                                                                                                                                                                                                                 |
| Borders     | `--border-width`, `border`, `border-strong`, `input`                                                                                                                                                                                                                             |
| Layout      | `max-w-prose`, `-marketing`, `-app`                                                                                                                                                                                                                                              |
| Breakpoints | `sm` 640, `md` 768, `lg` 1024, `xl` 1280, `2xl` 1536                                                                                                                                                                                                                             |
| Interaction | `focus-ring`, `pressable`, `--disabled-opacity`, `--press-scale`, `--duration-fast`, `--duration-overlay`                                                                                                                                                                        |

Tailwind's default colour and shadow palettes are removed, so off-system values produce no style.

## Rules enforced by tests

- No hex or colour functions, `bg-white` or `text-black` outside `tokens.css`.
- Listed text pairs meet 4.5:1, and input and focus colours 3:1, in both themes.

## Themes

Both are defined (`.light`, `.dark`). There is no user toggle yet; the app renders light. The
reference's decision (light or dark, no system option, default light) is proposed for Phase 1.

## Components

shadcn/ui (`components.json`), restyled: Button, Input, Label, Card, Badge. Newly added shadcn
components arrive with default styling and possibly new dependencies: restyle them to tokens and
review `package.json` before committing. Dialogs, drawers, menus and toasts should follow the
reference's patterns when first needed.
