# GeoAssets — Design system

| Field | Value |
|---|---|
| Phase | 02 Product Design |
| Task | TASK-004 (Step A revision 2: "Jade pebble morning", D-071; glass D-067; identity D-068) |
| Author | Product Designer |
| Status | DRAFT (revision 2 submitted for the Step A checkpoint, HO-004a) |
| Date | 2026-12-10 |
| Visual reference | `brand/brand-board.html` (renders every token on this page and recomputes every contrast ratio in the browser) |

Scope note: revision 2 applies the new tokens to `brand/`, `screens/01-login.html` and `screens/06-map.html`. Screens 02–05 and 07–12 still carry the revision 1 values (Tide, Deep tide, Haze, Pearl, white glass). Those values are void; the screens move to these tokens in Step B, after the BO approves the look.

Contrast figures here were calculated by hand with the WCAG 2.2 formula and are shown to one decimal (a few values near a limit are written as "fail" or "pass" for that reason). The brand board recomputes the same pairs in the browser and rounds down to two decimals, never up; if a figure differs, the board is right.

## 0. Plan and review

**Subject.** A map-based register of municipal assets (street lights, trees, guide signs) in the Eastern Province, used by a public body: field staff on phones in the sun, and office staff on desktops for long sessions. The main job is to put an asset on the map correctly and find it again.

**Direction.** "Jade pebble morning": the BO's five soft greens and greys, used on low-glare surfaces, with Apple-style glass for chrome only (D-067). One memorable element, the coastline-contour backdrop with the grid-pin mark; everything else stays quiet so the map and the data lead. The palette is low in contrast with itself, so the design rule is blunt: **Forest carries all text and buttons; the other four colours are surfaces, icons, borders and large graphics.**

**Review against the defaults.** Checked against the common generated looks: no cream with terracotta, no black with neon, no newspaper hairlines, no ALL-CAPS eyebrows, no identical card grid. Changes made during the review:
1. First draft used Sage for buttons. White on Sage is 3.28:1, so buttons moved to Forest.
2. First draft put Slate green text on glass. Over dark imagery it fails, so text on glass is Ink or Forest only, and anything paler goes on a plate.
3. The old Good colour (green) now sits in the brand's hue family, so it became blue (section 3).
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
| Good condition | `status.good` | `#1A62B5` (changed) | Filled circle, white check, white outline | 5.6:1 |
| Needs maintenance | `status.needs_maintenance` | `#F0B323` | Filled triangle, dark "!", outline `#5C4200` | Outline 8.6:1 (fill alone 1.7:1) |
| Out of service | `status.out_of_service` | `#B3261E` | Filled square, white ✕, white outline | 6.0:1 |

**Why Good changed from green to blue.** Brand hues: Sage 96°, Forest 104°, Pale jade 96°, Slate green 170°. The old Good `#00805E` has hue 164°, only 6° from Slate green, so on a map beside Sage clusters and Slate icons it read as "brand", not "status". The new `#1A62B5` has hue 212° (42° from Slate green, and a blue family). Amber (42°) and red (3°) are far from every brand hue. Blue, amber and red also stay apart for people with red-green colour blindness; shapes carry the rest. The brand board shows the comparison. Open question Q-059 asks the BO to confirm.

Rules: brand colours are never used for status, and status colours are never used for the brand. Map markers keep their white or dark outline on imagery.

## 4. Glass (D-067, D-071)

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
- At most two depth levels at once, and never glass on glass. Buttons and segmented controls inside glass are flat or tinted with no blur of their own.
- No parent of a glass element may have `transform`, `filter` or `opacity` below 1 (Safari would stop blurring).
- No moving backdrop on working screens.

**Revision 2 is more transparent than revision 1:**

| Level | Token | Revision 1 | Revision 2 | Used for |
|---|---|---|---|---|
| 1 Light glass | `--g-l1` | white 0.78 | `rgba(245,245,245,.62)` | Header, tab bar, legend, side panel, dashboard cards |
| 2 Near-solid glass | `--g-l2` | white 0.90 | `rgba(245,245,245,.76)` | Sheets, dialogs, map popup, layer panel, login card: anything with controls |
| Tinted glass | `--g-tint` | Deep tide 0.84 | `rgba(64,78,59,.80)` | Desktop top bar, white text |
| Chip | `--g-chip` | white 0.94 | `rgba(245,245,245,.80)`, no blur | Round icon buttons, result count |
| Blur | `--g-blur` | 20 px, 160% | `blur(18px) saturate(170%)` | All glass levels |
| Rim | `--g-edge` / `--g-edge-t` | .70 / .22 | `rgba(255,255,255,.60)` / `.22` | 1 px border |
| Sheen | `--g-sheen` | .45 | `linear-gradient(180deg, rgba(255,255,255,.34), transparent 55%)` | Top light on levels 1–2 |
| Highlight | `--g-hi` | .8 | `inset 0 1px 0 rgba(255,255,255,.75)` | Top edge |
| Shadow | `--g-shadow` | | `0 10px 28px rgba(38,47,35,.16), 0 1px 3px rgba(38,47,35,.10)` | Floating panels |
| Fallback | `--g-solid` / `--g-solid-t` | | `#F5F5F5` / `#404E3B` | `prefers-reduced-transparency` and no `backdrop-filter` |

Recipe:

```css
.gl{ background:var(--g-sheen),var(--g-l1); -webkit-backdrop-filter:var(--g-blur); backdrop-filter:var(--g-blur);
     border:1px solid var(--g-edge); box-shadow:var(--g-shadow),var(--g-hi); }
.gl2{ /* same, with var(--g-l2) */ }
@supports not ((-webkit-backdrop-filter:blur(1px)) or (backdrop-filter:blur(1px))){ .gl,.gl2{ background:var(--g-solid); } }
@media (prefers-reduced-transparency:reduce){ .gl,.gl2{ background:var(--g-solid); backdrop-filter:none; -webkit-backdrop-filter:none; } }
/* phone: while a sheet is open, the bars under the scrim turn solid (no glass on glass) */
.app:has(>.scrim:not([hidden])) :is(.hdr,.bnav,.gl){ backdrop-filter:none; background:var(--g-solid); }
```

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

**Brand backdrop.** Static contour lines that follow the Eastern Province coast (`#coast` symbol in `brand-board.html` and `01-login.html`): Mist land, a Paper patch, Pale jade sea, Slate green contours, a Sage dashed line and faint Forest pins. Use it on login and, in Step B, behind the dashboard cards. It is never animated and never mirrored.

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

- **Spacing:** a 4 px base, using the steps 4, 8, 12, 16, 24, 32 and 48. Phone page margin is 16 px; desktop is 32 px.
- **Corners:**

  | Element | Radius |
  |---|---|
  | Buttons, search field, segmented control, chips, badges | full (pill) |
  | Inputs | 14 px |
  | Messages (banners) | 14–16 px |
  | Floating map panels | 18–20 px |
  | Popups and dialogs | 24 px |
  | Login card | 28 px |
  | App icon tile | 15 / 64 |

- **Touch targets:** at least 44 × 44 px. Primary buttons and inputs are 48 px high (52 px for a full-width primary with an end bubble).
- **Focus:** a **double ring**: 2 px Paper inside, 3 px Forest outside (offset 0, drawn with `box-shadow`, plus a transparent `outline` so it shows in Windows high-contrast mode). On a dark bar the rings swap: Forest pressed inside, white outside (`.on-dark`). Inputs get the same ring plus a Forest border.

## 7. Components and states

### Buttons (D-071)

Modern pill buttons; the same kit is in every screen and on the brand board, with every state shown there.

| Type | Look | Text / icon | Use |
|---|---|---|---|
| Primary | Solid Forest, soft inner highlight (white .14 gradient, 1 px inner top line), small drop shadow, 48 px; optional end bubble (34 px Paper circle with an arrow that mirrors in RTL) | White on Forest 8.86:1 | The one main action per screen |
| Secondary | Pale jade tint (.72) with a white rim and inner highlight, no blur | Forest | Other actions: Clear filters, Try again |
| Tertiary | Text only; tint on hover | Forest | Cancel, low-emphasis links; only on solid surfaces or level-2 glass |
| Icon, glass | Round 44 px, Paper .78, white rim, soft shadow, no blur | Forest icon | Map controls (zoom, layers, filter) floating over the map |
| Icon, flat | Round 44 px, transparent, tint on hover | Forest icon | Inside bars and cards (no glass on glass) |
| Inverse primary | Paper fill, Forest text | Forest on Paper 8.1:1 | Primary action on the dark Forest bar |
| Segmented control | Pale jade track (.85), pill thumb in Forest with white text; each option 44 px wide and high | White on Forest; Forest on track | Language switch (`lang.switch`), two-way toggles |

| State | Primary | Secondary | Tertiary / icon |
|---|---|---|---|
| Default | Forest, highlight, shadow | Pale jade .72 | Transparent |
| Hover (pointer devices only) | Forest hover `#4F6046`, lifts 1 px, bigger shadow | Pale jade .92, bigger shadow | Forest tint .10 |
| Pressed | Forest pressed `#303B2C`, scale .97, inner shadow | Solid Pale jade, inner shadow | Forest tint .18, scale .97 |
| Focus-visible | Double ring (Paper 2 px, Forest 3 px) | same | same |
| Disabled | Forest tint .12, text Forest .58, no shadow, `not-allowed`; the reason is shown next to it | same | same |
| Loading | `aria-busy`, spinner (18 px ring) before the label, label in the progressive form ("Saving…"), taps ignored | same | same |

Motion: transitions under 0.2 s; the only continuous motion is the loading spinner. Under `prefers-reduced-motion` all transitions and the spinner stop (the spinner becomes a static ring) and the hover lift and press scale are removed. Disabled buttons are exempt from contrast rules, so they are tinted and flat.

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

- **Base map:** Esri hybrid (D-033). The map is never mirrored. Its controls sit on the start side of the screen, and the result count sits on the end side.
- **Clusters:** a Paper disc with a 3 px Forest ring and an Ink count, so a cluster never looks like a status.
- **Status markers:** 28 px, or 40 px when selected, using the shapes in section 3.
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
- **Map:** `map.loading`, `map.zoom_in`, `map.zoom_out`, `layer.source`.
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
