---
name: DocuMode
description: Your design system, clearly documented.
colors:
  background: "#ffffff"
  surface: "#fcfaf3"
  card: "#ffffff"
  card-foreground: "#4d4a4d"
  popover: "#ffffff"
  popover-foreground: "#4d4a4d"
  foreground: "#353335"
  ink: "#4d4a4d"
  muted: "#f8f4e4"
  muted-foreground: "#6b6b6b"
  secondary: "#f8f4e4"
  secondary-foreground: "#353335"
  primary: "#e8b923"
  primary-hover: "#d4a615"
  primary-foreground: "#353335"
  primary-soft: "#faf4df"
  primary-text: "#826400"
  accent: "#faf4df"
  accent-foreground: "#826400"
  border: "#ece5cc"
  border-strong: "#dccfa6"
  input: "#8a7f6e"
  ring: "#826400"
  success: "#146c43"
  success-soft: "#e6f4ec"
  warning: "#8a5a00"
  warning-soft: "#fdf3e0"
  info: "#1f5f9e"
  info-soft: "#ebf3fb"
  destructive: "#b3261e"
  destructive-soft: "#fdeceb"
  scrim: "#35333566"
typography:
  hero:
    fontFamily: "Newsreader, Georgia, serif"
    fontSize: "4.5rem"
    fontWeight: 500
    lineHeight: 1
    letterSpacing: "-0.02em"
  display:
    fontFamily: "Newsreader, Georgia, serif"
    fontSize: "3rem"
    fontWeight: 500
    lineHeight: 1
    letterSpacing: "-0.02em"
  section:
    fontFamily: "Newsreader, Georgia, serif"
    fontSize: "2.25rem"
    fontWeight: 500
    lineHeight: 1.15
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Newsreader, Georgia, serif"
    fontSize: "1.75rem"
    fontWeight: 500
    lineHeight: 1.25
    letterSpacing: "-0.02em"
  lead:
    fontFamily: "DM Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.125rem"
    lineHeight: 1.55
  copy:
    fontFamily: "DM Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    lineHeight: 1.6
  title:
    fontFamily: "DM Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 600
    lineHeight: 1.4
  body:
    fontFamily: "DM Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    lineHeight: 1.43
  label:
    fontFamily: "DM Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: "1rem"
  mono:
    fontFamily: "DM Mono, ui-monospace, monospace"
    fontSize: "0.875rem"
    lineHeight: 1.43
rounded:
  sm: "0.3rem"
  input: "0.5rem"
  menu: "0.7rem"
  card: "1.25rem"
  pill: "9999px"
spacing:
  unit: "0.25rem"
  gutter: "1rem"
  gutter-lg: "2rem"
  control-xs: "1.75rem"
  control-sm: "2.25rem"
  control: "2.5rem"
  control-lg: "3rem"
  section: "5rem"
  sidebar: "18rem"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
    rounded: "{rounded.pill}"
    padding: "0 1.25rem"
    height: "{spacing.control}"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
  button-outline:
    backgroundColor: "{colors.background}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.pill}"
    padding: "0 1.25rem"
    height: "{spacing.control}"
  button-outline-hover:
    backgroundColor: "{colors.muted}"
  button-secondary:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.pill}"
    height: "{spacing.control}"
  button-ghost:
    textColor: "{colors.foreground}"
    rounded: "{rounded.pill}"
    height: "{spacing.control}"
  button-destructive:
    backgroundColor: "{colors.background}"
    textColor: "{colors.destructive}"
    rounded: "{rounded.pill}"
    height: "{spacing.control}"
  button-destructive-hover:
    backgroundColor: "{colors.destructive-soft}"
  input:
    backgroundColor: "{colors.background}"
    textColor: "{colors.foreground}"
    typography: "{typography.body}"
    rounded: "{rounded.input}"
    padding: "0 0.75rem"
    height: "{spacing.control}"
  card:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
    padding: "1.25rem"
  badge:
    backgroundColor: "{colors.primary-soft}"
    textColor: "{colors.primary-text}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "0 0.5rem"
    height: "1.25rem"
  nav-item:
    textColor: "{colors.foreground}"
    rounded: "{rounded.pill}"
    padding: "0.5rem 0.75rem"
  nav-item-current:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.accent-foreground}"
---

# Design System: DocuMode

## Overview

**Creative North Star: "Desk and paper"**

DocuMode looks like a working document laid on a warm desk. White paper carries content, a pale butter desk carries chrome and alternate bands, and hairlines do the separating. One amber accent marks the main action. Headlines are set in a serif; everything people operate or read at length is in a plain sans.

The product keeps source data, its own record and human writing apart, and the visual system makes those differences visible: columns stay aligned, a missing fact is drawn as a gap, and a pending change is tinted and labelled. Marketing pages and signed-in screens share the same tokens and components; marketing is set larger and airier, the application tighter and narrower.

This record describes the built code. The approved brand decisions live in `docs/brand-implementation.md`, which is binding; token values live in `src/styles/tokens.css`.

**Key Characteristics:**

- White paper, butter desk, one amber accent.
- Flat at rest: a hairline and a change of ground.
- Hairline-ruled rows and columns for lists and comparisons.
- Pill controls, 8px fields, 20px containers.
- Newsreader for headlines, DM Sans for the rest, DM Mono for technical strings.
- Sentence case, plain British English.

## Colors

A warm, near-monochrome set of whites, creams and charcoals with a single amber.

### Primary

- **Butter Amber** (`primary`, `primary-hover`): the fill of the one primary button, and small token swatches. Text on it is charcoal (`primary-foreground`).
- **Ochre** (`primary-text`, `ring`): accent-coloured text, links, step numerals, the caret and the focus ring.
- **Butter Wash** (`accent`, `primary-soft`): current navigation item, pressed segmented option, soft badge and text selection.

### Neutral

- **Paper** (`background`, `card`, `popover`): content ground, containers, fields and dialogs.
- **Desk** (`surface`): marketing hero and alternate bands, footer, application header and sidebar, dialog footer, and the authored column of the ledger.
- **Sand** (`muted`, `secondary`): hover ground and the secondary button.
- **Charcoal** (`foreground`): headings and emphasised text. **Soft Charcoal** (`ink`): default body text. **Grey** (`muted-foreground`): notes, captions, placeholders.
- **Hairline** (`border`): every default rule and container edge. **Strong Hairline** (`border-strong`): outline buttons, outline badges, rules that open a column or step.
- **Field Stroke** (`input`): form field borders and dashed gap boxes.

### Status

`success`, `warning`, `info` and `destructive` each pair a text colour with a `-soft` ground. They report state: success for built or kept, warning for a change awaiting review, destructive for errors and destructive actions. `info` is defined but appears only on the foundation reference sheet.

### Themes

Light and dark (warm charcoal) are both defined in `src/styles/tokens.css` under `.light` and `.dark`. The frontmatter holds the light values; dark values are in `.impeccable/design.json`. The application renders light and has no toggle.

### Named Rules

**The Fill-Only Amber Rule.** Amber is a ground, never text. Accent text is ochre.

**The One Primary Rule.** One filled primary button per view. Header calls to action and repeated choices (such as plan columns) are outline buttons.

**The Token Source Rule.** Colour literals live only in `src/styles/tokens.css`. Tailwind's default colour and shadow palettes are removed.

## Typography

**Display Font:** Newsreader 500 (with Georgia)
**Body Font:** DM Sans (with ui-sans-serif, system-ui)
**Mono Font:** DM Mono (with ui-monospace)

**Character:** a bookish serif for headings over a clean geometric sans, so pages read as documents and controls read as tools.

### Hierarchy

- **Hero** (500, 72px, 1.0): home headline from 640px; it uses the section size below that.
- **Display** (500, 48px, 1.0): headline of every other marketing page, and large prices.
- **Section** (500, 36px, 1.15): marketing section titles from 640px; headline size below that.
- **Headline** (500, 28px, 1.25): application page titles, centred-card titles, plan, integration and principle names, step numerals.
- **Lead** (18px, 1.55): marketing introductions; semibold for feature row titles. Dialog titles use this size in Newsreader.
- **Copy** (16px, 1.6): marketing body text.
- **Title** (600, 15px, 1.4): card, list and column titles.
- **Body** (14px, 1.43): application text, controls, forms, tables and product previews.
- **Label** (600, 12px, 16px): field labels, badges, table and column headers.

Body paragraphs are limited by the 48rem prose measure. Headlines on marketing pages balance their lines.

### Named Rules

**The Serif Heading Rule.** Every `h1`, `h2` and `.font-display` is Newsreader 500 at -0.02em, whatever weight or tracking a utility adds. A heading that is really a small label (card titles in the application, legal subheads) opts out explicitly with `font-sans`.

**The Mono For Machines Rule.** DM Mono is for strings a machine would read: token names, property names and invitation links.

## Layout

A 4px spacing grid with named steps for gutters, control heights, section padding and the sidebar.

- **Marketing:** centred container of 72rem with 16px gutters, 32px from 1024px. Full-width bands alternate desk and paper, each separated by a hairline, with 64px vertical padding and 80px from 640px. The header is 64px and sticky.
- **Marketing composition:** left-aligned headings; two-part splits (3:2 in the hero, 2:3 on feature groups); lists as ruled rows with aligned columns; sequences and plans as ruled columns.
- **Application:** 64px desk header, 288px sidebar from 1024px (stacked above content below that), content area up to 87.5rem with 40px vertical padding, and page content held to the 48rem prose measure. A page header sits 32px above its content; stacked cards sit 24px apart.
- **Signed-out screens:** one card up to 24rem, centred on desk beneath the wordmark.
- **Breakpoints:** 640, 768, 1024, 1280 and 1536px. Columns collapse to one below 768px; the full marketing navigation appears from 1024px.

## Elevation & Depth

Flat. Depth is a hairline plus a change between paper and desk. Cards, rows and previews carry no shadow.

### Shadow Vocabulary

- **Raised** (`box-shadow: 0 2px 4px -1px #1b1a1a0f, 0 8px 24px -6px #1b1a1a24`): the confirmation dialog, over the scrim.
- **Drawer** (`box-shadow: -12px 0 40px -12px #1b1a1a33`): defined for a side drawer; no component uses it yet.

The marketing header is the one translucent surface: paper at 90% with a backdrop blur, over a hairline.

### Named Rules

**The Leaves-The-Page Rule.** A shadow is allowed only on something that leaves the page plane.

## Shapes

Radius follows the role of the object: pills for buttons, badges, navigation items and segmented controls; 8px for inputs, selects, textareas, gap boxes and preview frames; about 11px for menus; 20px for cards, dialogs and large previews; about 5px for swatches and small focus targets.

Rules are 1px. A 2px strong hairline opens a numbered step, and a plan column when plans are stacked. A dashed border means something is absent.

## Components

Components are shadcn/ui primitives restyled to the tokens, plus a few product-specific pieces. Newly added ones must be restyled before use.

### Buttons

Quiet, compact pills with semibold 14px labels.

- **Sizes:** 28, 36, 40 and 48px high; 48px for marketing calls to action. A square 40px icon size exists.
- **Variants:** primary (amber fill), outline (paper, strong hairline, sand hover), secondary (sand fill, border appears on hover), ghost (sand hover), destructive (outline with red text, soft red hover), link (ochre, underlined).
- **States:** 150ms colour transition, scale to 98% while pressed, 50% opacity when disabled. Pending submissions disable the button.
- **Focus:** a 3px ring in `ring` at 45% with a `ring` border; a 2px outline in forced-colours mode. Elements without this treatment get a 2px outline offset by 2px.

### Badges

20px pills with 12px semibold text. Soft, secondary, outline and the four status variants. On the website, built features read "Built, not yet open" (success) and unbuilt ones "Planned" (outline).

### Cards / Containers

20px corners, hairline border, paper ground, 20px padding with 16px gaps (24px on signed-out screens). List cards remove padding and separate full-width rows with hairlines; linked rows turn sand on hover.

### Inputs / Fields

40px high, 8px corners, field-stroke border, paper ground, 12px side padding, label above. Invalid fields take a destructive border. Selects are native with a drawn chevron. Errors are red text and confirmations green text beneath the form.

### Navigation

Pill items with 12px by 8px padding; the current item is butter with semibold ochre text, hover is sand. The marketing header holds the wordmark, links, "Sign in" and an outline "Get started", with a text "Menu" button below 1024px that closes on Escape. The workspace sidebar puts a native disclosure switcher (menu radius) above its links.

### Confirmation dialog

Only destructive actions interrupt. Paper body with a serif title, desk footer with right-aligned actions, 20px corners, raised shadow over the scrim, up to 28rem wide.

### Truth ledger

The signature element of the marketing site: one 20px container holding a table of facts under three aligned columns, "The file said", "DocuMode holds" and "You wrote". The authored column sits on desk. A missing fact is a dashed box with grey text saying why. A segmented control switches between "First import" and "Import again"; changed source and record cells tint `warning-soft` over 500ms with a "To review" badge, and authored text stays put with a "Kept" badge. Below 768px each fact stacks and every value carries its column name. A caption states that it is a preview with made-up data.

### Product previews

Illustrations are built in markup from the real tokens, not as screenshots, and each says in its caption that it shows planned behaviour.

### Wordmark

The name typeset in bold DM Sans. There is no logo, mark or favicon.

Motion is limited to state feedback; reduced-motion preference collapses all transitions and animations.

## Do's and Don'ts

### Do:

- **Do** take every colour, radius, shadow and control height from the tokens.
- **Do** separate content with hairlines and a change between paper and desk.
- **Do** keep one filled primary per view and make the rest outline or ghost.
- **Do** show missing data as a labelled dashed box and a pending change as a warning tint with a text badge.
- **Do** label anything unbuilt as planned or as a preview.
- **Do** write in sentence case.
- **Do** keep visible focus and 4.5:1 text contrast in both themes (3:1 for field and focus colours).

### Don't:

- **Don't** use amber as text colour.
- **Don't** add gradients, glows or a second accent.
- **Don't** put shadows on cards or anything resting on the page.
- **Don't** make a destructive action a solid red block.
- **Don't** invent a logo, icon mark or substitute symbol for the wordmark.
- **Don't** write colour literals outside `src/styles/tokens.css`.
- **Don't** signal a state by colour alone; pair it with words.
