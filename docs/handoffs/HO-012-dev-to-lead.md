From: Developer   To: Lead   Ref: TASK-012
Type: Handoff
Status: SUBMITTED

# HO-012: Map (screen 06) and add / edit asset (screen 05)

## What changed (all under `app/web/` unless noted)

- `src/map/`: `coords.ts` (parse and format coordinates, Arabic-Indic digits in, 6 decimals), `mapData.ts` (decode the compact `/assets/map` table), `geolocation.ts`, `sdk.ts` (lazy-loads `@arcgis/core`, no key, `assetsPath=/arcgis-assets`), `symbols.ts` (status marker SVGs from the colour tokens), `AssetMap.tsx` (clustered layer, four boundary layers, selection), `PickerMap.tsx` (D-079 fixed centre pin), `map.css`.
- `src/pages/map/`: `MapPage.tsx`, `map-page.css` (search and status chips on the shared filter store from TASK-011, layers panel with four switches all off, legend button and card, results list, asset card with View details, phone peek sheet with Add asset for Data Entry and Admin only).
- `src/pages/asset-form/`: `AssetFormPage.tsx`, `PhotoSlots.tsx`, `Dialogs.tsx` (nearby: Save anyway first, Cancel focused; discard: Keep editing focused), `rules.ts`, `submit.ts`, `asset-form.css` (add and edit, picker beside the form on desktop and full screen on phone, photos 1 to 3, D-081 counters, `confirm_nearby`, province / geofence / boundaries-unavailable errors, 409 conflict with Reload, LTR coordinates).
- `src/App.tsx`: three route lines (`map`, `assets/new`, `assets/:id/edit`). `src/i18n/{ar,en}.json`: 47 keys appended (merged and sorted by script; TASK-011 keys re-checked, none lost; the i18n test passes).
- `vite.config.ts`: plugin serving `/arcgis-assets` in dev and copying it into `dist` on build; Vitest `setupFiles`. `test/setup.ts`: the SDK loader never finishes under jsdom (keeps the older page tests fast and stable).
- `app/web/package.json`, `package-lock.json`: `@arcgis/core` 4.34 (this project only).
- `tools/qa/smoke_012.py`, `tools/qa/seed_perf_12.mjs`; screenshots in `docs/05-testing/evidence/p04/task-012/` (44 files).

## How to run

From `app/`: `docker compose -f docker/compose.yml up -d db`, `npm run dev:server`, `npm run dev:web`. Smoke (repo root, credentials from git-ignored `app/.env`):
`.venv/Scripts/python.exe tools/qa/smoke_012.py` (add `--perf` for the 10k run; it seeds 10,000 `PERF12-n` assets by SQL and removes them afterwards).

## Results

| Check | Result |
|---|---|
| `npm test` (app root) | PASS: shared 15, server 523, web 310 (26 files); new web tests: coords 6, rules 6, map-data 3, geolocation 4, submit 10, asset-form 19, map-page 15 |
| `npm run lint` | PASS |
| `npm run build` | PASS (`tsc` + `vite build`; chunk-size warning from the SDK only) |
| `smoke_012.py` | PASS: 143 passed, 0 failed (after review round 1) |
| 10k map (NFR-006, target <= 3 s) | PASS: clusters drawn in 2.49 / 2.01 / 1.92 s after navigation (2.39 / 1.90 / 1.78 s after the map page started), median 2.0 s; 10,025 assets, Arabic, 1366x900, headless Chromium with software WebGL (a real GPU is faster). Data in `perf-10k.json`. |

The smoke covers: clusters drawn; tool stack on the start side (RTL and LTR) and not mirroring the map; tap sizes; legend and Esc; four layer switches off; district layer on; search and status chip; asset card; empty-save errors; Arabic-Indic coordinates; latitude 95 refused; add with photo; nearby dialog (focus order, `confirm_nearby` recorded in history); Riyadh refused; geofenced user blocked outside and allowed inside, and no edit form outside; edit conflict and Reload; discard dialog; no horizontal scroll; no key or token in any request; SDK served from this app.

Defects found and fixed while testing: the form page created a stacking context that put the phone picker under the shell header (picker now rendered in a portal); `.pt` class clash with TASK-011's thumbnail style collapsed the desktop search box (renamed `.mp-pt`); `picker-pin` hook was on a zero-size element; legend button was hidden behind the phone sheet (sheet height now drives `--sh`).

## Review round 1 (Lead, 2 defects), fixed

1. Picker start view: a new asset's picker (phone and desktop) now opens on Dammam (26.42, 50.09) at city zoom 11 instead of Iran; when a location is set it still opens on it at zoom 17; if the browser already has geolocation permission it recentres on the device (zoom 15, no pin placed, no prompt). Pure function `startView()` in `src/map/coords.ts`, written test-first (2 new tests, red then green). The province polygon extent is not sent by the API, so the fixed Dammam start is used. Screenshots: `05-form-picker-start-ar-375-{light,dark}.png`; desktop form map: `05-form-empty-en-1366-*.png`.
2. Desktop map search pill: the cause was my `.pt` class colliding with TASK-011's global thumbnail style (fixed before the review as `.mp-pt`); now a smoke check asserts the pill is >= 300 px wide with its field and filter button, AR and EN 1366, light and dark (all pass). Screenshots refreshed: `06-map-{ar,en}-1366-{light,dark}.png`. The placeholder is clipped in English ("Search by asset number or n") because the 360 px panel is narrow; the full text shows in the phone pill.
3. Also: every `goTo` now ignores a rejected animation (an intermittent `reading 'animation'` console error at page teardown disappeared).

## Acceptance checklist

- [PASS] `npm test`, `npm run lint`, `npm run build`.
- [PASS] Map and form match the designs in the screenshots, subject to the deviations below; map not mirrored in RTL, chrome is.
- [PASS] 10k assets cluster within 3 s (median 2.0 s).
- [PASS] Nearby, province, geofence, conflict flows end to end against the API (smoke).
- [PASS] No API key; basemap and service layers load from the browser only (hosts: arcgis basemap and tile hosts, the BO's `geoservices1.syadtech.com`, `localhost`). SDK files from `/arcgis-assets`.
- [PASS] Bilingual / RTL (keys in both files, logical CSS, LTR coordinates and numbers), Mobile (one-handed picker: tools and Use this location in the thumb zone), Permissions (Add asset only for Data Entry and Admin; server enforces; `can_edit=false` shows Forbidden), Traceable (`confirm_nearby` appears in the history).
- [NOT DONE, Could] US-041 own districts on the picker: not built.

## Deviations and limitations

1. Map-page tests were written after the page (not strict test-first); the form tests and all pure-rule tests (coords, rules, data, geolocation, submit) were red first.
2. `map.css` defines the `--map-*` and `--ph-*` tokens because `tokens.css` is not mine.
3. Marker glyph is one default map pin for every category (the API has no icon field).
4. Clusters are a white circle with a count (Arabic-Indic digits in Arabic); no status-mix donut.
5. Desktop popup is a floating card at the bottom start of the map, not anchored to the marker.
6. Phone sheet has no height-morph animation.
7. The phone form header is the Shell's (Back plus the standard language switch); the compact EN / ع toggle exists only in the picker header. The Shell Back arrow is intercepted by a document click listener to ask about discarding (the app uses `BrowserRouter`, no `useBlocker`).
8. The location card has a "Set location on map" button and hint instead of the static map preview.
9. The Esri Attribution widget replaces the design's static scale and attribution plate (no scale bar).
10. Boundary layers ignore the service's scale ranges (`minScale` and `maxScale` set to 0) so they show at any zoom.
11. The funnel button on the map links to `/assets` (the filter page).
12. The desktop results list shows the first 100 rows, with a note (`map.list_limit`, my key).
13. `submitAsset` uses its own `fetch` (multipart); on a 401 it calls `/api/auth/me` to trigger the shared sign-in handler.
14. Smoke leaves a few `SMK-012` assets and two users (`smoke_geo`, `smoke_de`) in the dev database; the 10,000 perf assets are removed.
15. One run in several shows a single console message `[esri.Basemap] Failed to load basemap` (a transient network failure fetching the basemap style from the Esri host); it is not reproducible on demand.
16. Shared files touched: `App.tsx` (routes) and `i18n` (append only, rewritten sorted by a script), `vite.config.ts`, `package.json`. Nothing under `app/server`, `pages/assets`, `pages/history`, `pages/deleted`.
17. Nothing committed. Dev servers I started (API and web) are stopped at the end by PID; the DB container was already running.
