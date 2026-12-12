# HO-022: Release 1.1.0 change requests CR-01 to CR-05 (TASK-022)

From: Developer   To: Lead   Ref: TASK-022   Type: Handoff   Status: SUBMITTED

Nothing is committed. Evidence screenshots (AR 375 light, AR 1366 dark, EN 1366 light; map with the filter panel open, popup, login, dashboard): `docs/04-implementation/evidence/task-022/` (login also has EN 820 for the tablet layout).

## What changed per CR

**CR-01 / CR-02 map filters.** `filter-button` is a toggle (`aria-expanded`, active-count badge). It opens `MapFilters.tsx`, a glass panel under the search pill on desktop and a sheet above the bottom sheet on phone. Contents: status multi-select chips with icons ("All" clears), then `FilterFields` (category, district, municipality, dates; new prop `hideStatus`), Clear filters, live "{n} assets". Closes on a second press, Esc and the close button; focus returns to the button. Filters are shared with the list through `useFilters`. The chips row outside the panel is gone. The panel, layers and legend are mutually exclusive.

**CR-03 popup.** `MapAssetCard.tsx` (photo, number, name as text, category, status, district, municipality, registration date Hijri and Gregorian, coordinates, last edited; View details, Edit only when `can_edit`, Zoom to; close and Esc). Desktop: anchored popup that follows the map (`AssetMap` `onAnchor`, `view.toScreen`), with a pointer and side flip; auto-pan via `reveal()`. Phone: same card in the bottom sheet, the map is padded so the marker is not hidden. Server: `AssetView` has `district` and `municipality` (`{name_ar,name_en}|null`), test `asset-places.test.ts`.

**CR-04 login.** `Login.tsx` + `login.css`: 42/58 split at 1024 and up, full image with centred card at 768 to 1023, image band over the form below 768. Jade overlay follows the theme. Tagline, "Imagery © Esri" credit, no asset data (test asserts only `/api/auth/me` is called). Images in `app/web/src/assets/`: `login-hero.webp` (338,650 B, 2400 px), `login-hero-1200.webp` (113,992 B).

**CR-05 dashboard.** Server: `GET /api/dashboard` adds `by_municipality` (top 10), `monthly` (12 Riyadh months, zero-filled), `added_30d`, `recent` (5). Web: KPI tiles (total, good, maintenance, out, added in 30 days), status donut with legend links, read-only map panel (`AssetMap` with `fit`, overlay link to /map), category bars, top-10 municipalities, monthly columns, recent list. Plain SVG (`charts.tsx`, `chartMath.ts`), labels carry the figures, bars and months mirror in RTL, Arabic-Indic digits. Grid 12 / 2 / 1 columns.

## Decisions and deviations to review

1. Hero is rendered from the Esri imagery-only basemap (`satellite`, same World Imagery layer as hybrid, without place labels, which were noisy in a hero), centre 50.2050, 26.2960, zoom 15. A slight blur (1.6) and quality 78 were needed to meet the 350 KB budget.
2. `recent` and the monthly series use `registered_at` (there is no `created_at` column).
3. `added_30d` = the last 30 Riyadh days including today, so it matches the `#from=` link of the tile.
4. Hash drill-down now also reads `#municipality=`, `#from=`, `#to=` (validated); the list resets all filter groups before applying a hash, so a drill-down never mixes with an earlier filter.
5. Monthly columns are not links (the brief does not ask for it).
6. `StatusIcon` got an optional `size` prop (needed inside the donut SVG). Icons such as `ph-funnel-x` are not in the sprite, so `ph-x-circle` is used for the panel's clear action.
7. Running the smoke scripts re-writes the existing screenshots under `docs/05-testing/evidence/p04/task-010` and `task-012` (QA's folder: 81 modified, 4 new `06-map-filters-*`). They are by-products of the required smoke runs; discard with `git checkout -- docs/05-testing/evidence` if you do not want them.
8. Removed unused key `dash.status_chart`. Coordinates in the popup reuse the existing `Coordinates` component (always LTR); Arabic zero renders as a dot.

## How to run

`cd app && npm test && npm run lint && npm run build`. Servers: `PORT=3100 npm start` in `app/server`; `API_TARGET=http://127.0.0.1:3100 npm run dev` in `app/web`. Smoke: `.venv/Scripts/python.exe tools/qa/smoke_0xx.py` from the repo root (the server must be restarted after a server change; `tsx` is not in watch mode).

## Results

| Check | Result |
|---|---|
| `npm test` (shared 15, server 545, web 430) | all pass |
| `npm run lint` | clean |
| `npx tsc --noEmit` web and server | clean |
| `vite build` | OK (chunk-size warning is the existing ArcGIS one) |
| `smoke_010.py` | 136 passed, 0 failed, 0 console errors |
| `smoke_012.py` | 194 passed, 0 failed, 0 console errors |
| `smoke_014a.py` | 143 passed, 0 failed, 0 console errors |

Tests added or changed: server `dashboard.test.ts` (CR-05 block), `asset-places.test.ts` (new); web `map-page`, `login`, `dashboard`, `filters`, `pageStyles` (now also covers `map-page.css` and `login.css`), `chartMath` (new). Mutation checks on `can_edit` and Esc handling failed the tests as expected. QA scripts `tools/qa/smoke_012.py` and `tools/qa/smoke_014a.py` updated for the new selectors.

## Known limitations

- Hero image quality is traded for size (blur); a higher-quality render needs a larger budget.
- The screenshot data is the existing smoke assets on the dev DB (about 113 assets); nothing was added by me beyond the smoke helpers' own, which clean up after themselves.
- Auto-pan for the popup relies on the SDK's `goTo` promises; in a very fast double selection the last selection wins.
