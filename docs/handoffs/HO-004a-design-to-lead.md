# HO-004a · Designer → Lead · TASK-004 Step A, revision 2 (Jade pebble morning)

```
From: Product Designer   To: Lead (then BO checkpoint)   Ref: TASK-004 (Amendment, D-067, D-068, D-071)
Type: Handoff
Status: SUBMITTED
Revision: 2 (replaces revision 1, "Gulf coast", which the BO rejected)
```

## What changed from revision 1

| Item | Revision 1 | Revision 2 |
|---|---|---|
| Palette | Tide, Deep tide, Haze, Pearl, Ink, Dune | BO's five: Sage `#7B9669`, Mist `#E6E6E6`, Forest `#404E3B`, Slate green `#6C8480`, Pale jade `#BAC8B1`, plus derived shades only (design-system.md section 2). Every Tide/Deep tide/Haze/Pearl/Dune value is gone. |
| Logo | Teal tile, Dune accent | Same shape. Forest tile (Forest light to Forest), Paper pin, Forest squares, Sage placed square. All variants recoloured; dark version is an inverse colourway (Paper tile, Ink pin). |
| Glass | white .78 / .90 / chip .94, blur 20 | Paper .62 / .76 / chip .80, Forest bar .80, blur 18 px, saturate 170%. A text-plate rule added. |
| Buttons | 12 px corners, Tide fill | Pills: primary (Forest, soft inner highlight, optional end bubble), secondary (Pale jade tint), tertiary (text), round 44 px glass icon buttons, segmented control (language switch), inverse primary for the dark bar. Hover, pressed, focus-visible (double ring), disabled and loading states. |
| Font | IBM Plex Sans Arabic, named only | Same family, now with `@font-face` to `brand/fonts/` and a system fallback (the font files are not in the repo yet: Q-060). |
| Good status | green `#00805E` | **blue `#1A62B5`** (see rationale). Amber and red unchanged; shapes and labels unchanged. |

## What is delivered

| Output | Path |
|---|---|
| Logo, bilingual (primary) | `docs/02-product-design/brand/logo.svg` |
| Logo, Arabic / English | `brand/logo-ar.svg`, `brand/logo-en.svg` |
| Logo for dark backgrounds | `brand/logo-dark.svg` |
| Logo, one colour | `brand/logo-mono.svg` |
| Mark (app icon), small mark (favicon), one-colour mark | `brand/logo-mark.svg`, `brand/favicon.svg`, `brand/logo-mark-mono.svg` |
| Brand board (logo, palette, derived shades, contrast, type, all button types and states, status, glass, do/don't) | `brand/brand-board.html` |
| Font folder note | `brand/fonts/README.md` |
| Design system with the tokens | `docs/02-product-design/design-system.md` |
| Hero screens | `screens/01-login.html`, `screens/06-map.html` |
| Team board | TB-008 acknowledged; TB-009 posted |
| Questions | Q-059 (Good = blue), Q-060 (font files); Q-053 and Q-054 still open |

Screens 02–05 and 07–12 are untouched, as instructed. They still use revision 1 values; Step B moves them.

## Design rationale (for the BO)

**The idea: "Jade pebble morning."** The BO's five colours are soft greens and greys, like wet pebbles in morning light. They are easy on the eye precisely because they are close to each other: low saturation (10–20%), no neon, no pure white and no pure black. The cost is that they are also close in lightness, so most pairs cannot carry text. The design therefore gives each colour one job:
- **Forest** is the only dark colour and carries all text and buttons (white on Forest 8.86:1).
- **Mist** is the page, **Paper** (Mist mixed toward white) is cards, tables and forms.
- **Pale jade** is every tinted surface: secondary buttons, the language switch track, table headers.
- **Slate green** draws borders and secondary icons.
- **Sage** is the single accent: the one square being placed in the logo, and the dashed line on the login backdrop.

**Why the colours are easy on the eye** (unchanged principle): a soft grey canvas instead of white; a deep green-black text instead of black (11–13:1, not 21:1); one narrow family of hues; strong colour kept for the three statuses.

**How the logo relates to assets and maps.** The shape is unchanged: a map pin that holds a register, a grid of four assets. Three squares are assets already on the map (Forest); the fourth (Sage) is the one being placed now. It reads at 16 px (the four squares merge into one), works in one colour (the grid becomes holes), and avoids status shapes. It is original: a pin plus grid drawn for GeoAssets, not Apple's or anyone else's mark.

**Why Good is now blue.** The brand is green, and the old Good green (`#00805E`, hue 164°) is only 6° from Slate green (170°) and in the same family as Sage and Forest. On the map, a Good marker next to Sage-ringed clusters and Slate icons would read as "brand". Blue `#1A62B5` (hue 212°) is clearly apart, and blue, amber and red are also the standard colour-blind-safe trio. The brand board shows the comparison (hue, saturation, distance). If the BO wants green back, the best option is `#00843D`, with the weaknesses noted in Q-059.

**Buttons, modern style.** Pill shapes; a primary with a soft inner highlight and a small lift on hover; tinted-glass secondary; text tertiary; 44 px round glass icon buttons; an optional end bubble holding the arrow on the main action (mirrored in Arabic); a segmented control for the language switch. The double focus ring (Paper inside, Forest outside) shows on every surface; on the dark bar it swaps to a white outer ring. Motion is under 0.2 s and stops under `prefers-reduced-motion`.

## Contrast table (WCAG 2.2, computed by hand; the brand board recomputes every row in the browser)

| Pair | Ratio | Result |
|---|---|---|
| White on Forest (primary button) | 8.86 | AAA |
| White on Forest hover `#4F6046` / pressed `#303B2C` | 6.8 / 11.7 | AAA |
| White on the lightest point of the primary highlight `#5B6756` | 5.9 | AA |
| Forest on Mist / Paper / Pale jade | 7.1 / 8.1 / 5.05 | AAA / AAA / AA |
| Ink `#262F23` on Paper / Mist / Pale jade | 12.7 / 11.1 / 7.9 | AAA |
| Slate ink `#465653` on Paper / Mist / Pale jade | 7.1 / 6.2 / **4.4** | AAA / AA / below AA, so not used on Pale jade |
| Slate green border on Paper / white | 3.67 / 4.0 | Pass 3:1 |
| Forest focus ring on Mist | 7.1 | Pass 3:1 |
| White on Sage / on Slate green | **3.28 / 4.0** | Fail: never used for text or buttons |
| Ink on Sage | **4.23** | Fail for small text: never used |
| Sage on Paper (logo accent, graphic) | 3.0 | Pass 3:1, decorative |
| Status shapes on Paper: Good / Needs maintenance outline / Out of service | 5.6 / 8.6 / 6.0 | Pass |

## Derived shades (the only extras, each mixed from the five)

| Shade | Hex | From | For |
|---|---|---|---|
| Ink | `#262F23` | Forest + 40% black | Body text |
| Slate ink | `#465653` | Slate green + 35% black | Secondary text |
| Paper | `#F5F5F5` | Mist + 60% white | Surfaces, glass fill |
| Forest hover | `#4F6046` | Forest 75% + Sage 25% | Primary hover |
| Forest pressed | `#303B2C` | Forest + 25% black | Primary pressed |
| Forest light | `#5E7252` | Sage 50% + Forest 50% | Logo tile gradient |
| Line | `#D0D7CC` | Mist 50% + Pale jade 50% | Decorative dividers |
| Success / Info tints | `#DAE1D6` / `#DFE3E2` | Pale jade 45% / Slate green 16% over Paper | Banners |

Error and warning tints keep their revision 1 values (they derive from the status red and amber, not from the brand).

## Glass review (the two hero screens)

| Surface | Fill | Worst-case backdrop | Text on it | Result | Plate needed? |
|---|---|---|---|---|---|
| Level 1 (header, tab bar, legend) | Paper .62, blur 18, saturate 170% | Black imagery → `#989898` | Ink | 4.8:1 pass | No, because Ink is the only text colour used. Forest (3.1) and Slate ink (2.7) would fail, so they are not used on level 1. |
| Level 2 (popup, layer panel, cards) | Paper .76 | Black → `#BABABA` | Ink / Forest | 7.1 / 4.6 pass | No for Ink and Forest. Slate ink (4.0) is not used on it over imagery. |
| Chip (round icon buttons, count) | Paper .80, no blur | Black → `#C4C4C4` | Ink / Forest | 8.0 / 5.0 pass | No |
| Tinted bar (desktop) | Forest .80 | White backdrop → `#667162` | White | 5.1 pass | No (active item on a darker plate) |
| Login card (level 2) | Paper .76 | Solid Slate green → `#D4DAD9` (darker than the real backdrop) | Ink / Forest / Slate ink | 9.8 / 6.2 / 5.4 pass | No |
| Map search field | White .94 plate, no blur | Black → `#F0F0F0` | Ink / placeholder Slate ink | 12.2 / 6.8 pass | **Yes**: it is a form field, so a plate |
| District labels on the map | Paper .92 plate | Black → `#E1E1E1` | Forest | 6.8 pass | **Yes**: text on imagery |
| "No photo" thumbnail | Solid Paper | n/a | Slate ink | 7.1 pass | Solid |

Common to both screens: blur 18 px (D-067 limit 20); recipes 1–2 only; one glass plane plus at most one popup on the map, one card on login; buttons and the segmented control inside glass have no blur of their own, so no glass on glass; no ancestor of a glass element has `transform` or `filter`; fallback for `prefers-reduced-transparency` and no `backdrop-filter` is opaque Paper `#F5F5F5` (and Forest for the bar). The mock map imagery now includes a near-black patch under the header so the worst case is visible.

## Checks done, and limits

- **RTL:** both screens use logical CSS properties only; Arabic 360/375 px, Arabic 1366 px and English 1366 px were checked in code; the coast backdrop, the map and the logo are never mirrored; the arrow in the primary button's end bubble mirrors; the language options keep their own script.
- **Contrast:** hand-calculated from WCAG relative luminance. The brand board recomputes the table rows in the browser, so any hand error will show there.
- **Limit: no rendered check.** This run had no browser or screenshot tool (and no shell), so nothing was seen rendered. The Lead should open `brand/brand-board.html`, `screens/01-login.html` and `screens/06-map.html` by double-click (Chrome or Edge, and Safari if possible) and check: the button matrix, the 375 px header (mark, title, language switch and account button must fit on one line at 360 px), and that the table verdicts on the board agree with the numbers above.
- **Limit: fonts.** The IBM Plex Sans Arabic WOFF2 files are not in the repo; the Designer had no way to download them (Q-060). Until they are added, pages fall back to Noto Sans Arabic, Segoe UI or Tahoma, so the look differs slightly.
- **Limit: wordmark** is live SVG text in the lockups; outline it to paths from the font files before release.

## Questions

| # | Question | To | Suggested default |
|---|---|---|---|
| Q-053 | Is "الأصول الجغرافية / GeoAssets" the official product name to put on the logo? | BO | Keep it. |
| Q-054 | Should the public body's own emblem appear next to the GeoAssets logo? | BO | No co-branding in v1 unless the BO provides the emblem and its rules. |
| Q-059 | Is blue `#1A62B5` acceptable for "Good condition", now that the brand is green? | BO | Yes, blue. |
| Q-060 | Please add the IBM Plex Sans Arabic WOFF2 files to `brand/fonts/`. | Lead | Lead or Developer adds them before the BO reviews. |
| — | Is "Jade pebble morning" with the changes above the look the BO wants before all screens are restyled? | BO (checkpoint, D-068 rule 4) | — |

## Not in Step A (Step B, after the BO approves)

- Restyle screens 02–05 and 07–12 to these tokens (kit and glass blocks are identical in every screen; copy from `01-login.html` / `06-map.html`).
- Add `13-no-permission.html`, `screens/README.md`, the updated `personas-and-flows.md` and `sitemap.md`, and the full `HO-004`.
