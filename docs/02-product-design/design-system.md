# GeoAssets — Design system

| Field | Value |
|---|---|
| Phase | 02 Product Design |
| Task | TASK-004 (Step A revision 5: light and dark mode D-075, start-side primary D-076, map tools D-077; revision 4: Liquid Glass, D-074; revision 3 minimalist, D-072; "Jade pebble morning", D-071; glass D-067; identity D-068) |
| Author | Product Designer |
| Status | DRAFT (revision 3 submitted for the Step A checkpoint, HO-004a) |
| Date | 2026-12-10 |
| Visual reference | `brand/brand-board.html` (renders every token on this page and recomputes every contrast ratio in the browser) |

**Revision 3 (minimalist, D-072) in one paragraph.** Palette, token names, logo, glass levels (0.62 / 0.76 / chip 0.80, blur 18 px), font and status shapes are unchanged. What changed: four button types only, all flat; one primary action per screen; **one shadow level** (`--shadow`, floating chrome only); no sheen, inner highlights, gradients or arrow bubbles; an **8 px spacing grid**; **at most three type sizes per screen**; icons are one family (Phosphor Regular, section 7a); the map has a new marker, cluster and control design (section 8). Sections below are updated in place; where revision 2 had something that is now gone, it is not listed.

Scope note: revision 2 applies the new tokens to `brand/`, `screens/01-login.html` and `screens/06-map.html`. Screens 02–05 and 07–12 still carry the revision 1 values (Tide, Deep tide, Haze, Pearl, white glass). Those values are void; the screens move to these tokens in Step B, after the BO approves the look.

Contrast figures here were calculated by hand with the WCAG 2.2 formula and are shown to one decimal (a few values near a limit are written as "fail" or "pass" for that reason). The brand board recomputes the same pairs in the browser and rounds down to two decimals, never up; if a figure differs, the board is right.

## 0. Plan and review

**Subject.** A map-based register of municipal assets (street lights, trees, guide signs) in the Eastern Province, used by a public body: field staff on phones in the sun, and office staff on desktops for long sessions. The main job is to put an asset on the map correctly and find it again.

**Direction.** "Jade pebble morning": the BO's five soft greens and greys, used on low-glare surfaces, with Apple-style glass for chrome only (D-067). One memorable element, the coastline-contour backdrop with the grid-pin mark; everything else stays quiet so the map and the data lead. The palette is low in contrast with itself, so the design rule is blunt: **Forest carries all text and buttons; the other four colours are surfaces, icons, borders and large graphics.**

**Review against the defaults.** Checked against the common generated looks: no cream with terracotta, no black with neon, no newspaper hairlines, no ALL-CAPS eyebrows, no identical card grid. Changes made during the review:
1. First draft used Sage for buttons. White on Sage is 3.28:1, so buttons moved to Forest.
2. First draft put Slate green text on glass. Over dark imagery it fails, so text on glass is Ink or Forest only, and anything paler goes on a plate.
3. Good condition is a vivid green (D-078, BO answer to Q-059). It is kept apart from the muted brand greens by saturation, and always carries its circle, check and label (section 3).
4. The dark logo could not be the same colourway (a Forest tile vanishes on a Forest bar), so it is an inverse colourway of the same shape.

## 1. Brand identity

| Asset | File | Use |
|---|---|---|
| Primary lockup, bilingual | `brand/logo.svg` | Login, user guide cover, release notes |
| Arabic lockup | `brand/logo-ar.svg` | Arabic documents, narrow places |
| English lockup | `brand/logo-en.svg` | English documents |
| Dark-background lockup | `brand/logo-dark.svg` | On Forest, Ink or the Forest glass bar |
| One-colour lockup | `brand/logo-mono.svg` | Stamps, single-colour print (Forest; Paper on dark) |
| Mark (app icon) | `brand/logo-mark.svg` | 40 px and larger |
| Small mark | `brand/favicon.svg` | 16–32 px: favicon, phone home screen |
| One-colour mark | `brand/logo-mark-mono.svg` | One colour; recolour with the single fill |

**Concept (shape unchanged).** The mark is a map pin that holds a grid of four assets. Three squares are the assets already registered (Forest); the fourth, in Sage, is the asset being placed now. The tile behind it is the app icon (Forest light `#5E7252` to Forest `#404E3B`, Paper pin). At 16–32 px the four squares merge into one bold square, so the pin still reads at 16 px.

**Colourways.**
- Light: Forest tile, Paper pin, Forest squares, Sage placed square.
- Dark: Paper tile, Ink pin, Paper squares, Sage placed square (4.2:1 on Ink). Name in Paper, English name in Pale jade (5.05:1 on Forest).
- One colour: Forest, or Paper on dark.

**Rules.**
- The logo is never mirrored. In the bilingual lockup the mark sits on the right, where Arabic reading begins.
- In the app, the mark sits at the start of the reading direction, and the product name is live text in the UI language.
- Clear space is one quarter of the mark's height on every side.
- Minimum sizes: bilingual lockup 160 px or 40 mm; single-language lockup 120 px or 30 mm; mark 40 px; small mark 16 px.
- App header: the mark is 32 px on phone and desktop. On the Forest bar use the dark version.
- Production: the lockup text is live SVG text in IBM Plex Sans Arabic. Before release, outline it to paths from the licensed font files.

## 2. Colour

### The five (BO, D-071)

| Name | Hex | Role | Text or button fill? |
|---|---|---|---|
| Sage | `#7B9669` | Accent: the placed square in the mark, the dashed line on the backdrop, large icons | No (white on it is 3.28:1) |
| Mist | `#E6E6E6` | Page canvas | Background only |
| Forest | `#404E3B` | Text colour of the brand: primary buttons, selected states, links, headings, focus ring, the dark bar | Yes (white on it is 8.86:1) |
| Slate green | `#6C8480` | Input borders, visible dividers, secondary icons, info-message edge | No (white on it is 4.0:1) |
| Pale jade | `#BAC8B1` | Tinted surfaces: secondary buttons, segmented track, table header, selected rows, the sea on the backdrop | Background only (Forest on it is 5.05:1) |

### Derived shades (the only extras)

Each is a mix of the five, made only for text, hover/pressed states, borders or surfaces.

| Name | Hex | Derived as | Used for | Contrast |
|---|---|---|---|---|
| Ink | `#262F23` | Forest + 40% black | Body text; the only text colour on level-1 glass over imagery | 12.7:1 on Paper, 11.1:1 on Mist, 7.9:1 on Pale jade |
| Slate ink | `#465653` | Slate green + 35% black | Secondary text, placeholders, hints (on Paper, Mist, white or a plate only) | 7.1:1 on Paper, 6.2:1 on Mist, **4.4:1 on Pale jade (not used there)** |
| Paper | `#F5F5F5` | Mist + 60% white | Cards, tables, forms; the glass fill | Forest on Paper 8.1:1 |
| White | `#FFFFFF` | Mist + 100% white | Input fields, search plate | Forest on white 8.9:1 |
| Forest hover | `#4F6046` | Forest 75% + Sage 25% | Primary button on hover | White on it 6.8:1 |
| Forest pressed | `#303B2C` | Forest + 25% black | Primary button pressed | White on it 11.7:1 |
| Highlight peak | `#5B6756` | Forest + 14% white | Lightest point of the primary button's top highlight | White on it 5.9:1 |
| Forest light | `#5E7252` | Sage 50% + Forest 50% | Start of the logo tile gradient (graphic only) | Paper pin on it 4.8:1 |
| Line | `#D0D7CC` | Mist 50% + Pale jade 50% | Decorative dividers (carry no meaning) | n/a |
| Success tint | `#DAE1D6` | Pale jade 45% over Paper | Saved and success banners | Ink on it 10.3:1 |
| Info tint | `#DFE3E2` | Slate green 16% over Paper | Info banners | Ink on it 10.7:1 |
| Error tint / ink | `#FBEAE8` / `#8A1C15` | From the Out-of-service red | Error banners, field errors | 8.0:1 |
| Warning tint / ink | `#FDF3D8` / `#5C4200` | From the Needs-maintenance amber | Nearby-asset warning | 8.5:1 |

### Contrast of the five and their uses (WCAG 2.2)

| Pair | Ratio | Result |
|---|---|---|
| White on Forest | 8.86 | AAA: primary button, selected segment |
| Forest on Mist | 7.1 | AAA: headings and links on the canvas |
| Forest on Paper | 8.1 | AAA |
| Forest on Pale jade | 5.05 | AA: secondary button, track, table header |
| Ink on Mist / Pale jade | 11.1 / 7.9 | AAA |
| Slate ink on Mist | 6.2 | AA |
| Slate green on Paper / white | 3.67 / 4.0 | Pass non-text 3:1: input border |
| Forest ring on Mist | 7.1 | Pass 3:1: outer focus ring |
| Sage on Paper | 3.0 | Pass 3:1 for graphics only (logo accent) |
| White on Sage | 3.28 | **Fail: never used for text or buttons** |
| White on Slate green | 4.0 | **Fail: never used** |
| Ink on Sage | 4.23 | **Fail for small text: never used** |
| Sage on Mist | 2.62 | **Fail: Sage carries no meaning on Mist** |

**Why it is easy on the eye.** The canvas is a soft grey, not pure white. Text is a deep green-black, not black, so body text reaches 11–13:1 without the halo of 21:1. All five colours sit in a narrow, low-saturation range (saturation 10–20%), with no neon. Saturated colour is kept for the three statuses.

## 3. Status (D-066: colour + filled shape + label, never colour alone)

| Status | Key | Fill | Shape and sign | Contrast on Paper |
|---|---|---|---|---|
| Good condition | `status.good` | `#15803D` light, `#22C55E` dark (D-078) | Filled circle, check (white in light, Ink `#151B14` in dark), white outline | 4.6:1 on Paper; check 5.0:1 on the fill (light) |
| Needs maintenance | `status.needs_maintenance` | `#F0B323` | Filled triangle, dark "!", outline `#5C4200` | Outline 8.6:1 (fill alone 1.7:1) |
| Out of service | `status.out_of_service` | `#B3261E` | Filled square, white ✕, white outline | 6.0:1 |

**Good is green (D-078, Q-059 answered by the BO).** Good has hue 142° but saturation about 0.72, while the brand greens are muted (saturation 0.10–0.18: Sage 0.18, Forest 0.14, Slate green 0.10, Pale jade 0.17). So it reads as a status, not as brand, and the circle with a check plus the label back it up. Because green and red can be confused in red-green colour blindness, the shapes (circle, triangle, square) and labels always carry the status. In dark the fill is `#22C55E` and the check is Ink (token `--on-good` `#151B14`, 7.6:1 on the fill; white would be only 2.3:1). The brand board shows the comparison table.

Rules: brand colours are never used for status, and status colours are never used for the brand. Map markers keep their white or dark outline on imagery.

## 4. Glass (D-067, D-071, D-074 Liquid Glass)

**Revision 4 (D-074).** The BO replaced the glass skill with `liquid-glass-design` (iOS). Its principles are translated to CSS in section 4a; the opacity levels, plates, Forest-for-text rule and fallbacks below are unchanged.

Glass is for chrome only:
- top bar and bottom tab bar;
- side panels;
- sheets and dialogs;
- panels floating over the map;
- dashboard cards over the brand backdrop.

Tables, form fields and long text sit on solid Paper or white.

**Rules for glass:**
- Recipes 1–2 only (blur + saturate + translucent fill + edge highlight). No SVG refraction.
- Blur 18 px (limit 20 px).
- At most two glass surfaces ever overlap at one point, and never one inside another. Buttons and segmented controls inside glass are tinted (with an edge highlight) and have no blur of their own.
- No parent of a glass element may have `transform`, `filter` or `opacity` below 1 (Safari would stop blurring).
- No moving backdrop on working screens.

**Revision 2 is more transparent than revision 1:**

| Level | Token | Revision 1 | Revision 2 | Used for |
|---|---|---|---|---|
| 1 Light glass | `--g-l1` | white 0.78 | `rgba(245,245,245,.62)` | Header, tab bar, legend, side panel, dashboard cards |
| 2 Near-solid glass | `--g-l2` | white 0.90 | `rgba(245,245,245,.76)` | Sheets, dialogs, map popup, layer panel, login card: anything with controls |
| Tinted glass | `--g-tint` | Deep tide 0.84 | `rgba(64,78,59,.80)` | Desktop top bar, white text |
| Chip | `--g-chip` | white 0.94 | `rgba(245,245,245,.80)`; blur since revision 4 (it only averages the backdrop, so the worst case is unchanged) | Glass containers: the control stack, the legend container |
| Blur | `--g-blur` | 20 px, 160% | `blur(18px) saturate(170%)` | All glass levels |
| Rim | `--g-edge` / `--g-edge-t` | .70 / .22 | `rgba(255,255,255,.30)` / `.22` (revision 4: lighter, because the top highlight now carries the edge) | 1 px border |
| Edge highlight | `--g-hi` | removed in rev. 3 | **Back in revision 4**: `inset 0 1px 0 rgba(255,255,255,.5)` | Top edge of every glass shape |
| Specular wash | `--g-spec` | removed in rev. 3 | **Back in revision 4**: `linear-gradient(180deg, rgba(255,255,255,.30) 0, rgba(255,255,255,0) 48px)` as the first background layer | Level 1, level 2, chip glass (not the tinted bar, not prominent buttons) |
| Shadow | `--shadow` | | `0 4px 16px rgba(38,47,35,.16)`: the **only** shadow level; floating chrome only (panels, popups, chips, the control stack). Bars attached to the screen edge and buttons have none | Floating panels |
| Fallback | `--g-solid` / `--g-solid-t` | | `#F5F5F5` / `#404E3B` | `prefers-reduced-transparency` and no `backdrop-filter` |

Recipe:

```css
.gl{ background:var(--g-l1); -webkit-backdrop-filter:var(--g-blur); backdrop-filter:var(--g-blur);
     border:1px solid var(--g-edge); box-shadow:var(--shadow); }
.gl2{ /* same, with var(--g-l2) */ }
@supports not ((-webkit-backdrop-filter:blur(1px)) or (backdrop-filter:blur(1px))){ .gl,.gl2{ background:var(--g-solid); } }
@media (prefers-reduced-transparency:reduce){ .gl,.gl2{ background:var(--g-solid); backdrop-filter:none; -webkit-backdrop-filter:none; } }
/* phone: while a sheet is open, the bars under the scrim turn solid (no glass on glass) */
.app:has(>.scrim:not([hidden])) :is(.hdr,.bnav,.gl){ backdrop-filter:none; background:var(--g-solid); }
```

### 4a. Liquid Glass principles in CSS (D-074)

| # | Skill principle | Rule in this system |
|---|---|---|
| 1 | `GlassEffectContainer`, `glassEffectUnion`: sibling glass merges into one shape | Adjacent glass controls share **one** surface with inner dividers: the map control stack (zoom, my location, layers), the status chips floating over the map (one level-1 rail), the Legend chip with scale and attribution, the language switch (one track, one thumb), the phone tab bar. Never a row of separate floating pills. |
| 2 | Reserve glass for toolbars, tab bars, floating controls and cards; avoid nesting | Glass only on bars, floating controls and floating cards (sheet, popover, layers panel, login card). Never on lists, tables, forms or the results panel. No nesting; inner controls are tints, not blur. |
| 3 | `.glass` and `.glassProminent` | **Prominent** (primary): Forest tint 0.80, white text, 1 px top highlight, soft bottom shade, no specular wash. **Plain** (secondary): Pale jade 0.72, Forest text. Inside a glass surface neither has a blur of its own; floating alone on the map a prominent control may take the blur. |
| 4 | `.interactive()` | Controls respond, surfaces do not. Hover brightens (white .6 on icon buttons, lighter jade on plain) or, for prominent, deepens the tint to .90 so white text keeps its contrast. Pressed: inset shadow plus a darker fill. Focus: the double ring, unchanged. |
| 5 | `glassEffectID` morphing, `withAnimation` | The sheet is one shape: its height morphs between peek, asset card and results list. The layers panel rises as a sheet on a phone and grows out of the layers button on desktop (width, height, radius, opacity). The search pill widens on focus while the chip rail fades. The language thumb slides. Duration `--dur: .3s`, easing `--ease: cubic-bezier(.2,.8,.2,1)`; content cross-fades in 0.25 s. Only size, radius, opacity and the thumb position change. Transitions are enabled after first paint (`.ready`) and stop under `prefers-reduced-motion`. Wireframes have a "Play transitions" switch (body class `still`). |
| 6 | Look: reflection and depth | 1 px inner top highlight and a 48 px specular wash; blur 18 px; one shadow. |
| 7 | Ensure accessibility contrast | Levels, plates and rules in this section; fallbacks below. |

Prominent contrast: white on Forest 0.80 over the worst backdrop (white) = **5.11:1**; hover 0.90 = 6.65:1; pressed 0.96 = 12.2:1. A 6% white wash on top would drop it to about 4.4:1, so prominent controls and the tinted bar get a bottom shade (darker, safe) and a top hairline instead of a wash. Nothing needed to fall back to solid Forest for contrast; solid Forest is only the opaque fallback.

Fallback is a variable swap, not a second set of rules: under `@supports not (backdrop-filter)` and `@media (prefers-reduced-transparency: reduce)`, `:root` sets `--g-l1/--g-l2/--g-chip` to `#F5F5F5`, `--g-tint/--g-ptint` to `#404E3B`, `--g-sec` to `#BAC8B1`, and `--g-spec`, `--p-shade`, `--g-hi`, `--hi-pri`, `--hi-sec` to none/transparent (and `--g-blur` to `none`).

Layer count: the phone map shows header, control stack, chip rail, legend container, sheet and tab bar, but they sit side by side; at no point does one blurred surface sit behind another. The layers panel replaces the sheet (the sheet fades out) rather than stacking on it. On desktop, header (tinted), control stack, legend and popover or layers panel (one at a time) are separate regions.

```css
/* tokens */
--g-hi: inset 0 1px 0 rgba(255,255,255,.5);
--g-spec: linear-gradient(180deg, rgba(255,255,255,.3) 0, rgba(255,255,255,0) 48px);
--g-ptint: rgba(64,78,59,.8); --g-ptint-h: rgba(64,78,59,.9); --g-ptint-a: rgba(38,47,35,.96);
--p-shade: linear-gradient(180deg, rgba(38,47,35,0) 0, rgba(38,47,35,.14) 100%);
--g-sec: rgba(186,200,177,.72); --g-sec-h: rgba(208,218,201,.92);
--hi-pri: inset 0 1px 0 rgba(255,255,255,.35); --hi-sec: inset 0 1px 0 rgba(255,255,255,.5); --hi-press: inset 0 2px 4px rgba(38,47,35,.26);
--dur: .3s;

/* surface */
.gl2{ background: var(--g-spec), var(--g-l2); backdrop-filter: var(--g-blur);
      border:1px solid var(--g-edge); box-shadow: var(--shadow), var(--g-hi); }
/* container: one shape, buttons inside, dividers between */
.gc{ display:inline-flex; padding:4px; border-radius:26px; background: var(--g-spec), var(--g-chip); backdrop-filter: var(--g-blur); }
.gc hr{ width:24px; height:1px; margin:4px 0; background:var(--slate); border:0; }
/* prominent and plain buttons: --bg, --bg-h, --bg-a, --hi are custom properties read by .btn */
.btn.pri{ color:#fff; --bg:var(--g-ptint); --bg-h:var(--g-ptint-h); --bg-a:var(--g-ptint-a); --hi:var(--hi-pri); background-image:var(--p-shade); }
.btn.sec{ --bg:var(--g-sec); --bg-h:var(--g-sec-h); --bg-a:#BAC8B1; --hi:var(--hi-sec); }
.btn:active{ background-color:var(--bg-a); --hi:var(--hi-press); }
/* morph: a sized shape; JS only sets --sh (the content height) */
.sheet{ height:var(--sh); overflow:hidden; }
.ready .sheet{ transition: height var(--dur) var(--ease), opacity .25s, visibility 0s; }
@media (prefers-reduced-motion:reduce){ *,*::before,*::after{ transition:none!important; animation:none!important } }
```

Production note for the Developer: the wireframe measures the content with a `ResizeObserver` and writes `--sh` and `--lh`; any equivalent (for example `interpolate-size: allow-keywords`) is fine, as long as the shape's height animates and the content is not scaled.

### Text on glass, worst case

Each fill is composited over the darkest backdrop the screen can show, then the text is measured. Map screens can show near-black imagery, so pure black is the worst case. The login backdrop is light; its worst case is solid Slate green, darker than anything drawn on it.

| Surface | Backdrop | Composited | Ink | Forest | Slate ink |
|---|---|---|---|---|---|
| Level 1 (.62) | black | `#989898` | **4.8** | 3.1 (fail) | 2.7 (fail) |
| Level 2 (.76) | black | `#BABABA` | 7.1 | **4.6** | 4.0 (fail) |
| Chip (.80) | black | `#C4C4C4` | 8.0 | 5.0 | 4.4 (fail) |
| Level 2 (.76), login card | solid Slate green | `#D4DAD9` | 9.8 | 6.2 | 5.4 |

White on the tinted bar (Forest .80) over a white backdrop (`#667162`): 5.1:1; the active item sits on a darker plate (Ink at .34), so it passes too.

**What this means (the plate rule):**
- Over map imagery, text on **level 1 is Ink only**. Text on level 2 and on chips is **Ink or Forest**. Slate ink, and anything paler, never sits directly on glass over imagery.
- Where paler text is needed, it sits on a **plate**: a near-solid pill or rectangle with no blur (white .94 or Paper .92). Plates in Step A: the map search field (Ink 12.2:1, placeholder Slate ink 6.8:1), the district labels (Forest 6.8:1) and the "no photo" thumbnail (solid Paper).
- Icons need 3:1. Forest icons on level 1 reach 3.07:1, so they pass; on level 2 and on chips they reach 4.6–5.0.
- Controls: secondary button (Pale jade .72) over level 2 over black: Forest 4.9:1. Segmented track (Pale jade .85) over level 1 over black: Forest 4.7:1. Round glass icon button (Paper .78) over black: Forest icon 4.8:1.
- On screens with a known light backdrop (login, dashboard), level 2 allows Slate ink as well (5.4:1 on login).

**Brand backdrop (calmer in revision 3).** Static coast: Mist land, Pale jade sea and three Slate green contour lines (`#coast` symbol in `01-login.html`). Removed: the Paper patch, the dashed Sage lines, the faint pins and the extra contours. Use it on login and, in Step B, behind the dashboard cards. It is never animated and never mirrored.

## 4b. Light and dark mode (D-075, Must)

**Rule.** Every colour a component uses is a semantic token; each token has a light value and a dark value. Components never use a hex or a palette name. The set is chosen by `data-theme="light|dark"` on `<html>`. Default = device setting (`prefers-color-scheme`); a three-way control (System / Light / Dark) overrides it; the choice is saved on the device in `localStorage` (`ga-theme`), no server change. A three-line script in the page `<head>` sets the attribute before first paint (no flash). While System is selected the page keeps listening to the device setting.

**Switch.** One segmented control, three options, Phosphor icons `desktop` (System), `sun` (Light), `moon` (Dark), each with an accessible name (`theme.system`, `theme.light`, `theme.dark`) and a sliding thumb. It lives in the account menu (shown in `06-map.html` as the small account popover; the full account menu is screen 02, Step B) and on the login card next to the language switch. `circle-half` is also in the sprite and is not used.

**Dark palette, derived from the Jade colours.** Night surfaces are Forest-based, not black; text is soft Mist, not white; the primary action is Pale jade with Ink text.

| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg` | `#E6E6E6` Mist | `#151B14` Night | Page and device background |
| `--surface` | `#F5F5F5` Paper | `#1E261C` | Panels, lists, cards, tables (solid) |
| `--surface-2` | `#E6E6E6` | `#27311F` | Chips, avatars, field fill in dark (`--field`) |
| `--surface-3` | `#F7F7F7` | `#2F3A2C` | Skeleton highlight |
| `--text` | `#262F23` Ink | `#E6E6E6` Mist | Body text; the only text on level-1 glass over imagery |
| `--text-2` | `#465653` Slate ink | `#B8C4B4` | Secondary text on solid surfaces and level-2 glass |
| `--text-accent` | `#404E3B` Forest | `#BAC8B1` Pale jade | Icons, links, text on level 2 and chip glass, titles |
| `--line` / `--line-strong` | `#D0D7CC` / `#6C8480` | `#34413A` / `#6C8480` | Dividers (decorative) / input borders (3:1) |
| `--primary` (prominent glass) | Forest 0.80 | Pale jade 0.90 | Primary fill; hover 0.90 / 0.96; pressed Ink 0.96 / `#A3B398` |
| `--on-primary` | `#FFFFFF` | `#262F23` Ink | Text on the primary |
| `--primary-solid` | `#404E3B` | `#BAC8B1` | Selected chip on solid panels, badge, switch accent, opaque fallback |
| `--secondary`, `--on-secondary` | Pale jade 0.72, Forest | Pale jade 0.16, Mist | Plain glass buttons |
| `--inv`, `--on-inv` | Paper, Forest | Pale jade, Ink | Primary on the dark top bar |
| `--track`, `--thumb`, `--on-thumb` | Pale jade 0.85, Forest, white | Night 0.45, Pale jade, Ink | Segmented controls |
| `--glass-1` / `--glass-2` / `--chip` | Paper 0.62 / 0.76 / 0.80 | Night 0.72 / 0.80 / 0.84 | Glass levels |
| `--bar`, `--on-bar` | Forest 0.80, white | `#1E261C` 0.86, Mist | Desktop top bar |
| `--g-hi`, `--g-spec`, `--g-edge` | white .5 / .3 / .3 | white .12 / .08 / .14 | Top highlight, specular wash, rim (fainter in dark) |
| `--shadow` | Ink .16 | black .45 | The one shadow level |
| `--plate`, `--plate-2` | white .94, Paper .92 | `#1E261C` .94 / .92 | Search pill, district labels, scale plate |
| `--ring-in` / `--ring-out` | Paper / Forest | Night / Pale jade | Focus double ring |
| `--good` `--maint` `--out` | `#15803D` `#F0B323` `#B3261E` | `#22C55E` `#F0B323` `#E5564B` | Status shapes (white outline on all three) |
| `--on-good` | `#FFFFFF` | `#151B14` (Ink) | Check mark inside the Good circle (D-078) |
| `--e-bg/--e-ink`, `--w-bg/--w-ink`, `--i-bg` | tints as in section 2 | `#3A1F1C/#F5B5AE`, `#3A2F12/#F2D58A`, `#26322F` | Banners |

**What does not change:** the base map (Esri hybrid, or the imagery stand-in) and the map objects (white marker badges, cluster discs), the brand colours as brand, and the status shapes. Glass in dark is the same recipe with a Night tint: same blur 18 px, same levels logic, fainter highlight, and the same opaque fallback (the fallback maps to `--surface` and `--bar-solid` of the active theme). The logo uses the dark-surface mark (`mark-d`, `logo-dark.svg`) in dark and on the Forest bar, switched by tokens `--logo-l` / `--logo-d`.

**Dark contrast (WCAG 2.2, text at least 4.5:1, UI parts at least 3:1, worst-case backdrop for each glass: white imagery).**

| Pair | Ratio | Result |
|---|---|---|
| Text Mist on `--bg` / `--surface` / `--surface-2` / `--surface-3` | 14.0 / 12.5 / 10.9 / 9.5 | AAA |
| Text 2 `#B8C4B4` on `--surface` / `--surface-2` / `--surface-3` | 8.6 / 7.5 / 6.6 | AAA to AA |
| Text accent jade on `--surface` / `--surface-2` | 8.9 / 7.8 | AAA |
| Mist on glass 1 (Night 0.72) over white imagery | 5.6 | AA (text only on level 1) |
| Text 2 on glass 1 over white imagery | 3.8 | **Fails, never used there** (same rule as light) |
| Mist / Text 2 / jade on glass 2 (0.80) over white imagery | 7.4 / 5.1 / 5.3 | AA |
| Mist / jade on chip glass (0.84) over white imagery | 8.6 / 6.1 | AA |
| Mist on the bar (0.86) over white; on the active item | 8.1; 5.3 | AA |
| Ink on the Pale jade primary: default / hover / pressed | 7.9 / 9.4 / 6.3 | AA |
| Ink on the prominent tint (jade 0.90) over black, worst point with the bottom shade | 5.1 | AA |
| Mist on plain secondary (jade 0.16 over glass 2 over white / hover 0.22) | 5.5 / 4.8 | AA |
| Mist on secondary pressed `#3B4A37` | 7.6 | AAA |
| Jade text on the segmented track (Night 0.45) | 6.2 | AA |
| Ink on the Pale jade thumb | 7.9 | AAA |
| Mist on plates (Night .94 over white) / placeholder | 11 / 7.5 | AAA |
| Status shapes, fill against `--surface-2`: good / needs maintenance / out | 5.9 / 7.2 / 3.7 | UI 3:1, pass |
| Status glyph: Ink `#151B14` on `#22C55E` / white on `#E5564B` / `#3D2C00` on amber | 7.6 / 3.6 / 7.2 | UI 3:1, pass (white on `#22C55E` would be 2.3, so Ink) |
| Banner text: error / warning / info | 8.7 / 9.2 / 10.7 | AAA |
| Input border `#6C8480` on `--field` | 3.4 | UI 3:1, pass |
| Focus ring jade on Night | 10.0 | pass |

**Pairs that had to change from the first draft.** (1) Level 1 dark was Night 0.62, which gives Mist only 3.9:1 over white imagery; it is **0.72** (5.6). Level 2 is 0.80 and the chip 0.84 for the same reason. (2) Pale jade text on the jade-tinted secondary fails (3.9), so plain glass text is Mist in dark. (3) A jade track under unselected segment text gave 4.2; the dark track is Night 0.45 instead. (4) Pressed on a tint of 0.30 gave 4.2; pressed is a solid `#3B4A37`. (5) The three status colours darken too much against Night with the light-theme values (red 2.4 against `--surface`), so red is lighter in dark, and Good moves from `#15803D` to `#22C55E` with an Ink check (D-078); the white outline stays.

The brand board shows these pairs and recomputes them in the browser (rounded down).

## 5. Typography

- **Family:** IBM Plex Sans Arabic (SIL OFL) for both Arabic and Latin, self-hosted as WOFF2 (D-017, D-071). Its Arabic and Latin are designed together.
- **Files:** `IBMPlexSansArabic-Regular.woff2` (400), `-SemiBold.woff2` (600), `-Bold.woff2` (700). In the built app they are served from `/fonts/`; in the wireframes `@font-face` points to `brand/fonts/` (see the README there). **The files are not in the repository yet (Q-060).** Until they are added, the wireframes use the fallback stack.
- **Fallbacks:** Noto Sans Arabic, Segoe UI, Tahoma, sans-serif. No external fonts or CDNs.
- **Weights:** 400 text, 600 labels, buttons and headings, 700 the brand name and large numbers.
- **Colour:** headings and brand name Forest; body Ink; secondary Slate ink.
- **Arabic:** set one step larger than Latin with more line height. It is never letter-spaced.

| Role | Latin size / line height | Arabic size / line height |
|---|---|---|
| Display (brand, login) | 32 / 40 | 34 / 52 |
| Title (page) | 24 / 32 | 25 / 40 |
| Heading (section, dialog) | 20 / 28 | 21 / 34 |
| Body | 16 / 24 | 17 / 29 |
| Small (labels, meta) | 14 / 20 | 15 / 24 |
| Caption (dates, hints) | 13 / 18 | 14 / 22 |

Nothing is set smaller than Caption. Tables use tabular figures. Line length is 80 characters at most.

## 6. Spacing, shape and touch

- **Spacing:** an **8 px grid**: 8, 16, 24, 32, 48, 64 (4 px only inside small controls). Phone page margin is 16 px; desktop is 32 px. Prefer more white space to more borders.
- **Corners:**

  | Element | Radius |
  |---|---|
  | Buttons, search pill, segmented control, chips, badges | full (pill) |
  | Inputs | 12 px |
  | Banners | 16 px |
  | Popups, popovers, cards, login card | 24 px |
  | Bottom sheet | 24 px on the top corners |
  | App icon tile | 15 / 64 |

- **Type per screen:** at most **three sizes**. Map: 1.1em title, 1em body, 0.85em small. Login: 1.25em name, 1em, 0.85em.
- **Borders and shadows:** a 1 px rim only on glass (so its edge reads), a 1 px Slate green border on inputs, dividers only where they carry meaning. One shadow level (section 4).
- **Touch targets:** at least 44 × 44 px. Primary buttons and inputs are 48 px high. A control that looks smaller (the 32 px language switch, 40 px chips, 28 px map markers) has an invisible extension so its tap area is 44 px.
- **Focus:** a **double ring**: 2 px Paper inside, 3 px Forest outside (offset 0, drawn with `box-shadow`, plus a transparent `outline` so it shows in Windows high-contrast mode). On a dark bar the rings swap: Forest pressed inside, white outside (`.on-dark`). Inputs get the same ring plus a Forest border.

## 7. Components and states

### Buttons (D-072, minimalist)

Four types. The same kit is in every screen and on the brand board, with every state shown there. **One primary action per screen.** No drop shadows, arrow bubbles, lift or scale. Revision 4 (D-074): primary = prominent glass, secondary = plain glass (section 4a).

| Type | Look | Text / icon | Use |
|---|---|---|---|
| Primary | Prominent glass pill, 48 px: Forest tint .80, 1 px top highlight, soft bottom shade; solid Forest in the fallback | White on the tint over white 5.11:1 (worst case) | The one main action per screen. On the dark Forest bar the inverse form: Paper fill, Forest text (8.1:1) |
| Secondary | Plain glass: Pale jade tint (.72), no border, top highlight | Forest on Pale jade 4.9 to 5.05:1 | Other actions: Clear filters, Try again, View details on desktop |
| Tertiary | Text only | Forest | Cancel, low-emphasis; only on solid surfaces or level-2 glass |
| Icon | Round 44 px, flat, transparent | Forest icon | Everywhere: bars, cards, inside the search pill and the map control stack (so there is no glass on glass) |

The **language switch** is a segmented control (a glass container, not a fifth button type): one Pale jade track (.85), one Forest thumb with white text that slides between the two options, small (32 px tall, 0.85em) with a 44 px tap area.

| State | Primary | Secondary | Tertiary / icon |
|---|---|---|---|
| Default | Forest tint .80 | Pale jade .72 | Transparent |
| Hover (pointer devices only) | Deeper tint .90 (white text keeps 6.6:1) | Lighter jade .92 | White .6 inside glass, Forest tint .08 on solid |
| Pressed | Ink tint .96 plus inset shadow | Solid Pale jade plus inset shadow | Forest tint .16 plus inset shadow |
| Focus-visible | Clean double ring (Paper 2 px, Forest 3 px) | same | same |
| Disabled | Forest tint .10, text Forest .58, `not-allowed`; the reason is shown next to it | same | same |
| Loading | `aria-busy`, 16 px spinner before the label, progressive label ("Saving…"), taps ignored | same | same |

Motion: fill transitions of 0.15 s; the only continuous motion is the spinner. Under `prefers-reduced-motion` everything stops (the spinner becomes a static ring). Disabled buttons are exempt from contrast rules. White on Ink is 13.9:1. Forest hover `#4F6046` is no longer used by buttons; it stays a token.

### Primary action placement (D-076)

The primary action sits on the **start** side of its container (right in Arabic, left in English), and secondary information such as a count goes to the end side. Built with logical CSS only: the primary is the first child, the count has `margin-inline-start:auto`; never `left` or `right`.

| Container | Rule |
|---|---|
| Phone map sheet, peek | Add asset first (start), result count at the end. Loading, empty and error rows: the action first, the message after. |
| Asset card (phone sheet, desktop popover) | View details is full width, so it spans from the start; the close button is at the end. |
| Login card | Full width, so it starts on the start side. |
| Dialogs and form footers (Step B) | Buttons in this order from the start side: primary, then secondary, then tertiary (Save, Cancel). The DOM order is the same, so Tab reaches the primary first. Confirm dialogs: Confirm first, Cancel after; a destructive confirm is still a Forest button with the consequence in the text, not a red one. |
| Desktop top bar | Exception: Add asset stays at the **end**, after the navigation (the standard header pattern), because the bar reads as a row of destinations followed by one action. |

### Map tools (D-077)

The control stack is one glass container: zoom in, zoom out, divider, my location, layers. Buttons are 38 px visible with 18 px icons and a 44 px tap area (a 3 px extension on each side). The **layers panel** holds only the boundary switches (Districts, Municipalities) and the "unavailable" warning. The **legend** is a separate tiny glass icon button (`list-bullets`, 32 px visible, 44 px tap area, accessible name "Legend / دليل الرموز") that morphs into a small legend card: the three status shapes with labels, a marker row and a cluster row. Tapping the button again, its close, or Esc collapses it; while open the button's glass merges into the card. The scale bar and the Esri attribution are their own small plate. Sizes and timings use the morph rules of section 4a.

**Chips** (map status filter, list quick filters): 40 px pill (44 px tap area), Ink on Mist; selected = white on Forest. **Revision 5 (D-077): the status filter chips carry the name only** (All, Good condition, Needs maintenance, Out of service), no shape, on the phone rail and in the desktop panel; the shapes stay on markers, result rows and the legend card (NFR-014: status is never colour alone, and the chip's label already says it). Over the map (revision 4) the chips live together in **one level-1 glass rail**: unselected chips are transparent with Ink text, the selected chip is prominent glass (Forest tint, white text). On the solid desktop panel they stay solid (Mist and Forest).

### 7a. Icons (D-072 follow-up)

One family: **Phosphor Icons, Regular weight** (MIT, `brand/icons/LICENSE`). The official **filled** SVGs from `brand/icons/sprite.svg` are pasted as `<symbol id="ph-NAME" viewBox="0 0 256 256">` into a hidden sprite at the top of each HTML file and used with `<use href="#ph-NAME">`; colour is `currentColor`, no stroke. Sizes: 24 px default, 20 px in chips and rows, 16 px inside markers, 32 px in tiles. Decorative icons beside text are `aria-hidden`; an icon-only control has an accessible name. No emoji. Mirror an icon only when it points somewhere (arrows, chevrons); never mirror the map pin, stack, funnel or crosshair.

| Use | Phosphor name |
|---|---|
| Map tab, map title | `map-trifold` |
| Assets tab, location | `map-pin` |
| More tab, list | `list` |
| Account | `user` |
| Search | `magnifying-glass` |
| Filter | `funnel` |
| Zoom in, Add asset | `plus` |
| Zoom out | `minus` |
| My location | `crosshair` |
| Layers | `stack` |
| Legend (D-077) | `list-bullets` |
| Theme: System / Light / Dark (D-075) | `desktop` / `sun` / `moon` |
| Close | `x` |
| Warning banner | `warning` |
| Error and nearby banners | `warning-circle` |
| Locked, session ended | `lock-key` |
| Show / hide password | `eye`, `eye-slash` |
| Category: street light, sign, bench, bin | `lightbulb`, `signpost`, `armchair`, `trash` |

Step B adds the others it needs from the 52 in `brand/icons/` (for example `upload-simple`, `chart-bar`, `users`, `gear`, `clock-counter-clockwise`).

### Everything else

| Component | Default | Loading | Empty | Error | Disabled | Success |
|---|---|---|---|---|---|---|
| List / table | Paper rows | Skeleton rows in the same shape | Message key and one action | Error banner and Try again; filters kept | — | — |
| Map | Clusters, then markers | "Loading assets…" pill (Forest); base map stays usable | Level-2 card with `msg.no_assets` and Clear filters | Level-2 card with the message and Try again | Boundary switches disabled, with `msg.boundaries_unavailable` | — |
| Form field | White, Slate green border, 14 px corners | — | — | 2 px Out-of-service border, message under the field, `aria-invalid` | Mist fill | — |
| Banner | Info (tint + icon), warning, error or success tint with an icon and text | — | — | — | — | — |
| Sheet / dialog | Level-2 glass, scrim `rgba(38,47,35,.5)` | — | — | — | — | — |

Further rules:
- Actions a role can't use are hidden, not greyed out.
- Every message uses a glossary key.
- Search and filter fields are form fields: solid plates, never glass.

## 8. Map symbology and interaction

- **Base map:** Esri hybrid (D-033). The map is never mirrored.
- **Asset marker:** a white 28 px round badge with the category icon in Forest (street light `lightbulb`, sign `signpost`, bench `armchair`, bin `trash`) and a 16 px status badge on the corner (green circle + check, amber triangle + "!", red square + X). Selected: 36 px with a 3 px Forest ring and a 2 px white outer ring. Tap area 44 px.
- **Cluster:** a white disc with the count (Ink, 0.85em, bold) and an outer 6 px donut split by the status mix in green, amber and red with white gaps (a slice is never thinner than 8%; one status = a solid ring). Sizes by count: under 100 = 44 px, under 1,000 = 52 px, 1,000 or more = 60 px. Accessible name lists the number per status label. A cluster is never tinted by the brand colours.
- **Controls:** one glass chip stack (Paper .80, 1 px rim, one shadow) on the **start** side at both widths (right in Arabic; D-066), 44 px buttons: zoom in, zoom out, divider, my location, layers. Buttons inside are flat. The layers button opens the layers panel with the boundary switches and the legend (phone: bottom sheet; desktop: popover). A small Legend chip (the three shapes + label) on the start side opens the same panel. A small plate at the bottom start shows the scale bar and "Esri, Maxar" attribution. The status chips are on top (phone) or in the results panel (desktop).
- **Phone layout:** slim glass header; search pill with the filter button inside; one row of scrollable status chips; bottom sheet with a grab handle. Peek = result count and Add asset (Data Entry and Admin). The handle (tap or drag) expands the sheet to a half-height results list, the same rows as the desktop panel; the Assets tab keeps the full list. A selected marker turns the sheet into the asset card (photo, number, name, category, status, View details). The sheet is level 2; dragging has button alternatives (the handle and the close button).
- **Desktop layout:** a solid start-side panel (360 px) with search, status chips, count and a result list synced with the map (hover or focus on a row rings its marker; click selects it and opens the popover); the map fills the rest with a popover on the selected marker.
- **Boundaries:** white outlines with labels on a Paper plate (.92) in Forest. An English district without an English name shows its Arabic name (D-064).
- **Location picking: fixed centre pin**, used everywhere.
  - The pin stays at the centre of the visible map and the user pans the map under it. In the build, ArcGIS `view.padding` keeps the centre clear of the bars.
  - Tapping a point centres it. The coordinates update live, typing coordinates moves the map, and "Use my current location" centres on GPS.
  - Phone: a full-screen picker sheet with "Use this location".
  - Desktop: the live map sits beside the form.

## 9. Proposed text keys (for the BA)

The wireframes mark new keys with "+" (toggle "Show text keys"). The BA adds them to `glossary.md` or renames them; the wireframes follow. Proposed so far:

- **Brand and navigation:** `app.name`, `app.name_other`, `lang.switch` (now the accessible name of the language segmented control: "Language" / "اللغة"; the two options show "العربية" and "English" in their own language), `nav.main`, `nav.map`, `nav.assets`, `nav.more`, `nav.account`, `nav.categories`, `nav.back_assets`, `action.back`, `action.close`, `action.retry`, `action.prev`, `action.next`, `action.saving`.
- **Login:** `login.show_password`, `login.busy`, `login.help`, `msg.session_ended`.
- **List and search:** `search.placeholder`, `filter.all`, `filter.from`, `filter.to`, `filter.remove`, `filter.show`, `filter.show_plain`, `list.count`, `list.range`, `list.pages`, `loading`, `msg.load_failed`.
- **Map:** `map.loading`, `map.zoom_in`, `map.zoom_out`, `map.locate`, `map.controls`, `map.scale`, `sheet.toggle`, `list.results`, `filter.all` (`layer.source` from revision 2 is dropped).
- **Asset:** `photo.count`, `photo.rules`, `asset.deleted_by_on`, `asset.outside_my_districts`, `asset.delete_title`, `asset.delete_body`, `asset.restore_title`, `asset.restore_body`, `asset.edit_title`, `msg.asset_saved`, `msg.asset_restored`, `msg.check_fields`.
- **Form and location:** `cat.choose`, `field.optional`, `loc.none`, `loc.set_on_map`, `loc.finding`, `loc.use_this`, `loc.tip`, `loc.coords_hint`, `nearby.title`, `nearby.m`, `form.discard_title`, `form.discard_body`, `form.discard`, `form.keep_editing`.
- **Categories:** `category.assets`, `category.asset_count`, `category.add`, `category.edit`, `category.list_hint`, `category.distance_hint`, `category.distance_edit_hint`, `category.delete_title`, `category.empty`, `unit.m`, `msg.category_saved`.
- **Dashboard:** `dash.zero`.
- **Import:** `import.choose_csv`, `import.choose_photos`, `import.size_mb`, `import.photos_chosen`, `import.total`, `import.need_csv`, `import.uploading`, `import.rows_done`, `import.keep_open`, `import.saved_nearby_label`, `import.duplicate_label`, `import.unused_label`, `import.rows_to_check`, `import.row`, `import.col_row`, `import.col_result`, `import.col_reason`, `import.go_assets`, `import.another`.
- **Users:** `user.state`, `user.new`, `user.edit`, `user.new_password`, `user.reset_hint`, `user.deactivate_title`, `user.deactivate_body`, `role.admin_desc`, `role.data_entry_desc`, `role.viewer_desc`, `geofence.on_n`, `geofence.toggle`, `geofence.hint`, `geofence.search`, `msg.user_saved`.
- **Deleted assets and history:** `deleted.by`, `deleted.on`, `deleted.by_on`, `hist.created`, `hist.created_import`, `hist.edited`, `hist.deleted`, `hist.restored`, `hist.photo_added`, `hist.photo_removed`, `hist.photo_count`, `hist.nearby_confirmed`.

Category and district names in the wireframes are data, not keys (prefixed `data:`).

## 10. RTL rules (applied in every screen)

- Use logical CSS properties only. The map and the logo are never mirrored.
- Back and next arrows, the end-bubble arrow on primary buttons, and the old → new arrow mirror; other icons don't.
- The segmented control and every button row follow the reading direction; the language options keep their own script and `lang` attribute.
- Asset numbers, coordinates and usernames are shown in LTR isolates. Names and notes use `<bdi>`.
- Arabic-Indic digits are used in Arabic. Dates are Hijri and Gregorian in Riyadh time.
- On the desktop asset list, the registration date cell shows the Gregorian date, with the Hijri date as a tooltip and on tap.

## 11. Step B patterns (all 13 screens; added in Step B3)

These patterns were first drawn in screens 02 to 05 and 07 to 13. Each one is used by more than one screen, so this is the rule to build (TASK-006 and the page tasks). Sizes are on the 8 px grid; every colour is a semantic token from section 4b.

### 11.1 Page title rule (D-080)

- **Content screens** (02 to 05, 07 to 13): a large `h1.ttl` (1.25em, weight 600) sits **in the content**, below the header. The phone header holds only the brand mark (or a Back button on pushed pages), a spacer, the language switch and the account button, so a long Arabic title never clips at 360 px.
- **The full-bleed map (06)** keeps its title in the header, because the map is the page and there is no content block to hold a title.
- **Pushed pages** on a phone (details, form, deleted assets, history, users form): Back button first in the header, no tab bar (`.app.nob`, `--b:0`). On desktop the same pages have the top bar plus a text Back button above the title.
- **Shell:** `.app` is the frame; `.pg` is the scroller; the glass header, top bar and tab bar are `position:absolute` over it so content scrolls under the glass. `--t` = 56 px phone, 64 px desktop; `--b` = 64 px with the tab bar, 0 without. `.main` has `padding-block-start: var(--t) + 16px`.

### 11.2 Action bar on asset details (04)

- Order from the start side (D-076): **Edit** (the one primary), **History** (secondary, Admin only), then **Delete** as an icon button (`trash`, Admin only) last. Data Entry sees Edit only; a Viewer sees no actions; a geofenced user on an asset outside their districts sees the note `asset.outside_my_districts` instead of Edit.
- Phone: a glass action bar pinned to the bottom of the pushed page (no tab bar). Desktop: the same three controls in a row under the title.
- A deleted asset (Admin) swaps the bar for **Restore** (primary) and **History**.

### 11.3 Dialogs and the confirm order

- One component: bottom sheet on a phone (full width, top corners 24 px), centred 480 px card on desktop; level-2 glass with a Forest-tinted scrim `--scrim`; title (1.25em), solid body for any form fields or long text, footer of buttons.
- **Order, start side first (D-076):** the confirm is first (primary), Cancel second. DOM order is the same, so Tab reaches the primary first.
- **Initial focus:** on a destructive or hard-to-undo confirm (delete, deactivate, restore, discard, reset) **Cancel has the focus** (`autofocus`). On a plain form dialog (add or edit category, reset password) focus starts in the first field.
- **A destructive confirm stays a Forest primary** with the consequence in its label ("Delete asset", "Deactivate"); it is never red. The danger is carried by the title, the body text and the icon.
- While a dialog is open the bars under the scrim turn solid (one blurred layer at a time, phone-safe).
- Esc closes; the close button is an icon button at the end of the header where there is no Cancel.
- **Restore dialog (04 and 11, same text):** title `asset.restore_title`, body `asset.restore_body`, buttons Restore (icon `arrow-counter-clockwise`) then Cancel; toast `msg.asset_restored`.

### 11.4 Toasts

A pill (48 px tall) at the bottom, above the tab bar when there is one, on the start side on desktop. `--text` fill with `--bg` text, an icon (`check-circle`) and one short sentence, `role="status"`. It confirms an action that finished (saved, restored, deleted) and names the same verb as the button. It holds no action and never takes focus.

### 11.5 Stepper (09 import)

A real sequence, so it is numbered: three steps (Upload, Check, Report). Current step = filled `--primary-solid` circle with the number; done = `--sel` circle with a check; later = outlined circle. Each step is also named in text, and the current one has `aria-current="step"`. A line joins the steps. Do not use numbered markers anywhere the content is not a sequence.

### 11.6 Before / after cells (12 history)

Every changed field is two cells, **Before** (strike-through, muted) and **After** (bold, `--sel-soft` fill, 1 px `--line-strong` border), each carrying its own label on a phone. Desktop: three columns (field, Before, After) with one column header per entry. The meaning is carried by the labels and the strike-through, never by the tint. Created entries use a two-column field/value list. Values in LTR (coordinates, numbers) are isolates; status values keep their shape and label.

### 11.7 KPI cards and chart tokens (08 dashboard)

- **KPI card:** a solid link card (24 px corners, 16 px padding), label with the status shape where it is a status, a 2em numeral, and "View" with a mirrored caret. 2 x 2 on a phone, four across on desktop. The whole card is the drill-down link to the asset list (`#status=all|good|maint|out`).
- **Status breakdown:** one stacked bar (`.sgm` segments in `--good`, `--maint`, `--out`, each carrying its shape, minimum 8 px) plus a legend row per status (shape, label, share, count).
- **Category bars:** rows sorted by count, every category shown (0 included), whole row is a link (`#category=<id>`). Chart tokens: `--c1` to `--c4`, each bar has a **pattern** and a 1.5 px `--text-accent` outline, and the name and number are printed on the row, so colour is never the only cue.

| Token | Light | Dark | Pattern |
|---|---|---|---|
| `--c1` | Forest `#404E3B` | Pale jade `#BAC8B1` | solid |
| `--c2` | Sage `#7B9669` | Sage `#7B9669` | diagonal hatch (`--c-pat`) |
| `--c3` | Slate green `#6C8480` | Slate green `#6C8480` | dots (`--c-pat`) |
| `--c4` | Pale jade `#BAC8B1` | Mist `#E6E6E6` | horizontal lines (`--c-pat4`) |
| `--c-pat` | white .55 | Night .5 | pattern ink on c2 and c3 |
| `--c-pat4` | Forest .55 | Night .5 | pattern ink on c4 |

The four chart colours are the brand greens, never the status colours, so a category can never be mistaken for a status. If there are more than four categories the fifth and later reuse c1 to c4 with the same patterns and the row label stays the identifier.

### 11.8 Empty, loading and error patterns

| State | Pattern |
|---|---|
| Loading | Skeleton blocks in the same shape as the content (`.sk`, `--surface-2`, 12 px tall bars, 6 px corners); the list container has `aria-busy="true"`. No full-page spinner. Buttons that wait use `aria-busy` and a progressive label. |
| Empty | Centred 40 px icon (`--text-2`), one message from a glossary key, and one action only if the role may take it (a Viewer gets the message alone). Search and filters that match nothing use `msg.no_assets` with Clear filters. |
| Error | `.ban.e` banner (icon `warning-circle` plus text, `role="alert"`) with a secondary **Try again**; the user's search, filters and typed values are kept. |
| Field error | 2 px `--out` border, icon plus message under the field, `aria-invalid`; the first error scrolls into view. |
| Disabled | Button tint .10 with the reason printed next to it. Actions a role can never use are hidden, not disabled. |
| No permission | Page 13: one message (`msg.forbidden`), no hint about the page, one action (Back to home). |

### 11.9 Other shared components

- **Account menu** (every screen, `.acc`): who and role, theme switch (System / Light / Dark, each with icon, label and a check on the selected one, US-052 AC3), language switch, Log out (`sign-out`, secondary). Role-specific name and username are LTR isolates.
- **Switch** (`.swt`, 52 x 32 px, thumb moves, the line under the label says On or Off) for geofencing; **role cards** (`.ro`, radios with a one-line description); **district chips** (44 px, removable) and a solid checkbox list.
- **Result pills** (`.res`, 09): icon plus label (check, map-pin, stack, x-circle, image), tinted by the banner tokens. Deliberately different from the status shapes.
- **Saved bar** (phone forms): glass bar with Save first, then Cancel.
- **Desktop top bar links:** 12 px horizontal padding, 8 px gap, so the English Admin bar fits at 1366 px.
- **Category list:** one list of ids and names for every screen (`lights`, `trees`, `signs`, `bins`; keys `data:cat.*`), so 03, 06, 07 and 08 agree.
- **Hash parameters** on every wireframe: `lang`, `w`, `role`, `state`, `theme`; the list also reads `status` and `category` (drill-down from the dashboard).

### 11.10 Semantic tokens added in Step B

Beyond the table in section 4b, Step B added only these colour tokens: `--c1`, `--c2`, `--c3`, `--c4`, `--c-pat`, `--c-pat4` (section 11.7). Layout variables, not colours: `--t` (top height), `--b` (bottom bar height), `--pt` and `--pb` (visible padding for the fixed centre pin in 05). `--on-good` (D-078) is in section 4b. Nothing else uses a raw hex outside the token blocks, the logo symbols and the wireframe state bar.

### 11.11 Location picker (D-079)

One interaction everywhere a location is set (add, edit, move): a fixed centre pin. The user pans the map under the pin; "Use my location" (`crosshair`) centres on GPS and shows the accuracy; tapping the map centres there; the coordinates (6 decimals) show under the map and can be typed. Phone: full-screen picker with "Use this location". Desktop: the live map beside the form. See section 8.

### 11.12 State containers (test hooks, TASK-004 review fixes)

Every loading, empty and error state has a container with `data-test="state-loading"`, `"state-empty"` or `"state-error"`. The hook sits on the element that carries the message or the busy control (the text of a busy button, the message paragraph of a banner, the empty message). Pages that already had a `data-test` on the container keep it, and the state hook goes on the message inside it.

### 11.13 Text limits, coordinates and the compact language toggle (D-081)

- **No hard `maxlength`** on any text field. Each limited field shows a **live counter** in its label row ("١٤٥ / ١٥٠" in Arabic, "145 / 150" in English), `aria-hidden` because the field's own message carries the meaning. Over the limit the counter and the field turn red (`--e-ink` text, 2 px `--out` border).
- **Too long:** `msg.max_length` with the limit (`{n}`) under the field, and Save is **disabled** with the same message above it as the reason (`.ban.e`, `data-test="state-error"`). The server still enforces the limit.
- **Coordinates:** `msg.latitude_invalid` or `msg.longitude_invalid` under the field, with the 2 px red border and `aria-invalid="true"`.
- **Refused photo:** the slot shows the file name and `msg.photo_type` or `msg.photo_size` (10 MB).
- **Compact language toggle** in the phone headers of the forms and the location picker: one 44 px button, label "EN" in Arabic and "ع" in English, accessible name `lang.switch`. It is not a segmented control. The title beside it keeps its full width (`min-width: max-content` on the form header; the picker title may wrap to two lines).

## 12. Proposed text keys, consolidated (for the BA's glossary)

Every key below is marked proposed (+) in the wireframes ("Show text keys" shows them in red). The BA adds them to `glossary.md` or renames them; the wireframes follow. Existing glossary keys are not repeated. Section 9 lists the first batch by area; this list is the complete set after Step B.

| Area | Keys |
|---|---|
| Shell and account | `app.name`, `nav.main`, `nav.map`, `nav.assets`, `nav.more`, `nav.account`, `nav.categories`, `action.back`, `action.close`, `action.retry`, `action.logout`, `action.go_home`, `lang.switch`, `theme.label`, `theme.system` (تلقائي, until the BO answers Q-061), `theme.light`, `theme.dark`, `forbidden.title`, `nav.back_assets` (+) |
| Lists and search | `search.placeholder`, `filter.all`, `filter.from`, `filter.to`, `filter.remove`, `filter.show`, `filter.show_plain`, `list.count`, `list.range`, `list.pages`, `loading`, `msg.load_failed`, `action.prev`, `action.next` |
| Asset, form and location | `asset.outside_my_districts`, `asset.deleted_by_on`, `asset.delete_title`, `asset.delete_body`, `asset.restore_title`, `asset.restore_body`, `asset.edit_title`, `msg.asset_saved`, `msg.asset_restored`, `msg.check_fields`, `photo.open1`, `photo.open2`, `photo.open3`, `photo.count`, `photo.rules`, `photo.remove`, `cat.choose`, `field.optional`, `loc.accuracy`, `loc.tip`, `loc.none`, `loc.set_on_map`, `loc.use_this`, `loc.finding`, `loc.coords_hint`, `nearby.title`, `nearby.m`, `form.discard_title`, `form.discard_body`, `form.discard`, `form.keep_editing`, `action.restore`, `asset.details` (+), `action.saving` (+), `msg.asset_deleted` (+), `msg.latitude_invalid` (+), `msg.longitude_invalid` (+), `msg.photo_size` (+), `msg.max_length` (+) |
| Map | `map.loading`, `map.zoom_in`, `map.zoom_out`, `map.locate`, `map.controls`, `map.scale`, `sheet.toggle`, `list.results`, `legend.marker`, `legend.cluster` |
| Categories (07) | `category.assets`, `category.asset_count`, `category.add`, `category.edit`, `category.list_hint`, `category.distance_hint`, `category.distance_edit_hint`, `category.delete_title`, `category.delete_body`, `category.empty`, `unit.m`, `msg.category_saved` |
| Dashboard (08) | `dash.zero`, `dash.share`, `dash.view` |
| Import (09) | `import.steps`, `import.step_upload`, `import.step_check`, `import.step_report`, `import.template`, `import.template_hint`, `import.csv_label`, `import.photos_label`, `import.choose_csv`, `import.choose_photos`, `import.size_mb`, `import.photos_chosen`, `import.photos_hint`, `import.total`, `import.total_label`, `import.need_csv`, `import.uploading`, `import.rows_done`, `import.keep_open`, `import.saved_nearby_label`, `import.duplicate_label`, `import.unused_label`, `import.rows_to_check`, `import.row`, `import.col_row`, `import.col_result`, `import.col_reason`, `import.go_assets`, `import.another`, `import.step2_hint` (+), `import.step3_hint` (+) |
| Users (10) | `user.state`, `user.new`, `user.edit`, `user.new_password`, `user.reset_hint`, `user.deactivate_title`, `user.deactivate_body`, `role.admin_desc`, `role.data_entry_desc`, `role.viewer_desc`, `geofence.on_n`, `geofence.toggle`, `geofence.hint`, `geofence.search`, `msg.user_saved`, `msg.geofence_role_invalid` (+) |
| Deleted assets and history (11, 12) | `deleted.by`, `deleted.on`, `deleted.by_on`, `hist.created`, `hist.created_import`, `hist.edited`, `hist.deleted`, `hist.restored`, `hist.before`, `hist.after`, `hist.photo_added`, `hist.photo_removed`, `hist.photo_count`, `hist.nearby_confirmed` |

Category, district and municipality names in the wireframes are data, not keys (prefixed `data:`).

**Review-fix pass (TASK-004, D-080 to D-083).** The keys marked (+) above were missing from this list and are now added. The four D-081 message keys (`msg.latitude_invalid`, `msg.longitude_invalid`, `msg.photo_size`, `msg.max_length`) are already in the glossary; they are listed so that every key a screen draws is in one list. `msg.geofence_role_invalid` (D-083) is the 422 message for geofencing set on an Admin or Viewer account. It has no screen state: the geofence switch is only drawn on Data Entry accounts, so the message can only come from the server. The BA confirms the Arabic and English text when the key is added to the glossary.

## 13. Release 1.1.0 components (TASK-026, revision 6)

Release 1.1.0 (D-091 to D-094) changed three screens: the login (01), the map (06) and the dashboard (08). The built components are below. Each one uses only the token names that exist in `app/web/src/styles/tokens.css` and the page CSS (`login.css`, `map-page.css`, `dashboard.css`). **No new tokens were added.** Nothing here overrides sections 2 to 11; where a 1.1.0 component needs a rule that section 4 or 11 does not cover, it is stated here. The screen notes of 01, 06 and 08 (revision 6) show where each component is used.

Text keys used by these components are already in the app's `ar.json` and `en.json` (the BA adds them to the glossary in the next revision): `map.filters`, `map.filters_status`, `action.clear_filters`, `filter.all`, `popup.group_title`, `popup.back_to_list`, `popup.zoom_to`, `popup.last_edited`, `popup.loading`, `login.tagline`, `login.credit`, `dash.total`, `dash.share`, `dash.added_30d`, `dash.map`, `dash.map_open`, `dash.monthly`, `dash.top_municipalities`, `dash.no_municipalities`, `dash.recent`, `dash.no_recent`, `dash.zero`. Arabic plural forms for counts ("{n} أصل") are the BA's to check against the plural rules.

### 13.1 Map filter panel (06, CR-01 and CR-02)

- **Trigger:** the filter button in the search pill, a 44 px icon button (Phosphor `funnel`, accessible name `map.filters`). It is a toggle: `aria-expanded` follows the panel, `aria-controls` names the panel. It shows a count badge with the number of active filter groups (`activeFilterCount`), only when that number is above 0; the badge uses `--primary-solid` with `--on-primary` text and Arabic-Indic digits in Arabic. The filter button does not navigate.
- **Panel surface:** glass level 2, `background: var(--g-spec), var(--plate-2)`, `-webkit-backdrop-filter` and `backdrop-filter: var(--g-blur)`, border `1px solid var(--g-edge)`, shadow `var(--shadow)` and `var(--g-hi)`. Corners 24 px. Desktop: under the search pill, the pill's width, scrolls inside when tall. Phone: a sheet above the bottom sheet, top corners 24 px, at most 64 dvh. The chips and the fields are solid (the panel is glass, its content is not).
- **Header:** title `map.filters` (1.1em, 700) and a 44 px close button (Phosphor `x`, `action.close`) at the end side.
- **Status group:** a fieldset with a visible legend `map.filters_status` (600). Three chips, each a `button` with `aria-pressed`, 44 px tall, icon (`check-circle`, `warning-circle`, `x-circle` from the status shapes) and label. Unpressed: `--surface-2` fill, `--text`. Pressed: `--p-shade`, `--primary-solid`, `--on-primary`, `--hi-pri` (the prominent rule of section 4a; a pressed chip is a choice, not a status). "All" clears the three.
- **Fields:** category, district, municipality and dates, in the list's order, from the same filter store. Date fields follow section 11 (Gregorian with the Hijri date under each).
- **Footer:** `--g-spec`, `--glass-2`, top border `--line-g`. Live count `{n} assets` (`role="status"`, tabular numerals), and Clear filters (secondary plain glass, `x-circle`, `action.clear_filters`). With no match the count reads 0 and the map shows `msg.no_assets` (section 7).
- **Behaviour:** the panel opens and closes with a 200 ms ease (none under `prefers-reduced-motion`). Esc, the close button and a second press on the filter button close it. Focus moves into the panel on open and returns to the filter button on close. The layers panel, the legend card and the filter panel are never open together; opening one closes the others.
- **Mobile:** the chips wrap in two rows; the panel body scrolls inside the sheet, the footer stays visible.
- **RTL:** the panel is on the start side (desktop) and the close button on the end side. Chip order follows the reading direction. The check icon is not mirrored.

### 13.2 Anchored asset popup (06, CR-03)

- **Root:** `data-test="popup"`. Glass level 2 on `--plate-2` (0.92, nearly solid, so the text stays readable over imagery), `--g-blur`, `--g-edge`, `--g-hi`, shadow `0 12px 32px` in `--text` at 22 %. Width 340 px (never wider than the map minus 24 px), corners 24 px.
- **Pointer:** an 18 px rotated square in `--plate-2` with a `--g-edge` border on the two sides that face outward. `data-side="above"` (default) or `"below"`; the page flips it below the marker when there is no room above. Its horizontal position follows the marker (`--px`).
- **Follows the map:** the page re-places the popup on every pan and zoom. It does not move the map unless the marker is hidden; then it pans once to reveal it.
- **Content (same fields on desktop and phone):** photo thumbnail 56 px, 16 px corners (first photo; tap opens the details; without a photo the dashed `.none` placeholder shows `import.no_photo`); asset number; name as text (`bdi`); category chip; status (shape and label); a definition list (label column 7.2em in `--text-2`, value 600): district, municipality, registration date (Gregorian with the Hijri date under it), coordinates (LTR isolate, section 10), last edited (or the dash when none).
- **Actions:** one row. View details = primary (prominent glass, flex to fill). Edit = secondary (plain glass), **shown only when the server returns `can_edit`** (role and geofence, D-004; hidden, not greyed). Zoom to asset = a 44 px icon button **with a visible label** (`popup.zoom_to`) on phone, and on desktop as well (see review finding 2 in the team board).
- **Close:** a 44 px close button at the end side and Esc. The popup is a non-modal card; focus does not move into it unless the user tabs into it.
- **Loading:** the body shows skeleton rows and `popup.loading` until the details arrive. **Error:** a banner inside the card with Try again (section 11.8).
- **Phone:** the same card is the bottom sheet's asset card (`.mp-sheet .mp-card`, at most 58 dvh, scrolls inside, View details first in the start side, D-076).
- **RTL:** the card's text is in the page direction; the anchor container is LTR for placement only, so the card must set its own direction from the language. Labels are on the end side, values on the start side.

### 13.3 Cluster list popup (06, D-093)

- **When:** a click on a cluster, or on markers drawn on top of each other, opens the same popup with a list instead of a card. Clusters exist only at scales smaller than 1:50,000 (closer in, each asset is its own marker).
- **Title:** `popup.group_title` ("{n} assets at this place"), 600, with a close button.
- **Rows:** `.mp-row`, 56 px or taller, status shape and label, number and name. Each row is a whole-row button; the row's chevron points along the reading direction (right in English, **left in Arabic**; mirrored, per `bilingual-rtl`).
- **Back:** after a row is opened, `popup.back_to_list` ("Back to the list", with the arrow mirrored in Arabic) returns to the list. Focus goes to the list's first row.
- **Surface:** the rows sit on the popup's own `--plate-2` with `--line-g` dividers and scroll inside (max 46 dvh). There is no second glass layer.

### 13.4 Split login (01, CR-04)

- **Desktop, 1024 px and wider:** a two-column grid, 42fr for the form and 58fr for the image. The form is the **start** column (right in Arabic, left in English); the image is the **end** column (left in Arabic, right in English), full height (`min-block-size: 100dvh`). The image is not mirrored; it is a map.
- **Tagline and brand:** at the bottom start of the image, the mark, the app name and the tagline `login.tagline` (about 1.9 to 2.75 rem, 700, balanced lines), on a soft `--bar-solid` gradient (90 % at the bottom, fading up). The credit `login.credit` sits in the bottom end corner.
- **Tablet, 768 to 1023 px:** the image fills the page (absolute, `--bar-solid` at 52 %), and one glass card (radius 28 px, padding 40 px, `--plate-2`, `--g-blur`, `--g-edge`) is centred over it. No tagline; the credit stays bottom end.
- **Phone, under 768 px:** the image is a 176 px band at the top (corners 0 0 32 px), with the credit at the bottom end. The form is below it, with no card, and no tagline.
- **Image:** `login-hero.webp` (2400 px, about 339 KB) and `login-hero-1200.webp` (about 114 KB) through `srcset`. It is a still of the Eastern Province coast from the app's own Esri imagery map (no stock, no labels, slightly softened to fit the budget). It is the same in both themes; the overlay follows the theme. No asset data is on this page.
- **Dark:** the same image under a dark `--bar-solid` overlay (`#1E261C`); the card keeps its dark plate.
- **Contrast:** the tagline and credit sit on the overlay, not on the raw image. QA checks them in both themes (TASK-027).

### 13.5 Dashboard KPI tile (08, CR-05)

- **Surface:** solid card (`.db-card`): `--surface`, 1 px `--line`, 24 px corners, 16 px padding. Total assets is the one prominent tile: `--primary-solid` with `--on-primary` (no glass).
- **Content:** a label with the status shape where the tile is a status; a 2em numeral (tabular); a share bar (track `--surface-2`, fill `--good`, `--maint` or `--out`, never colour alone, the shape and the share percentage are printed); "View" with a mirrored caret.
- **Link:** the whole tile is one link (44 px or taller) to the list with the filter in the hash. Hover uses `--sel-soft` only on hover-capable pointers. Added in the last 30 days links to `#from=`/`#to=` for the last 30 Riyadh days.
- **Grid:** 2 columns on a phone (Total full width), 2 columns on a tablet, 5 across on desktop.

### 13.6 Status donut (08, CR-05)

- **Chart:** an SVG with `role="img"` and an `aria-label` that carries every figure ("Good condition 103, 91 %; ..."). Slices in `--good`, `--maint` and `--out`, each with a thin gap in the surface colour. The largest slice carries its status shape. The centre shows the total (`dash.total` under the numeral, 2em).
- **Legend (the keyboard path):** one row per status, 48 px, in the grid shape, label, share, count (end to start in Arabic). Each row is a link to the list filtered by that status.
- **Slices:** hover (pointer only) shows the value; a click opens the filtered list. Slices are not in the tab order, because the legend covers the same links.
- **Colour rule:** the three status colours are the only colours in the donut, and each status has its shape and label in the legend (section 3). The slices are supplementary.

### 13.7 Bar list (08, CR-05: categories and top 10 municipalities)

- **Rows:** a whole-row link, 48 px or taller, with the label on the start side and the value on the end side, on one line. Names are `bdi` (they are data).
- **Bars:** a thin track in `--surface-2` and one fill, grown from the start side (`inline-size` as a share of the largest row). **Single colour:** the fill is `--c1` (Forest in light, Pale jade in dark) with no pattern. Each row carries its name and its number, so colour is not the only cue. This is an accepted simplification of section 11.7, which set four chart colours for a multi-series use; a single series does not need them.
- **Sorted:** from the highest count down; rows with 0 still show (categories).
- **Top 10 municipalities:** the same component, titled `dash.top_municipalities` with the number 10; each row links to the list filtered by municipality (`#municipality=`). Empty: `dash.no_municipalities`.

### 13.8 Monthly columns (08, CR-05)

- **Chart:** 12 Riyadh months, zero filled, a column per month in `--c1`, the value printed above each column, a baseline in `--line-g`, `role="img"` with an `aria-label` listing the months.
- **Labels:** the Gregorian month short name, with the Hijri month name under it in Arabic (`small`, `--text-2`). The year is shown under the first month of each year.
- **Phone:** the labels must not overlap at 360 and 375 px. Built fix: a phone shows every third month name (the newest always) and hides the Hijri line; every column stays a link (review finding 10).
- **Links:** D-092 rule 4 says every figure links to the filtered list. Each column and month name links to the list for that month (`#from=`/`#to=`) (review finding 9; Lead decision Q-076, built).

### 13.9 Recent assets (08, CR-05)

- **Rows:** 60 px or taller link rows with the status shape, the number (LTR isolate), the name (`bdi`), and the registration date (Gregorian, with the Hijri date in the tooltip, section 10). Each row opens the details.
- **Empty:** `dash.no_recent`. **Loading:** skeleton rows in the same shape.

### 13.10 Accepted deviations from the 1.0.0 designs (for the record)

| Deviation | Decision |
|---|---|
| Login theme switch is full width under the form (TB-035) | Accepted. Section 4 of the wireframe shows the same width. |
| Bars use one colour, no pattern (13.7) | Accepted. Each row is labelled; one series needs no pattern. |
| Donut slices are not in the tab order (13.6) | Accepted. The legend rows cover the same links. |
| Top 10 municipalities are back on the dashboard | Required by D-091 and D-092 (CR-05). It supersedes the exclusion of D-080 for this screen. |
