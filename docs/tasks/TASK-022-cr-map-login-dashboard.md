# TASK-022: Release 1.1.0 change requests: map filters, asset popup, login, dashboard

| Field | Value |
|---|---|
| Phase | 04 (change after 1.0.0 sign-off) |
| Assignee | developer (Sonnet, D-085) |
| Depends on | D-091 (BO change requests), D-092 (Lead design rules) |
| Status | SIGNED OFF by the BO (D-094, 2026-12-15); BO retest follow-ups DEF-005 and D-093 included |
| Time spent | agent ~37 min; Lead brief + review ~25 min |

## Goal
Build CR-01…CR-05 to a polished, modern standard (BO: "innovate and do the best"), in Arabic RTL and English LTR, light and dark, phone and desktop, without breaking anything that was accepted.

## Read first
D-091, D-092 in `docs/decisions/decision-log.md`; `docs/02-product-design/design-system.md` (tokens, Jade palette, Liquid Glass, Phosphor icons, IBM Plex Sans Arabic); skills `bilingual-rtl`, `role-permissions`, `frontend-design`. Current code: `app/web/src/pages/map/MapPage.tsx`, `map/AssetMap.tsx`, `pages/assets/FilterFields.tsx`, `pages/assets/filterStore.ts`, `pages/Login.tsx`, `pages/dashboard/Dashboard.tsx`, `app/server/src/modules/dashboard/routes.ts`.

## CR-01 + CR-02: filters on the map
- Today the map's filter button is a `<Link to="/assets">` (`MapPage.tsx` ~line 183) and the status chips are always visible. Change:
  - The filter button (`data-test="filter-button"`) is a toggle button with `aria-expanded` and the active-filter count badge. It opens a filter panel **on the map** and closes it on a second press, on Esc, and on the panel's close button.
  - The panel holds: status (the three statuses as multi-select chips with their icons; "All" clears), then the same fields as `FilterFields` (category, district, municipality, dates), **Clear filters**, and a live "{n} assets" count. Filters stay shared with the asset list (`useFilters`), and the map updates live as choices change.
  - The status chips row is no longer shown outside the panel.
  - Desktop: a glass panel under the search pill, same width, scrolls inside if tall. Phone: opens as a full-width sheet section above the bottom sheet. Keep keyboard focus order and focus return to the button on close.

## CR-03: asset popup on the map
- Selecting a single asset marker (not a cluster; clusters keep zooming in) opens a popup **anchored on the asset** with a pointer, and it follows the map when panned/zoomed (ArcGIS `view.popup` with custom content built from your own DOM/React, or your own anchored element using `view.toScreen` and a watch; your choice, keep it simple and themed with the tokens).
- Content: photo thumbnail (first photo, tap opens details), asset number, name (as text, never HTML), category, status (icon + label), district, municipality, registration date (Hijri + Gregorian per the app's date helper), coordinates, last edited by/on. Actions: **View details**, **Edit** (only if the role and geofence allow, same rule as details), **Zoom to**. Close button and Esc.
- If the details API lacks district/municipality names, add them server-side (point-in-polygon on `boundary`, as `place.ts` does), with a test.
- Phone (< 768 px): keep the bottom-sheet card, with the same fields.
- Keep `data-test="popup"` on the popup root (QA scripts use it).

## CR-04: login
- ≥ 1024 px: split screen. Start side (right in Arabic, left in English) ~42%: the form card (existing fields, language switch, theme switch, messages, unchanged behaviour). End side ~58%, full height: a hero image with a soft Jade gradient overlay, the logo, the app name and a one-line tagline in the current language (add keys to `ar.json`/`en.json`), and a small "Imagery © Esri" credit.
- 768–1023 px: the image fills the page, the card centred over it. < 768 px: form only, with a short image band at the top.
- Image: render it yourself with Playwright from the app's own satellite basemap (hybrid) over the Eastern Province coast (Dammam / Khobar corniche area), 2400 px wide, saved as `app/web/src/assets/login-hero.webp` (≤ 350 KB) plus a ≤ 120 KB 1200 px version via `srcset`. No downloaded stock images. Show **no** asset data on this public page.
- Both themes; the image stays the same, the overlay follows the theme.

## CR-05: dashboard (Esri ArcGIS Dashboards style)
- Server: extend `GET /api/dashboard` (admin only, deleted assets never counted) with `by_municipality` (top 10 by count, names AR/EN, via spatial join to municipality boundaries), `monthly` (registrations per month, last 12 months, zero-filled), `added_30d`, and `recent` (last 5 assets: id, number, name, category, status, created_at). Tests for each.
- Web layout: a dense, panel-based grid like ArcGIS Dashboards: each panel a card with a small title bar.
  1. KPI indicator tiles: Total assets, Good condition, Needs maintenance, Out of service (count + share %), Added in last 30 days.
  2. **Status donut chart** (replaces the bar): three status colours, centre total, legend with counts and %. Hover/focus shows value; clicking a slice or legend item opens the list filtered by that status.
  3. Map panel: all assets coloured by status (reuse `AssetMap` or `StaticMap` read-only, clusters on), clicking opens the map page.
  4. Assets by category: horizontal bar chart, sorted, values labelled, click → filtered list.
  5. Top 10 municipalities: horizontal bar chart, click → filtered list.
  6. Registrations per month: column chart, 12 months, month names per language (Hijri month label under Gregorian in Arabic, like the app's dates).
  7. Recent assets: list of 5 with status icon, number, name, date; click → details.
- Charts: plain SVG React components, accessible (`role="img"` + `aria-label` with the figures, keyboard focus on clickable parts), RTL-aware (bars grow from the start side), Arabic-Indic digits in Arabic. No new chart library.
- Grid: desktop 1366 = 12-column panels; tablet 2 columns; phone 1 column. Light and dark. Empty and error states as today (`state-empty`, `state-error`).

## Quality rules
- Every new or changed text in both `ar.json` and `en.json`; no hard-coded strings.
- Permissions unchanged: dashboard admin only; popup actions follow the role and geofence.
- Update unit tests and add tests for the new behaviour; `npm test`, lint and build clean.
- Update QA scripts that relied on the old behaviour (`tools/qa/smoke_012.py` filter link and chips, `smoke_014a.py` dashboard) and run `smoke_010`, `smoke_012`, `smoke_014a`: 0 failures, 0 console errors.
- Screenshots of each changed screen at AR 375 light, AR 1366 dark, EN 1366 light into `docs/04-implementation/evidence/task-022/` (map with filter panel open, popup, login, dashboard).
- Start your own dev servers (API: `PORT=3100 npm start` in `app/server`; web: `API_TARGET=http://127.0.0.1:3100 npm run dev` in `app/web`); stop only those PIDs at the end. Dev DB `geoassets-db-1` on 5433 is shared; do not touch other containers. If you seed data for screenshots, use the existing smoke helpers and soft-delete what you add.
- Commit nothing. Handoff `docs/handoffs/HO-022-dev-to-lead.md` (SUBMITTED) with: what changed per CR, files, tests, screenshots, anything you decided.

## Acceptance checklist
- [ ] CR-01: filter button opens/closes an on-map panel; no navigation; count badge; Esc and focus return.
- [ ] CR-02: status chips only inside the panel; multi-select; shared with the list.
- [ ] CR-03: anchored popup with all listed fields and role-aware actions; phone sheet has the same fields.
- [ ] CR-04: split-screen login at desktop, centred at tablet, image band on phone; both themes; image rendered locally with credit.
- [ ] CR-05: all seven dashboard panels, status donut, clickable charts, new API fields tested.
- [ ] AR RTL + EN LTR, light + dark, 375 and 1366 screenshots; tests, lint, build, three smoke scripts clean.
