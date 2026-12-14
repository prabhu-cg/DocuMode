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
  device-bezel: "#353335"
  device-deck: "#d9d4c7"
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
  device-lid:
    backgroundColor: "{colors.device-bezel}"
    rounded: "{rounded.card}"
    padding: "0.75rem"
  device-base:
    backgroundColor: "{colors.device-deck}"
    rounded: "{rounded.card}"
    height: "0.875rem"
---

# Design System: DocuMode

## Overview

**Creative North Star: "Desk and paper"**

DocuMode looks like a working document laid on a warm desk. White paper carries content, a pale butter desk carries chrome and alternate bands, and hairlines do the separating. One amber accent marks the main action. Headlines are set in a serif; everything people operate or read at length is in a plain sans.

The product keeps source data, its own record and human writing apart, and the visual system makes those differences visible: columns stay aligned, a missing fact is drawn as a gap, and a pending change is tinted and labelled. Marketing pages and signed-in screens share the same tokens and components; marketing is set larger and airier, the application tighter and narrower.

This record describes the built code. The approved brand decisions live in `docs/brand-implementation.md`, which is binding; token values live in `src/styles/tokens.css`.

**Key Characteristics:**

- White paper, butter desk, one amber accent.
- Flat at rest: a hairline and a change of ground (one marketing exception, the laptop).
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

### Device (marketing site only)

- **Bezel** (`device-bezel`) and **Deck** (`device-deck`): the lid and base of the drawn laptop on the home page. They are not general neutrals.

### Status

`success`, `warning`, `info` and `destructive` each pair a text colour with a `-soft` ground. They report state: success for built or kept, warning for a change awaiting review, destructive for errors and destructive actions. `info` is defined but appears only on the foundation reference sheet.

### Themes

Light and dark (warm charcoal) are both defined in `src/styles/tokens.css` under `.light` and `.dark`. The frontmatter holds the light values; dark values are in `.impeccable/design.json`. The application has a toggle (see Theme toggle); the default is light, and the choice is kept in a cookie so the server renders the right theme with no flash. The marketing site follows the same saved choice.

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

- **Hero** (500, 72px, 1.0): home headline from 640px; it uses the section size below that. Its second line is ochre (see The Centred Opening Exception).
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
- **Marketing composition:** left-aligned section headings; two-part splits (2:3 on feature groups and the questions list; equal halves, alternating sides, on the home feature rows from 1024px); lists as ruled rows with aligned columns; sequences and plans as ruled columns.
- **Home opening:** a centred desk hero, then the laptop (up to 52rem wide from 1024px, and never taller than the window allows) across a hard split, desk for the top 9rem and paper below.
- **Application:** a 240px desk sidebar the full height of the window from 1024px (stacked above the content below that), holding the logo and tagline, the workspace dropdown, a "New design system" outline pill, and 36px pill navigation rows with a drawn icon, in groups divided by hairlines (Dashboard; Design systems and Members; Profile). Beside it, a sticky 56px paper bar with the page's name on the left and, on the right, a "Quick actions" dropdown, the theme toggle and the account menu. The content area is up to 87.5rem, centred beside the sidebar, with 32px vertical padding; form and settings pages hold themselves to the 48rem prose measure. This follows the product owner's other app, Ordo. A page header sits 32px above its content; stacked cards sit 24px apart.
- **Signed-out screens:** one card up to 24rem, centred on desk beneath the wordmark.
- **Breakpoints:** 640, 768, 1024, 1280 and 1536px. Columns collapse to one below 768px (home feature rows below 1024px); the full marketing navigation appears from 1024px.

### Named Rules

**The Centred Opening Exception.** Marketing site only. Headings are left-aligned, except the home hero, the opening band of every other marketing page, and closing call-to-action bands, which are centred. The home headline alone is two-tone: charcoal first line, ochre (`primary-text`) second line. Form fields and their notes stay left-aligned inside a centred close. Application screens stay left-aligned.

## Elevation & Depth

Flat. Depth is a hairline plus a change between paper and desk. Cards, rows and previews carry no shadow. The one resting shadow is the marketing laptop.

### Shadow Vocabulary

- **Raised** (`box-shadow: 0 2px 4px -1px #1b1a1a0f, 0 8px 24px -6px #1b1a1a24`): the confirmation dialog, over the scrim.
- **Drawer** (`box-shadow: -12px 0 40px -12px #1b1a1a33`): defined for a side drawer; no component uses it yet.
- **Device** (`shadow-device`, `box-shadow: 0 2px 4px -1px #1b1a1a14, 0 40px 80px -24px #1b1a1a40`): the lid and base of the home laptop, from 1024px. Nothing else.

The marketing header is the one translucent surface: paper at 90% with a backdrop blur, over a hairline.

### Named Rules

**The Leaves-The-Page Rule.** A shadow is allowed only on something that leaves the page plane.

**The One Device Exception.** Marketing site only. The charcoal laptop is the one resting object with a shadow. It does not license shadows on cards, previews or application screens.

## Shapes

Radius follows the role of the object: pills for buttons, badges, navigation items and segmented controls; 8px for inputs, selects, textareas, gap boxes and preview frames; about 11px for menus; 20px for cards, dialogs and large previews; about 5px for swatches and small focus targets.

The home laptop is MacBook-shaped: a 20px-cornered lid with a square bottom edge, a thin bezel (10px at the sides, 16px at the top, with a small camera dot), a 5px-cornered screen in the 16:10 ratio of the captures, and a base 5% wider on each side with 20px lower corners, a hairline lip and a shallow thumb recess. There is no notch, no menu bar and no brand mark on it. Below 1024px it is a plain 20px panel with a hairline.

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

### Laptop screen and scroll story

The signature element of the marketing site, and its only product evidence: the laptop screen shows four **real screenshots of the working app**, not an illustration. The data in them is a made-up "Sample design system" and the caption beneath says so. The four screens are the story's steps, "Read" (the import review, with "Nothing has been changed yet."), "Record" (a component with the facts the file could not give left saying so), "Write" (the editor, with one block marked "Written by you" among extracted and suggested ones) and "Import again" (the review of a changed file, with what is added, changed and removed). How they were made is in `docs/marketing-screenshots.md`.

A **highlight ring** (2px `primary-text` border, 8px radius, no fill, no glow) marks the part of each screen the caption is about, with an amber pill label beside it (above, below or inside the ring, wherever it hides least). Its position is measured from the capture, not drawn by eye, and stored in `src/content/marketing-screens.json`.

Under the laptop, a pill-shaped segmented control with the four steps; one `accent` pill glides to the chosen step. A one-line caption in lead size follows the state. Marketing home only. From 1024px wide and 704px tall, with motion allowed, the laptop sticks in the viewport over a 320vh track and scrolling advances the steps; the buttons scroll to the matching position. Otherwise it is unpinned and the buttons switch screens directly, starting at "Write". Without scripting the buttons are removed and the "Import again" screen is shown.

### Example design system

A read-only tour under the application's own frame. It opens with a pale `info-soft` note saying it is read-only (and offering "Start your own"), then the name, tabs (Overview, Components, Tokens, Documentation, Published site) and the page. The overview is a main column (what you are looking at, four counts taken from the sample itself, and a numbered tour, because the order of the steps carries meaning) beside a sticky card with the one filled primary, "Create your design system". Nothing on any of its pages is a form, an input or a control that changes data.

### Menus

Dropdowns (the workspace switcher, Quick actions, the account menu) are paper popovers with a hairline, an 11px radius and the raised shadow, because they leave the page plane. Rows are 11px-radius, and **the filled `muted` row is the only hover and keyboard highlight**: no ring, border or outline on top of it, because the menu moves focus to the row under the pointer and a focus ring there would draw a second border round the same thing. The current workspace carries a drawn check. Quick actions rows have a 32px `primary-soft` icon tile, a semibold title and a one-line description in grey; what is offered depends on the person's role and on the design system they are looking at (or, elsewhere, the one they used last). The workspace dropdown also offers "New workspace", which opens a small dialog.

### Theme toggle

An icon-only ghost button in the top bar (a moon in light, a sun in dark). It switches at once and keeps the choice in a cookie.

### Questions list

Native disclosures as hairline-ruled rows: a 16px semibold question, a 16px drawn chevron in grey that turns over when open, and the answer held to the prose measure.

### Product previews

The home feature rows and the documentation page use illustrations built in markup from the real tokens, in 20px hairline frames. The page says nearby that they use made-up data and what is planned: the feature rows carry a status badge beside each preview. The laptop is the exception: it shows real screenshots (see above).

### Wordmark

The supplied logo (`public/brand/documode-logo.svg`: a yellow pill with a white circle holding a document-and-pencil mark) at 28px high, beside the name typeset in bold DM Sans. The logo is decorative where the name is beside it. It is also the favicon (`src/app/icon.svg`). It is never redrawn or recoloured.

### Motion

Motion is limited to state feedback; reduced-motion preference collapses all transitions and animations. For the laptop that means no rotation, wipe or scale: the lid, the screenshots and the ring change by opacity only (250–300ms, deliberately exempted from the global collapse of durations, so the new screen can still be told from the old) and the story is not pinned.

**The Marketing Story Exception.** Marketing site only, and only these three:

- **One hero entrance** on load: headline lines and the text block rise and unclip (800ms; delays 0, 90 and 200ms), then the laptop **opens**: seen from the front, the lid rises about its bottom edge from lying toward the viewer to upright (1100ms after 200ms, from 68° in 3600px perspective, on an ease-in-out curve rather than the page's usual ease-out-expo, which would finish the swing in 200ms), the screen wakes from dark and soft to sharp (700ms from 850ms; blur is limited to the screen and runs once), and the first highlight ring arrives (from 1750ms), after which the step control and caption fade in (500ms from 900ms), so the step settling after the page starts is never seen as a slide. Below 1024px the screenshot simply rises into place.
- **One pinned scroll story**: the next screenshot is drawn across the last like a curtain from the left (750ms clip-path ease-out-expo) and withdrawn the same way when scrolling back; the ring re-arrives on the new screen about 420ms later (520ms, from 3.5% larger); the step control's pill glides (450ms). The ring and curtain are the only things that move between steps.
- **Questions open and close** (300ms, chevron included) where the browser supports it; elsewhere they toggle.

Arrivals use `ease-out-expo`; departures are short linear fades. All run only when motion is allowed. Application screens keep state feedback only.

## Do's and Don'ts

### Do:

- **Do** take every colour, radius, shadow and control height from the tokens.
- **Do** separate content with hairlines and a change between paper and desk.
- **Do** keep one filled primary per view and make the rest outline or ghost.
- **Do** show missing data as a labelled dashed box and a pending change as a warning tint with a text badge.
- **Do** label anything unbuilt as planned or as a preview.
- **Do** write in sentence case.
- **Do** keep visible focus and 4.5:1 text contrast in both themes (3:1 for field and focus colours).
- **Do** keep the centred openings and closes, the entrance and scroll story, and the device shadow to the marketing site, within their named exceptions.

### Don't:

- **Don't** use amber as text colour.
- **Don't** add gradients, glows or a second accent. The hard-stop desk and paper split behind the home laptop is two flat grounds, not a licence for blends.
- **Don't** put shadows on cards or anything resting on the page; the marketing laptop is the only exception.
- **Don't** make a destructive action a solid red block.
- **Don't** invent a logo, icon mark or substitute symbol for the wordmark.
- **Don't** write colour literals outside `src/styles/tokens.css`.
- **Don't** signal a state by colour alone; pair it with words.
