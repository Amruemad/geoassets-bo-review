# HO-004a · Designer → Lead · TASK-004 Step A (identity checkpoint)

```
From: Product Designer   To: Lead (then BO checkpoint)   Ref: TASK-004 (Amendment, D-067, D-068)
Type: Handoff
Status: SUBMITTED
```

## What is delivered

| Output | Path |
|---|---|
| Logo, bilingual (primary) | `docs/02-product-design/brand/logo.svg` |
| Logo, Arabic / English | `brand/logo-ar.svg`, `brand/logo-en.svg` |
| Logo for dark backgrounds | `brand/logo-dark.svg` |
| Logo, one colour | `brand/logo-mono.svg` |
| Mark (app icon), small mark (favicon), one-colour mark | `brand/logo-mark.svg`, `brand/favicon.svg`, `brand/logo-mark-mono.svg` |
| Brand board | `brand/brand-board.html` |
| Design system with the tokens | `docs/02-product-design/design-system.md` |
| Hero screen: login | `screens/01-login.html` |
| Hero screen: map | `screens/06-map.html` |
| Team board | TB-004 posted; TB-001 and TB-002 acknowledged |

Screens 02–05 and 07–12 are left as they are, as instructed. They already follow the D-067 glass system, but use the earlier values (white glass, `#F7F9FA` fallback). In Step B they move to the Step A tokens.

## Design rationale (for the BO)

**The idea: "Gulf coast, calm."** The colours come from the Eastern Province shore: a deep sea teal (Tide, Deep tide), the sand of the coast (Dune) and a soft morning haze for the page (Haze, Pearl). The one memorable element is the login backdrop: contour lines that follow the coast, like a survey map. Everything else stays quiet so the map and the data lead.

**Why the colours are easy on the eye:**
1. The page is a cool haze `#EDF2F3`, not pure white, so there is less glare on bright screens and in the sun.
2. Text is a deep blue-grey `#1D2B33`, not black. Body text still reaches 12.9–14.1:1, which is readable outdoors, but without the hard halo of 21:1 black on white that tires the eyes in long sessions.
3. There is one brand hue at medium saturation, with no neon.
4. Strong colour is reserved for the three statuses and the main button, so the eye goes where it matters.

**How the logo relates to assets and maps.** The mark is a map pin that holds a register: a grid of four assets. Three squares are assets already on the map; the sand square is the one being placed now. That is what the product does: put assets on the map and keep them in order.
- It is original: a pin plus grid, drawn for GeoAssets. It does not use Apple's marks or glyphs, or any organisation's emblem.
- It avoids the status shapes, so a logo is never read as a status. The first idea, a survey triangle, was dropped because the triangle means "Needs maintenance".
- It reads at 16 px: below 32 px the four squares merge into one bold square (`favicon.svg`).
- It works in one colour: the grid becomes holes in the pin (`logo-mark-mono.svg`, `logo-mono.svg`).
- It has a version for dark backgrounds.
- The logo is never mirrored. In the bilingual lockup the mark sits on the right, where Arabic reading begins.

**Typography.** One family, IBM Plex Sans Arabic (open licence, self-hosted). Its Arabic and Latin are designed together, so an English asset name inside an Arabic row looks like one voice. Arabic is set one step larger with more line height.

**Glass.** Glass is used only for chrome, as D-067 requires: bars, map panels, sheets and the login card. Data and form fields stay on solid Pearl. The map screen is where the glass shows most, because the frosted bars and panels float over the imagery.

## Glass review (the two hero screens)

| Screen | Glass surfaces | Contrast checked (worst case = black behind the glass) | Layers | Fallback |
|---|---|---|---|---|
| 01 Login | One level-2 card (Pearl 0.90, blur 20 px) over the static coast backdrop. Fields and buttons inside are solid. | Ink 11.6:1, Slate 7.1:1, Deep tide 8.0:1. The real backdrop is light (darkest `#D3E5EA`), so actual contrast is higher. Arabic uses the same colours at a larger size. | 1 | Opaque `#F4F8F8` card for `prefers-reduced-transparency` and for browsers without `backdrop-filter` |
| 06 Map | Level 1 (Pearl 0.78): phone header, tab bar, search box, legend. Level 2 (0.90): popup card or popover, layer panel, no-match and error cards. Tinted glass `rgba(10,71,96,.84)`: desktop top bar. Chips (0.94, no blur): zoom, layers, filter, result count. | Level 1: Ink 8.6, Slate 5.3, Deep tide 6.0. Level 2: 11.6, 7.1, 8.0. White on the tinted bar: at least 6.1 over a white backdrop. Tide text (4.4 on level 1) is not used on glass. Status markers sit on the map, never on glass. | 2 at most (one plane of bars and panels plus one popup); panels never overlap (the popup hides the legend; the layer panel hides the count) | Opaque `#F4F8F8` panels and a `#0A4760` top bar |

Common to both screens:
- Blur is 20 px; the recipes are 1–2 only, with no SVG refraction.
- No parent of a glass element has `transform` or `filter`. The map popover was repositioned with insets so the blur works in Safari iOS.
- No backdrop is animated.

## Checks done, and limits

- **RTL:**
  - Both screens use logical CSS properties only.
  - Arabic 360/375 px, Arabic 1366 px and English 1366 px were checked in code.
  - The coast backdrop and the map are never mirrored.
  - The mark sits at the start of the reading direction; the logo image is never flipped.
- **Contrast:** every ratio was computed from WCAG relative luminance by hand, not measured from a screenshot.
- **Limit: no rendered check.** There was no browser or screenshot tool in this run, so nothing was seen rendered. The BO and the Lead should open `brand/brand-board.html`, `screens/01-login.html` and `screens/06-map.html` by double-click (Chrome or Edge, and Safari if possible) before deciding.
- **Fonts:** the wireframes and the SVG lockups name IBM Plex Sans Arabic but don't embed it. Without the font installed, they fall back to Noto Sans Arabic or Segoe UI, so the wordmark will look slightly different. For release, outline the lockup text to paths from the licensed font files (noted in `design-system.md` section 1).

## Questions

| # | Question | To | Suggested default |
|---|---|---|---|
| Q-053 | Is "الأصول الجغرافية / GeoAssets" the official product name to put on the logo, or does the BO want a different Arabic name? | BO | Keep it: it matches the glossary and the app name used so far. |
| Q-054 | Should the public body's own emblem appear next to the GeoAssets logo (on login or in the user guide)? | BO | No co-branding in v1 unless the BO provides the emblem file and its usage rules. |
| — | Is the "Gulf coast, calm" direction (teal, sand and haze, glass on chrome only) the look the BO wants before all screens are restyled? | BO (checkpoint, D-068 rule 4) | — |

Q-053 and Q-054 are logged in `docs/questions/open-questions.md`.

## Not in Step A (Step B, after the BO approves)

- Restyle screens 02–05 and 07–12 to these tokens.
- Add `13-no-permission.html`, `screens/README.md`, the updated `personas-and-flows.md` and `sitemap.md`, and the full `HO-004`.

Screens 11 (deleted assets) and 12 (change history) were drafted before the scope change and are in `screens/`.
