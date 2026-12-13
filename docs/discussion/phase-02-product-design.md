# Phase 02 — Product Design: discussion pack

> For the BO review session. **Status:** approved by the BO on 2026-12-11. The design records were updated for 1.1.0 (TASK-026, revision 6).
> Sources: `docs/02-product-design/` (design system, sitemap, personas and flows, screens 01–11), decision log.

## 1. What we understood from the BO

### Look and feel
- **Glass style, beautiful screens** (D-067). Glass is used for the "chrome" only (top bar, tab bar, panels, sheets, dialogs, controls floating over the map). Tables, form fields and long text sit on solid surfaces so they stay readable.
- The style is **minimalist**: calm layouts, few elements per screen, one clear main action per screen (D-072).
- **Palette "Jade pebble morning"** (D-071): Sage `#7B9669`, Mist `#E6E6E6`, Forest `#404E3B`, Slate green `#6C8480`, Pale jade `#BAC8B1`. Colours that are easy on the eyes, nothing neon (D-068).
- **Logo:** "الأصول الجغرافية / GeoAssets", in Arabic and English versions, light and dark, with an icon-only mark. No co-branding with the public body's emblem (D-068, D-082).
- **Font:** IBM Plex Sans Arabic for both languages, served by the app itself (D-071).
- **Light and dark mode:** follows the device by default. A System / Light / Dark switch (Arabic: تلقائي / فاتح / داكن) is saved on each device (D-075, D-082).
- **Icons:** one family across the app, Phosphor (similar to Font Awesome, no attribution needed) (D-073).

### Status colours and shapes
- Good condition is **green** (D-078), Needs maintenance is amber and Out of service is red.
- Each status also has its own **shape and label**, so it never depends on colour alone.

### Layout rules
- The main action sits on the **reading start side**: right in Arabic, left in English (D-076).
- Arabic is right to left. The map itself is never mirrored; only the controls around it are.
- Phones (360 px and up) and desktops are both designed for. Every main task is at most 2 taps from home (D-051).

### Map screen (06)
- **Markers:** icon badges with a status badge. **Clusters:** status donuts showing a count (D-073).
- Clustering only when zoomed out further than 1:50,000. Closer in, every asset has its own marker (D-093).
- **Click a marker:** a popup on the asset shows its photo, number, name, category, status, district, municipality, registration date, coordinates and last edit, with View details, Edit and Zoom to (CR-03, D-092).
- **Click a cluster** or markers drawn on top of each other: a list of those assets, each opening its card, with "Back to the list" (D-093).
- **Filter button:** opens a filter panel on the map (status with several choices, category, district, municipality, dates), not the asset list (CR-01, CR-02).
- **Layers:** four boundary switches (province, municipality, sub-municipality, district), all off at start, in a panel separate from the legend. The legend is a small button (D-077, D-081).

### Other screens
- **Location picker (add/edit):** a fixed centre pin with the map moving under it, plus "Use my location" and typed coordinates (D-079).
- **Login:** a split page with a hero image (CR-04).
- **Dashboard:** ArcGIS-style (CR-05). Every figure opens the matching filtered list (D-092). A municipality filter applies to the whole dashboard (CR-07, D-096).
- **Restore** is offered both on a deleted asset's details and on the Deleted assets list, with the same confirmation text (D-080).

## 2. Decisions the Lead made for you: please confirm or change

| Decision | What the Lead chose |
|---|---|
| D-079 | A fixed centre pin for picking a location, instead of dragging a marker. |
| D-081 | No hard limit on how many characters can be typed. A counter shows near the limit, and Save is blocked until the text is shortened. |
| D-084 | Trees use the general map-pin icon (you asked to drop the tree icon). New categories also use the map pin. |
| D-092 | The detail of CR-01…05: what the popup shows, the filter panel contents, the active-filter count on the button. |
| D-097 | Status chips **with icons** in the map filter (your later CR wins over D-077 "names only"). Monthly dashboard columns open their month. Stacked markers are 12 px apart. |
| D-098 | The asset list's status chips take several statuses, like the map panel. |

## 3. Still open

Nothing in design is waiting on you. All 12 Designer review findings (TB-049) were fixed, built (D-098) or ruled on.

## 4. Points to discuss tonight

1. Are you happy with the **glass and minimalist** look as built, in light and dark mode?
2. **Map popup and cluster list:** is the information in the popup the right set?
3. **Status chips with icons** (D-097): keep them, or go back to names only (D-077)?
4. Should categories get their own **icons** (trees, lights, signs), or keep the map pin for all?
5. Is anything on the **phone** layout uncomfortable in the field (one-handed use, outdoor light)?
