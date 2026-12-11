# HO-004a · Designer → Lead · TASK-004 Step A, revision 5 (light and dark mode, start-side primary, map tools)

```
From: Product Designer   To: Lead (then BO checkpoint)   Ref: TASK-004 (D-067, D-068, D-071, D-072, D-074, D-075, D-076, D-077)
Type: Handoff
Status: SUBMITTED
Revision: 5 (adds D-075, D-076, D-077 to revision 4; revisions 4 and 3 below are kept as the base)
```

## Revision 5

**D-078 (Good is green):** Good is `#15803D` in light (white check 5.0:1 on the fill, 4.6:1 on Paper) and `#22C55E` in dark with an Ink check via new token `--on-good` `#151B14` (7.6:1 on the fill, 5.9:1 on surface 2; white would be 2.3:1). Applied in `06-map.html`, `brand-board.html` (status and dark sections, new "green status vs brand greens" saturation table) and `design-system.md`. `01-login.html` has no Good shape, so no change. Every blue-for-Good mention below is superseded.

Files changed: `screens/06-map.html`, `screens/01-login.html`, `design-system.md` (new section 4b; buttons, chips, icons updated; new "Primary action placement" and "Map tools"), `brand/brand-board.html` (new Dark mode section, dark-ready button and segmented rules, markers note). Screens 02–05 and 07–12 untouched.

### D-076 Primary action on the start side
- Phone map sheet: the primary (Add asset) is the first item, so it is on the right in Arabic and on the left in English; the count is pushed to the end with `margin-inline-start:auto`. Loading, empty and error rows follow the same order (action, then message). Logical CSS only.
- Asset card: View details is full width (spans from the start); close at the end. Login: full width. Dialog and form-footer rule written into design-system.md (primary, secondary, tertiary from the start side; DOM order the same).
- Exception, noted in design-system.md: the desktop top bar keeps Add asset at the end after the nav.

### D-075 Light and dark mode
- **Tokens.** Both screens now use one set of semantic tokens (`--bg --surface --surface-2 --text --text-2 --text-accent --line --primary --on-primary --secondary --inv --track --thumb --glass-1 --glass-2 --chip --bar --g-hi --g-spec --shadow --plate --ring-* --good --maint --out --e-* --w-* --i-bg`, logo and coast tokens) with a light and a dark value, set by `data-theme="light|dark"` on `<html>`. No component uses a raw colour. The only raw hexes left are the token definitions, the wireframe state bar (tooling), and the mock satellite imagery (a stand-in for the Esri tiles). Status shapes inside the sprite read the status tokens.
- **Dark palette.** Night `#151B14`; surfaces `#1E261C`, `#27311F`, `#2F3A2C`; text Mist `#E6E6E6`, text 2 `#B8C4B4`; accent and primary Pale jade `#BAC8B1` (Ink text); line `#34413A`; input border Slate `#6C8480`; green `#22C55E` (Ink check), amber `#F0B323`, red `#E5564B` with the white outline kept. Glass in dark: Night 0.72 / 0.80 / chip 0.84, bar `#1E261C` 0.86, same 18 px blur, highlight white 0.12, wash white 0.08, shadow black 0.45; same opaque fallback (swapped by variable).
- **Switch.** Three-way segmented control, System / Light / Dark, official Phosphor `desktop`, `sun`, `moon` (pasted from `brand/icons/sprite.svg`), each with an accessible name and the sliding thumb. In `06-map.html` it is in the account menu (a small glass popover opened by the account button; the full account menu is screen 02, Step B); in `01-login.html` it sits next to the language switch. Default follows `prefers-color-scheme` and keeps following it while System is selected; the choice is saved in `localStorage` (`ga-theme`); the `<head>` script sets the attribute before first paint.
- **State bar.** Both screens have a Theme selector (System / Light / Dark); `06-map.html` also has buttons to open the account menu and the legend card.
- **Base map.** The imagery and map objects are identical in both themes. Logo: light mark in light, dark mark in dark and on the Forest bar (tokens `--logo-l`, `--logo-d`). District labels and the search pill are plates with dark values.
- **Brand board.** New "Dark mode" section: dark palette, the theme switch, buttons in dark with states, glass in dark, and a live contrast table (rounded down).

### Dark contrast table (summary; the full live table is on the brand board)

| Pair | Ratio |
|---|---|
| Mist on Night / surface / surface 2 / surface 3 | 14.0 / 12.5 / 10.9 / 9.5 |
| Text 2 on surface / surface 2 / surface 3 | 8.6 / 7.5 / 6.6 |
| Pale jade on surface / surface 2 | 8.9 / 7.8 |
| Mist on glass 1 (0.72), glass 2 (0.80), chip (0.84), bar (0.86), each over white imagery | 5.6 / 7.4 / 8.6 / 8.1 |
| Text 2 on glass 2 over white imagery | 5.1 (not allowed on glass 1: 3.8) |
| Ink on the Pale jade primary: default, hover, pressed | 7.9 / 9.4 / 6.3 |
| Ink on the prominent tint (0.90) over black, worst point | 5.1 |
| Mist on plain glass (0.16, hover 0.22, pressed solid) | 5.5 / 4.8 / 7.6 |
| Plate (Night 0.94) | 11 |
| Status fills against surface 2: good, maintenance, out | 5.9 / 7.2 / 3.7 (UI 3:1) |
| Status glyphs: Ink on green, white on red, dark on amber | 7.6 / 3.6 / 7.2 (UI 3:1) |
| Banners: error, warning, info | 8.7 / 9.2 / 10.7 |
| Input border on field; focus ring on Night | 3.4; 10.0 |

**Pairs that needed adjusting:** glass level 1 from Night 0.62 to 0.72 (Mist was 3.9 over white imagery), level 2 to 0.80 and chip to 0.84 with it; plain-glass text is Mist, not jade (jade on the jade tint was 3.9); the dark segmented track is Night 0.45, not a jade tint (4.2); pressed plain glass is a solid `#3B4A37` (a 0.30 tint gave 4.2); the red status colour is lighter in dark (the light value gave 2.4 against the surface), and Good uses `#22C55E` with an Ink check (D-078). Text 2 stays off level-1 glass over imagery, the same rule as in light.

### D-077 Map tools (screen 06 and the brand board)
1. The layers panel holds only the boundary switches and the "unavailable" warning; the legend is gone from it.
2. The legend is a tiny glass icon button (Phosphor `list-bullets`, 32 px visible, 44 px tap area, name "Legend / دليل الرموز") that morphs into a small legend card (three status shapes with labels, a marker row, a cluster row); tap again, the card's own button or Esc closes it; while open the button's glass merges into the card (no glass on glass). The scale bar and Esri attribution are their own plate.
3. Control stack: 38 px buttons, 18 px icons, 44 px tap area, still one glass container; the desktop layers panel anchor moved 3 px to match.
4. Status filter chips show names only (phone rail and desktop panel). Markers, result rows and the legend card keep the shapes (NFR-014).
New text keys (proposed): `legend.marker`, `legend.cluster`, `theme.label`, `theme.system`, `theme.light`, `theme.dark`.

### Icons needed
None missing: `desktop`, `sun`, `moon` and `list-bullets` are in the sprite and used. `circle-half` is in the sprite and unused.

### Limits
Nothing was rendered here; please re-run the Playwright probe in both themes (map phone and desktop, login) and check the legend morph, the theme switch and Esc. The new contrast figures are by hand and the brand board recomputes them; if a figure there differs, the board is right.

## Revision 4: Liquid Glass (D-074)

Files changed: `brand/brand-board.html` (glass section rewritten, buttons and language switch updated), `design-system.md` (section 4a new, buttons and chips updated), `screens/01-login.html`, `screens/06-map.html`. Screens 02–05 and 07–12 untouched. The palette, logo, Phosphor icons, layout, states, `data-test` hooks, RTL behaviour and the `.on-phone` / `.on-desk` helpers (no `.ph` clash) are unchanged. New in both screens: a "Play transitions" switch in the state bar.

### Principle to application

| # | D-074 principle | Where it is applied |
|---|---|---|
| 1 | Sibling glass = one container | Map: control stack (already one, now `.gc` with edge, wash and shared hover); status chips floating over the map are now **one level-1 rail** (were separate plates); Legend chip + scale + Esri attribution are **one container** (were two pills); language switch = one track with one sliding thumb (map header, desktop bar, login card, brand board); phone tab bar = one glass bar. Brand board shows a vertical stack and a horizontal bar as `.gc`. |
| 2 | Glass only on chrome, never nested, max 2 layers | Glass: bars, stack, rail, legend container, sheet, layers panel, popover, login card. Solid: results panel, rows, inputs, tables. Inside-glass controls (buttons, thumb, selected chip, tab indicator) are tints with an edge and no blur. Search pill stays a white plate. No two blurred surfaces overlap: the layers panel replaces the sheet (the sheet fades out) instead of stacking on it. |
| 3 | Prominent and plain glass | Primary = Forest tint 0.80, white text, top hairline, soft bottom shade (Add asset, View details on phone, Log in, selected chip, layers button while open). Secondary = Pale jade 0.72, Forest text (View details on desktop, Retry, Clear filters). Desktop bar: Add asset stays the inverse Paper pill (a Forest tint on a Forest bar would vanish). |
| 4 | Interactive only on controls | Hover: white 0.6 on icon buttons in glass, lighter jade on plain, deeper tint (0.90) on prominent. Press: inset shadow plus darker fill (also on touch, `:active` is no longer inside the hover media query). Focus ring unchanged. Surfaces do not react. |
| 5 | Morphing | Phone sheet is now **one element**: height morphs between peek, asset card and results list (JS measures the content and sets `--sh`; content fades in). Layers panel: rises from the bottom on a phone; on desktop grows out of the layers button (44 px circle to 304 px panel, radius 22 to 24). Search pill widens and grows (16 to 8 px margin, 48 to 56 px) on focus while the chip rail fades. Language thumb slides. 0.25–0.32 s, ease-out; no motion under `prefers-reduced-motion`; "Play transitions" switch in the state bar and the brand board; transitions only after first paint. |
| 6 | Look | 1 px top highlight (white 0.5) and a 48 px specular wash (white 0.30 to 0) on level 1, level 2 and chip glass; blur 18 px; one shadow. |
| 7 | Readability | Levels 0.62 / 0.76 / 0.80 unchanged; Ink-only on level 1; plates unchanged; fallbacks kept. |

### Contrast, and the places it shaped the design

| Item | Worst case | Result |
|---|---|---|
| White on prominent tint (0.80) | over white backdrop | 5.11:1 pass. Hover 0.90: 6.65. Pressed 0.96: 12.2. Computed live on the brand board. |
| White specular wash on a prominent control | white 6% on top of the tint over white | about 4.4:1, **fails**. So prominent controls and the tinted bar get no wash (hairline and a darker bottom shade instead). This is the one place the skill's reflection look is limited by contrast. |
| Ink on level 1 rail (chips) over black | 4.81 | pass (Ink only; the wash only lightens, so it can only help) |
| Forest on the chip-glass stack and the legend container over black | 5.07 | pass |
| Plain secondary Forest on jade 0.72 over level 2 over black | 4.9 | pass |
| Glass-in-glass | n/a | No fallback to solid Forest was needed for contrast. Solid Forest is used only in the opaque fallback (reduced transparency, no `backdrop-filter`); the fallback is now one variable swap per file. |

One structural limit: the prominent button over a glass card has no blur of its own (blur would be glass on glass). It still reads as glass through the tint, highlight and shade; floating alone over the map it could take the blur, but no screen needs that.

### Limits and open points

- No browser run here: transitions, `:has()` and the sheet-height measuring are by code reading; please run the Playwright probe (phone: peek, list, card, layers, search focus; desktop: layers panel growth, popover) and the reduced-motion check. The pre-delivery checklist table below is from revision 3 and still stands; the rendered rows stay open.
- `:has()` (language thumb, search focus) needs a current browser; without it the thumb stays on the first option visually but the text colour still shows the state. Flag if the target browsers are older.
- Layers button position (`top = bar + 161 px`) assumes the stack order; if the stack changes, update the one number in the desktop block.
- Sheet height is measured in JS in the wireframe; the Developer can use any equivalent that animates the shape's height.
- No new questions for the BO; Q-053, Q-054, Q-059 and Q-060 are still open from revision 3.

---

# Revision 3 (kept as the base)

## Change round after the Lead's render review (map only; login and brand board approved)

Root cause of defects 1, 2 and 3: **a class-name clash in `06-map.html`.** `.ph` was both the icon class (`width:24px;height:24px`) and the "phone-only" helper. So every phone-only block (header, search and chips, sheet, tab bar, handle) was forced to 24 px, which collapsed the chips, the pill, the sheet (34×24 at x=394) and clipped the header title; and on desktop `.ph{display:none!important}` hid every icon. Fixed by renaming the helpers to `.on-phone` and `.on-desk`; `.ph` now means "icon" only. Every icon `svg` has an explicit 24 px size (16–20 px inside markers and chips) and `fill:currentColor`.

| # | Defect | Fix |
|---|---|---|
| 1 | Phone layout collapsed | The clash above. Sheet, search pill, chips and tab bar now size normally. |
| 2 | Header title clipped | Title is `flex:1 1 0` with ellipsis; the switch and account button are `flex:none`; the clash no longer shrinks the header. |
| 3 | Icons not rendered | The clash above. |
| 4 | Desktop chips overflow | The chips wrap onto two lines in the panel (the grid column is `minmax(0,1fr)`). The phone row still scrolls horizontally. |
| Q1 | Controls side | Start side at both widths (right in Arabic, left in English). Phone: below the chips. Desktop: top of the map, just past the results panel; the layers popover opens beside it. The Legend chip hides on a phone while a tall sheet is open. |
| Q2 | Grab handle | Expands the phone sheet to a half-height results list (new state "Phone: sheet expanded to results"); the handle collapses it. The Assets tab keeps the full list. |
| Q3 | Donut colours | Accepted as supplementary. |
| — | `data-test` hooks | `search`, `chips`, `sheet`, `ctrl-stack`, `result-row`, `cluster`, `marker` (listed in the screen note). `search` and `chips` appear once per layout (phone and desktop), `sheet` on the peek and on the asset card. |

I still cannot render: these fixes are by code reading, so please run the same Playwright probe again.

## Delivered

| Output | Path |
|---|---|
| Brand board (trimmed, with icons, markers and clusters) | `docs/02-product-design/brand/brand-board.html` |
| Design system (updated in place, section 7a Icons new) | `docs/02-product-design/design-system.md` |
| Login (minimalist) | `docs/02-product-design/screens/01-login.html` |
| Map (redesigned, modern map patterns) | `docs/02-product-design/screens/06-map.html` |
| Logo files, fonts README, icons | unchanged (`brand/*.svg`; `brand/icons/` is the Lead's) |
| Team board | TB-010 acknowledged; TB-011 posted |

Screens 02–05 and 07–12 are untouched (they still use revision 1 values; Step B moves them).

## Kept from revision 2 (not changed)

Jade palette and token names; Forest-for-text rule and contrast results; logo; glass levels 0.62 / 0.76 / chip 0.80 with blur 18 px; IBM Plex Sans Arabic, self-hosted, no network links; status shapes (green for Good, D-078); RTL and 375 px behaviour; text keys; the state switcher bar; screen notes (rewritten for the new designs).

## What I removed, and why

| Removed | Why |
|---|---|
| Primary button: arrow bubble, inner highlight gradient, drop shadows, lift on hover, scale on press | Decoration with no job. A pill in Forest is already clearly the main action. Hover and pressed now only darken the fill. |
| Secondary: white rim, inner highlight, shadows | A flat Pale jade tint is enough. |
| "Icon, glass" and "Inverse primary" as separate button kinds | Now four types: primary, secondary, tertiary, icon. The inverse is the primary on the dark bar; the glass is the control stack container, not a button. |
| Glass sheen gradient, inner highlight, two-part shadow | One shadow level only (`--shadow`), no sheen. Also makes the stated contrast figures exact (the sheen had added opacity that the figures ignored). |
| Language switch: 44 px tall pill with inner shadow | Small (32 px visible, 44 px tap area), flat. |
| Login backdrop: dashed Sage lines, faint pins, extra contour lines, Paper patch | Noise. Now sea, land and three contours. |
| Login: separate "Log in" heading, arrow bubble, coloured stripes on banners, extra shadows | The product name is the page title; the button says what happens. Banners are flat tints with an icon and text. |
| Map (old): header + search + separate filter button + count chip + legend panel + zoom column + layer button + popup | Replaced by the new layout below; fewer floating objects. |
| Brand board: Good-vs-green comparison table, clear-space and logo-contrast tables, Arabic and English lockup tiles, the interactive "try" demo, the dark-satellite and coast glass duplicates, 8 of 14 do/don't | Not needed by the Developer. The board is now: logo, palette with contrast, type, buttons with states, icons, markers and clusters, glass, status, do/don't. |
| Layer panel source hint (`layer.source`) | Not required by a story. |

## Map redesign (BO feedback, Lead's brief)

- **Phone:** slim glass header, one white search pill with the filter button inside, one scrollable row of status chips (All, Good, Needs maintenance, Out of service), then a bottom sheet with a grab handle. Peek = result count and **Add asset** (Data Entry and Admin only). Tapping a marker turns the sheet into the asset card (photo or "No photo", number, name, category, status, **View details**). The legend is a small Legend chip that opens the layers sheet. Tab bar: Map, Assets, More.
- **Desktop:** a solid start-side results panel (search, status chips, count, rows) synced with the map: hovering or focusing a row rings its marker, clicking selects it and opens a popover on the marker.
- **Controls:** one glass stack on the **end** side with zoom +, zoom −, divider, my location, layers. Scale bar and "Esri, Maxar" attribution in a small plate at the bottom start.
- **Markers:** white 28 px badge with the category icon in Forest, status shape badge on the corner; selected = 36 px with Forest ring. **Clusters:** white disc with the count and a donut ring split by status mix, three size steps.
- **Imagery mock:** SVG sea gradient and shore, block texture, parks, roads, grain, soft Arabic labels, near-black patch under the header (contrast worst case).
- **States kept:** loading, error, no match, boundaries unavailable (now in the sheet, the panel or the layers panel, not floating cards), province clusters, street markers, marker selected, imported without photo, layers open, filtered, search; role switch; Arabic RTL (map never mirrored) and English LTR; 360 / 375 / 1366.
- **One primary action:** Add asset. When a marker is selected on a phone, View details replaces it as the single primary. On desktop View details in the popover is secondary.
- The old "result count chip" is replaced by the count in the sheet peek (phone) and the panel (desktop), as the Lead's brief specifies.

## Icons used, and their Phosphor names (official SVGs from `brand/icons/sprite.svg`, filled, `currentColor`)

| Icon in the design | Phosphor name | Where |
|---|---|---|
| Map (tab, desktop panel) | `map-trifold` | map bottom tab bar |
| Assets (tab) | `map-pin` | map tab bar |
| More (tab) | `list` | map tab bar |
| Account | `user` | headers |
| Search | `magnifying-glass` | search pill, panel |
| Filter | `funnel` | inside the search pill |
| Zoom in; Add asset | `plus` | control stack; Add asset buttons |
| Zoom out | `minus` | control stack |
| My location | `crosshair` | control stack |
| Layers and legend | `stack` | control stack |
| Close | `x` | cards, popover, layers panel |
| Warning banner | `warning` | boundaries unavailable, load failed |
| Error banner | `warning-circle` | login error |
| Locked, session ended | `lock-key` | login |
| Show / hide password | `eye`, `eye-slash` | login (`eye-slash` is the toggled state, in the sprite, not yet wired) |
| Category icons | `lightbulb` (street light), `signpost` (sign), `armchair` (bench), `trash` (bin) | markers, list rows |

Status shapes (green circle + check, amber triangle + "!", red square + X) are not Phosphor icons: they are the D-066 status shapes, drawn once and kept. No icon was missing from the 52 provided, so none needs adding. No emoji anywhere.

## Pre-delivery checklist (`ui-ux-pro-max` `references/pro-rules.md`), run on screens 01 and 06

I had no browser or screenshot tool in this run, so every "pass" below is by reading the code against the rule, not by seeing it rendered. Items that need a rendered check are marked **Open** and are listed under the limits.

| # | Item | 01 Login | 06 Map | Note |
|---|---|---|---|---|
| P1 | Only relevant searches run | Pass | Pass | Data files read directly (script not runnable): Minimalism, Accessible and Ethical, Liquid Glass, Data-Dense, products Government and Hyperlocal |
| P2 | Quick Reference §1–§3 reviewed as a final pass | Pass | Pass | Contrast, focus, target size, reduced motion, loading buttons, font-display swap, CLS-free layout (fixed heights) |
| P3 | Tested at 375 px and landscape | Open | Open | 360/375/1366 layouts are coded and the switcher bar sets them; no render done; landscape not tested |
| P4 | Reduced motion and largest text size | Pass (motion) / Open (text) | Pass (motion) / Open (text) | `prefers-reduced-motion` stops all transitions and the spinner; sizes are in `em`, but not tried at the largest system text size |
| P5 | Dark mode checked separately | N/A | N/A | The brief has no dark mode; only the Forest bar and the dark logo are dark |
| P6 | Touch targets ≥ 44 px, nothing behind safe areas | Pass / Open | Pass / Open | Targets: 32 px switch, 40 px chips, 28 px markers and the grab handle have invisible 44 px extensions. Safe areas: wireframe only; the build must add `env(safe-area-inset-*)` to the header, tab bar and sheet |
| V1 | No emoji as icons | Pass | Pass | Phosphor sprite only |
| V2 | One icon family and style | Pass | Pass | Phosphor Regular; the status shapes are the only non-Phosphor symbols and are the D-066 shapes |
| V3 | Official brand assets, correct proportions, clear space | Pass | Pass | Logo mark unchanged, never mirrored |
| V4 | Pressed states do not shift layout | Pass | Pass | Only the fill changes; the scale and lift were removed |
| V5 | Semantic tokens, no ad-hoc colours | Pass | Partial | Tokens everywhere except the mock imagery, the ring colours of the cluster donut (the three status hex values) and `#fff` plates, which are listed in the design system |
| I1 | Pressed feedback on all tappables | Pass | Pass | Hover (pointer only), pressed fill, chip and row hover |
| I2 | Target size | Pass | Pass | See P6 |
| I3 | Micro-interaction timing from shared tokens | Pass | Pass | 0.15 s fills; spinner 0.8 s |
| I4 | Disabled states clear and non-interactive | Pass | Pass | Disabled switches in the layers panel; button disabled style |
| I5 | Screen reader order matches visual order; descriptive labels | Pass | Partial | Phone DOM order is: header, panel (hidden), map, search and chips, controls, legend, sheets, tab bar. The search is after the map in the DOM but above it visually; the build should move it before the map |
| I6 | No nested or conflicting gestures | Pass | Pass | Sheet dragging has button alternatives (handle, close); map pan is the only drag |
| L1 | Primary text ≥ 4.5:1 in light | Pass | Pass | Brand board recomputes in the browser |
| L2 | Normal primary and secondary text ≥ 4.5:1 | Pass | Pass | Forest on level-1 glass over black fails (3.07), so only Ink is used there |
| L3 | Dividers, borders, states visible | Pass | Pass | Input border 4.0:1; the control-stack divider is Slate green |
| L4 | Scrim measured | N/A | N/A | No modal scrim in these two screens |
| L5 | Both themes tested | N/A | N/A | One theme |
| Y1 | Safe areas respected | Open | Open | See P6 |
| Y2 | Scroll content not behind fixed bars | Pass | Pass | Map is full-bleed by design; nothing scrolls under the bars except the result list, which is inside the panel |
| Y3 | Small phone, large phone, tablet, landscape | Open | Open | Coded; not rendered |
| Y4 | Gutters adapt by size | Pass | Pass | 16 px phone, 112 px login desktop, 360 px panel |
| Y5 | 8 px spacing rhythm | Pass | Pass | 4 px only inside small controls |
| Y6 | Readable text measure | Pass | Pass | No long text blocks |
| A1 | Decorative icons `aria-hidden` | Pass | Pass | |
| A2 | Meaningful images and icons have a text alternative | Pass | Pass | Markers and clusters have `aria-label`; the logo mark has a label |
| A3 | Icon controls have a name and state | Pass | Pass | `aria-label`, `aria-pressed` on chips and switch, `aria-expanded` on layers |
| A4 | Form fields have labels, hints and errors | Pass | Pass | Login has visible labels; errors are banners at the top (see A11) |
| A5 | Colour is not the only indicator | Pass | Pass | Status = shape + label; the cluster donut colours are a quick read only and each cluster has a spoken breakdown |
| A6 | Reduced motion and dynamic text without breakage | Pass / Open | Pass / Open | See P4 |
| A7 | Sticky UI does not obscure keyboard focus | Open | Open | Sheet and bars are fixed; needs a rendered keyboard pass |
| A8 | Drag and swipe have alternatives | Pass | Pass | Handle and close button; zoom buttons for pinch |
| A9 | Authentication allows password managers and paste | Pass | N/A | `autocomplete` set, no paste blocking |
| A10 | Auto-rotating content has controls | N/A | N/A | None |
| A11 | Failed forms keep inline errors and focus an error summary | Partial | N/A | The login error is a single banner (`role="alert"`) at the top because it never says which field is wrong (US-001 AC2). There is no multi-field form on these screens |

**Totals (39 rows; a row marked "Pass / Open" counts as Open):** Login 27 Pass, 7 Open, 1 Partial, 4 N/A. Map 24 Pass, 7 Open, 2 Partial, 6 N/A.
No row fails. The Open rows need a rendered or device check (375 px and landscape, largest text size, safe areas, keyboard focus under fixed bars). The Partial rows are build notes (the search's DOM order on the map, ad-hoc colours in the mock imagery and donut).

## Conflicts between the skill and the project rules (project wins)

| Skill | Project rule | Decision |
|---|---|---|
| Liquid Glass style row: 10–30% glass opacity, heavier blur | D-067, D-071: levels 0.62 / 0.76 / chip 0.80, blur 18 px; glass for chrome only | Project rule kept; AA contrast against black imagery was measured for each level. |
| Minimalism row: 0 px radius, no shadows or gradients at all | Pill buttons (D-071), glass chrome (D-067) | Took the spirit (white space, one primary, fewer borders, flat buttons, one shadow). Kept pills and glass. |
| Government row: WCAG AAA mandatory | Brief and D-071: WCAG AA | AA is the target; most text pairs reach AAA anyway (Forest/Ink); Forest on glass over imagery is 4.6:1 and Ink-only on level 1. |
| Fonts via Google Fonts links in the style rows | D-017: self-hosted, no CDN | Self-hosted IBM Plex Sans Arabic (`@font-face` to `brand/fonts/`). |
| Hyperlocal row: Vibrant & Block-based accent | D-071 palette | Not used. |
| Skill checklist is for native apps (pt, dp) | Web app | Applied in CSS px; 44 px used for every target. |

## Limits

- **No rendered check.** No browser or screenshot tool this run. Please open `brand/brand-board.html`, `screens/01-login.html` and `screens/06-map.html` (Chrome or Edge; Safari if possible) and look at: the three imagery states at 375 and 1366; the donut ring on clusters (conic gradient); the 16 px status badge on a 28 px marker; the control stack position in Arabic (left) and English (right); the sheet and the controls stacking at 375 px; the phone header on one line at 360 px.
- **Fonts:** the IBM Plex Sans Arabic WOFF2 files are still not in `brand/fonts/` (Q-060). Pages fall back to Noto Sans Arabic, Segoe UI or Tahoma.
- The Arabic road and sea labels in the imagery mock are decorative sample text, not product copy.
- Marker and cluster positions use percentages of the mock; in the build the ArcGIS SDK places them.

## Questions

| # | Question | To | Suggested default |
|---|---|---|---|
| Q-053 | Is "الأصول الجغرافية / GeoAssets" the official product name? | BO | Keep it. |
| Q-054 | Should the public body's emblem appear next to the logo? | BO | No co-branding in v1. |
| Q-059 | Should "Good condition" be a different colour from the brand greens? | BO | No: Good must be green (D-078). |
| Q-060 | Please add the IBM Plex Sans Arabic WOFF2 files to `brand/fonts/`. | Lead | Add before the BO reviews. |
| New | ANSWERED by the Lead: controls on the start side at both widths; handle expands to a results list; donut colours are acceptable as supplementary. Applied. | Lead | — |
| — | Is this minimalist look with the new map the one the BO wants before all screens are restyled? | BO (checkpoint, D-068 rule 4) | — |

## Not in Step A (Step B, after the BO approves)

- Restyle screens 02–05 and 07–12 (copy the button, glass, icon and chip blocks from `01-login.html` and `06-map.html`), add `13-no-permission.html`, `screens/README.md`, updated `personas-and-flows.md` and `sitemap.md`, and the full `HO-004`.
- Screen 03's filter panel should reuse the status chips from the map (US-020 AC4).
