# GeoAssets — Design system

| Field | Value |
|---|---|
| Phase | 02 Product Design |
| Task | TASK-004 (Step A: identity, D-067, D-068) |
| Author | Product Designer |
| Status | DRAFT (submitted for the Step A checkpoint, HO-004a) |
| Date | 2026-12-10 |
| Visual reference | `brand/brand-board.html` (renders every token on this page) |

Scope note: Step A applies the identity to `brand/`, `screens/01-login.html` and `screens/06-map.html`. Screens 02–05 and 07–12 already use the same glass system and colour roles, but with the earlier values (white glass fill, fallback `#F7F9FA`, pure-white surfaces). They move to these tokens in Step B, after the BO approves the look.

## 0. Plan and review

**Subject.** A map-based register of municipal assets (street lights, trees, guide signs) in the Eastern Province, used by a public body: field staff on phones in the sun, and office staff on desktops for long sessions. The main job is to put an asset on the map correctly and find it again.

**Direction.** "Gulf coast, calm": the colours of the Eastern Province shore (deep sea teal, sand, morning haze) on soft, low-glare surfaces, with Apple-style glass used only for chrome (D-067). One memorable element, the coastline-contour backdrop with the grid-pin mark. Everything else stays quiet so the map and the data lead.

**Review against the defaults.** Checked against the common generated looks. No cream with terracotta, no black with neon, no newspaper hairlines, no ALL-CAPS eyebrows and no identical cards in a grid. Two choices were changed after the review:
1. The first palette had a sage-green accent. It was replaced with sand (Dune), because green would be read as the "Good condition" status.
2. The first logo idea used a triangle, the map symbol for a survey point. It was replaced with a pin and grid, because the triangle is the "Needs maintenance" shape.

## 1. Brand identity

| Asset | File | Use |
|---|---|---|
| Primary lockup, bilingual | `brand/logo.svg` | Login, user guide cover, release notes |
| Arabic lockup | `brand/logo-ar.svg` | Arabic documents, narrow places |
| English lockup | `brand/logo-en.svg` | English documents |
| Dark-background lockup | `brand/logo-dark.svg` | On Deep tide or Night |
| One-colour lockup | `brand/logo-mono.svg` | Stamps, single-colour print |
| Mark (app icon) | `brand/logo-mark.svg` | 40 px and larger |
| Small mark | `brand/favicon.svg` | 16–32 px: favicon, phone home screen |
| One-colour mark | `brand/logo-mark-mono.svg` | One colour; recolour with the single fill |

**Concept.** The mark is a map pin that holds a grid of four assets. Three squares are the assets already registered; the Dune square is the asset being placed now. The tile behind it is the app icon. At 16–32 px the four squares merge into one bold square, so the pin still reads at 16 px.

**Rules.**
- The logo is never mirrored. In the bilingual lockup the mark sits on the right, where Arabic reading begins.
- In the app, the mark sits at the start of the reading direction, and the product name is live text in the UI language.
- Clear space is one quarter of the mark's height on every side.
- Minimum sizes: bilingual lockup 160 px or 40 mm; single-language lockup 120 px or 30 mm; mark 40 px; small mark 16 px.
- App header: the mark is 28 px on a phone and 32 px on desktop. On the Deep tide bar, use the dark-bar variant (lighter tile and rim).
- Production: the lockup text is live SVG text in IBM Plex Sans Arabic. Before release, outline it to paths from the licensed font files.

## 2. Colour

### Core palette (6)

| Name | Hex | Role |
|---|---|---|
| Tide | `#0D5C7A` | Brand, primary button, links on solid surfaces, focus ring |
| Deep tide | `#0A4760` | Headings, desktop top bar (glass tint), accent text on glass, selected controls |
| Haze | `#EDF2F3` | Page canvas (instead of pure white) |
| Pearl | `#FAFCFC` | Cards, tables, forms (solid surfaces); tint of the glass |
| Ink | `#1D2B33` | Body text; secondary text is Slate `#3D4C55` |
| Dune | `#C29A5B` | Brand accent only: the placed square in the mark and the backdrop. Never text, never status |

**Supporting colours:**
- Tide light `#E4F0F4`: info banners and selected rows.
- Line `#CCD6DB`: dividers.
- Edge `#7B8C95`: input borders.
- Night `#10262E`: logo background only.
- Message tints, as background / text: error `#FBEAE8` / `#8A1C15`; warning `#FDF3D8` / `#5C4200`; success `#E3F3EE` / `#0B5641`.

**Why it is easy on the eye:**
- The canvas is a cool haze (luminance about 0.88), not pure white, so there is less glare on bright screens and outdoors.
- Text is a deep blue-grey, not black. Body text reaches 12.9–14.1:1: easily readable in sunlight, but without the halo of 21:1 black on white.
- The single brand hue is a mid-saturation sea teal, with no neon.
- Saturated colour is kept for status and the main action, so the eye is drawn only where it matters.

### Contrast (WCAG 2.2, computed from relative luminance)

| Pair | Ratio | Use |
|---|---|---|
| Ink on Pearl / Haze | 14.1 / 12.9 | Body text |
| Slate on Pearl / Haze | 8.6 / 7.9 | Secondary text |
| Tide on Pearl | 7.2 | Links, outline buttons |
| White on Tide / Deep tide | 7.4 / 10.1 | Primary button / top bar |
| Deep tide on Tide light | 8.7 | Info banner |
| Error, warning, success ink on their tints | 8.0 / 8.5 / 7.6 | Banners |
| Edge on Pearl | 3.4 | Input borders (non-text, 3:1) |
| Dune on Deep tide / Pearl | 3.9 / 3.0 | Logo accent only (graphic) |

## 3. Status (D-066: colour + filled shape + label, never colour alone)

| Status | Key | Fill | Shape and sign | Contrast |
|---|---|---|---|---|
| Good condition | `status.good` | `#00805E` | Filled circle, white check, white outline | 4.8:1 on Pearl |
| Needs maintenance | `status.needs_maintenance` | `#F0B323` | Filled triangle, dark "!", outline `#5C4200` | Outline 9.1:1 (fill 1.9:1) |
| Out of service | `status.out_of_service` | `#B3261E` | Filled square, white ✕, white outline | 6.3:1 on Pearl |

Colour-blind safety:
- Relative luminance is about 0.16 for Good, 0.51 for Needs maintenance and 0.11 for Out of service.
- Good and Out of service can look alike under deuteranopia, so the shapes carry the difference: a circle versus a square, and a check versus a ✕.
- Map markers keep their outline on imagery.
- Brand colours are never used for status, and status colours are never used for the brand.

## 4. Glass (D-067)

Glass is for chrome only:
- top bar and bottom tab bar;
- side panels;
- sheets and dialogs;
- panels floating over the map;
- dashboard cards over the brand backdrop.

Tables, form fields and long text sit on solid Pearl.

**Rules for glass:**
- Use recipes 1–2 only (blur + saturate + translucent fill + edge highlight). No SVG refraction.
- Blur is 20 px at most.
- Use at most two depth levels at once, and never put glass on glass.
- No parent of a glass element may have `transform`, `filter` or `opacity` below 1 (Safari would stop blurring).
- No moving backdrop on working screens.

| Level | Token | Value | Used for |
|---|---|---|---|
| 1 Light glass | `--g-l1` | `rgba(250,252,252,.78)` | Header, tab bar, map search, legend, side panel, dashboard cards |
| 2 Near-solid glass | `--g-l2` | `rgba(250,252,252,.90)` | Sheets, dialogs, map popup, layer panel, login card: anything with controls |
| Tinted glass | `--g-tint` | `rgba(10,71,96,.84)` | Desktop top bar, white text |
| Chip | `--g-chip` | `rgba(250,252,252,.94)`, no blur | Map buttons, result count (keeps blurred areas few on phones) |
| Blur | `--g-blur` | `blur(20px) saturate(160%)` | All glass levels |
| Rim | `--g-edge` / `--g-edge-t` | `rgba(255,255,255,.70)` / `.22` | 1 px border |
| Sheen | `--g-sheen` | `linear-gradient(180deg, rgba(255,255,255,.45), transparent 60%)` | Top light on levels 1–2 |
| Highlight | `--g-hi` | `inset 0 1px 0 rgba(255,255,255,.8)` | Top edge |
| Shadow | `--g-shadow` | `0 8px 24px rgba(10,40,55,.14), 0 1px 3px rgba(10,40,55,.10)` | Floating panels |
| Fallback | `--g-solid` / `--g-solid-t` | `#F4F8F8` / `#0A4760` | `prefers-reduced-transparency` and no `backdrop-filter` |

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

**Text on glass, worst case (pure black behind the glass):**

| Text | Level 1 | Level 2 |
|---|---|---|
| Ink | 8.6 | 11.6 |
| Slate | 5.3 | 7.1 |
| Deep tide | 6.0 | 8.0 |
| Tide | 4.4 (not used as text on level 1) | 5.9 |

White on tinted glass is at least 6.1:1, even over a white backdrop. Arabic uses the same colours and is set one step larger, so it is never the weaker case.

**Brand backdrop.** Static contour lines that follow the Eastern Province coast (`#coast` symbol in `brand-board.html` and `01-login.html`): Haze land, a soft sea `#D3E5EA` on the east, a sand tint, and faint pins. Use it on login and, in Step B, behind the dashboard cards. It is never animated and never mirrored.

## 5. Typography

- **Family:** IBM Plex Sans Arabic (SIL OFL), self-hosted as WOFF2 (D-017). It covers Arabic and Latin with matching proportions.
- **Fallbacks:** Noto Sans Arabic, Segoe UI, Tahoma, sans-serif.
- **Weights:** 400 text, 600 labels and headings, 700 the brand name and large numbers.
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
  | Inputs and buttons | 12 px |
  | Chips and pills | full |
  | Floating map panels | 14–16 px |
  | Popups and dialogs | 20 px |
  | Login card | 24 px |
  | App icon tile | 15 / 64 |

- **Touch targets:** at least 44 × 44 px. Primary buttons and inputs are 48 px high.
- **Focus:** a 3 px Tide ring with a 2 px offset. On inputs it is a Tide border plus a soft Tide ring.

## 7. Components and states

The same component set is used on every screen.

| Component | Default | Loading | Empty | Error | Disabled | Success |
|---|---|---|---|---|---|---|
| List / table | Pearl rows | Skeleton rows in the same shape | Message key and one action | Error banner and Try again; filters kept | — | — |
| Map | Clusters, then markers | "Loading assets…" pill; base map stays usable | Glass card with `msg.no_assets` and Clear filters | Glass card with the message and Try again | Boundary switches disabled, with `msg.boundaries_unavailable` | — |
| Primary button | Tide | Label changes to "…ing", disabled, no double submit | — | — | 55% opacity, with the reason shown next to it | Toast or banner with the same verb ("Saved") |
| Form field | Solid white, Edge border | — | — | 2 px Out-of-service border, message under the field, `aria-invalid` | Haze fill | — |
| Banner | Info, warning, error or success tint with an icon | — | — | — | — | — |
| Sheet / dialog | Level 2 glass, 0.55 scrim | — | — | — | — | — |

Further rules:
- Actions a role can't use are hidden, not greyed out.
- Every message uses a glossary key.

## 8. Map symbology and interaction

- **Base map:** Esri hybrid (D-033). The map is never mirrored. Its controls sit on the start side of the screen, and the result count sits on the end side.
- **Clusters:** a Pearl disc with a Tide ring and a Deep tide count, so a cluster never looks like a status.
- **Status markers:** 28 px, or 40 px when selected, using the shapes in section 3.
- **Boundaries:** white outlines with labels on a Pearl plate. An English district without an English name shows its Arabic name (D-064).
- **Location picking: fixed centre pin**, used everywhere.
  - The pin stays at the centre of the visible map and the user pans the map under it. In the build, ArcGIS `view.padding` keeps the centre clear of the bars.
  - Tapping a point centres it. The coordinates update live, typing coordinates moves the map, and "Use my current location" centres on GPS.
  - Phone: a full-screen picker sheet with "Use this location".
  - Desktop: the live map sits beside the form.

## 9. Proposed text keys (for the BA)

The wireframes mark new keys with "+" (toggle "Show text keys"). The BA adds them to `glossary.md` or renames them; the wireframes follow. Proposed so far:

- **Brand and navigation:** `app.name`, `app.name_other`, `lang.switch`, `nav.main`, `nav.map`, `nav.assets`, `nav.more`, `nav.account`, `nav.categories`, `nav.back_assets`, `action.back`, `action.close`, `action.retry`, `action.prev`, `action.next`, `action.saving`.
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
- Back and next arrows and the old → new arrow mirror; other icons don't.
- Asset numbers, coordinates and usernames are shown in LTR isolates. Names and notes use `<bdi>`.
- Arabic-Indic digits are used in Arabic. Dates are Hijri and Gregorian in Riyadh time.
- On the desktop asset list, the registration date cell shows the Gregorian date, with the Hijri date as a tooltip and on tap.
