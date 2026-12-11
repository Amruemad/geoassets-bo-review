# HO-014a: Developer to Lead, TASK-014a (dashboard, import page, polish items)

From: Developer   To: Lead   Ref: TASK-014a
Type: Handoff   Status: SUBMITTED

Implementation notes (API, pages, tokens): `docs/04-implementation/TASK-014a-notes.md`. Nothing is committed.

## What changed

1. **Dashboard (08)** at `/dashboard`: four KPI cards, status stacked bar with legend, categories with bars (0 included), every card and row a drill-down link (`/assets#status=...`, `/assets#category=<id>`). Loading, zero (note, no error) and error (Try again) states. Admin only.
   `GET /api/dashboard` (new module `app/server/src/modules/dashboard/`, one route, one register line in `app.ts`): `{ total, by_status, categories[] }`, soft-deleted assets not counted, all categories listed, admin only (403/401/405 tested).
2. **Import (09)** at `/import`: three-step flow Upload, Check, Report; template download; CSV and photos/ZIP pickers with the 500 MB meter; upload percentage (XMLHttpRequest); progress by polling `GET /api/imports/:id`; report with the five counts, the non-plain rows (stacked on a phone, table on desktop), report download, View assets, Import another file; whole-file refusal and interrupted-upload messages; Viewer gets the no-permission page; geofenced rows come back as rejected rows naming the districts.
3. **Tokens**: `--st-ring`, `--maint-line`, `--maint-mark`, `--map-*`, `--ph-*` moved from `map.css` into `tokens.css` (light, dark, device-dark blocks) and used; status shapes draw the white ring and amber outline. Also added the chart tokens `--c1..--c4`, `--c-pat`, `--c-pat4` the dashboard needs.
4. **Asset details (04)**: small non-interactive map (`StaticMap`, 160 px, uses the map module) under the coordinates, which stay as text.
5. **Districts by name**: `user.districts` on `GET /api/auth/me` (and login) for geofenced Data Entry users; the outside-districts note on 04 and the geofence banner on 05 use it.
6. **Cluster ring**: white disc with the count and an outer ring split by status share (twelfths, white gaps, a present status never under 1/12 = 8%), sizes 44/52/60 by count; a lone asset stays its marker.
7. **Logout** clears the filter store (also when a session ends by itself); English placeholder is "Search number or name".
8. **US-041 (Could): NOT done.** There is no API that returns a district's shape for the picker, and the time went to the cluster work. Say if you want it as a follow-up.

## How to run

From `app/` (README steps 1 to 4). Port 3000 was held by another service on this machine, so I ran the API with `PORT=3100` and the web dev server with `API_TARGET=http://127.0.0.1:3100` (new optional variable in `vite.config.ts`; default unchanged). Browser smoke from the repo root:

```
.venv/Scripts/python.exe tools/qa/smoke_014a.py          # 105 checks, screenshots to docs/05-testing/evidence/p04/task-014a/
.venv/Scripts/python.exe tools/qa/smoke_014a.py --perf   # the 10,000-asset map (seeds and removes PERF12-n rows)
```

Credentials come from the git-ignored `app/.env` (`SMOKE_USERNAME`, `SMOKE_PASSWORD`); the script creates `smoke_geo`, `smoke_de` and `smoke_viewer` if missing, soft-deletes its own `SMK14` assets at the end. I stopped only the two processes I started (API PID 37956, web PID 24444).

## Test results (2026-12-12)

| Command | Result |
|---|---|
| `npm test` (from `app/`) | shared 15 passed; server 534 passed (31 files, incl. new `dashboard`, `me-districts`); web 380 passed (32 files) |
| `npm run lint` | clean |
| `npm run build` | clean (typecheck of all packages, web build) |
| `tools/qa/smoke_014a.py` | **105 passed, 0 failed**, 0 console errors; no API key or token in any request URL |
| `tools/qa/smoke_014a.py --perf` | 10k map **median 2,179 ms from map start (2,304 ms from navigation)**, runs 2,155 / 2,179 / 2,241 ms; limit 3,000 ms. Raw: `docs/05-testing/evidence/p04/task-014a/perf-10k.json` (before the ring it was about 1,900 ms; headless Chromium, software WebGL) |

Tests written first (watched fail, then green) for: tokens, status shape strokes, `/me` districts, dashboard API and page, import page, cluster rings, logout clears filters, placeholder text, district names on 04 and 05, small map on 04, stylesheet rules for the new CSS.

## Evidence

`docs/05-testing/evidence/p04/task-014a/`: `08-dashboard-{ar-375,en-1366}-{light,dark}.png`; `09-import-{start,ready,report}-*.png` (AR 375 light and dark, EN 1366 light and dark, Data Entry, admin, geofenced) and `09-import-refused-en-1366-light.png`; `04-details-map-*`, `04-outside-districts-*`, `05-geofence-*`; `06-map-clusters-{ar-375-light,en-1366-dark}.png`; `06-map-10k-ar-1366-light.png`; `perf-10k.json`; `smoke-results.json`.

## Acceptance checklist

- [x] `npm test`, `npm run lint`, `npm run build` pass.
- [x] Dashboard and import pages match the designs; permission rules per matrix (Data Entry and Viewer: no-permission page and 403 on the API for the dashboard; Viewer: no-permission page and 403 for import; checked in the smoke test).
- [x] Items 3 to 7 done; item 8 (US-041, optional) not done.
- [x] 10k map still within 3 s (2.2 s).
- [x] Bilingual and RTL (AR and EN keys identical, test-enforced; Arabic-Indic digits checked in the browser; logical CSS only, test-enforced), mobile (375 px, no horizontal scroll checked on every new page), permissions (server tests and browser), traceable (US ids in the tests and notes).

## Deviations and things to know

1. **Cluster ring is built from 91 pre-drawn rings chosen by an Arcade rule, not the SDK's pie-chart renderer.** I tried the pie-chart cluster renderer first: it also draws a lone asset as a ring and has no white disc. The final version matches the design (white disc, gaps, 8% minimum, 44/52/60 px). A cluster has no accessible name per status (the map is a canvas); status is in the chips, legend and list as before.
2. **Report reasons are the server's text.** The design composes them from keys; the server already sends the localized `reason` (and the page asks again when the language changes), so the page shows it. The refusal banner reads "The file can't be imported. {reason}" (server key text plus the reason) instead of the design's "...: {reason}", because the web test requires the web `msg.*` texts to equal the server's.
3. **Web text files** now carry all server `msg.import_*` and `msg.upload_failed` keys; the exemption in `i18n.test.ts` is removed. `msg.upload_failed` has the server's wording ("The upload did not finish. Nothing was saved. Try again.").
4. `GET /api/auth/me` change also applies to the login answer (same helper), so the page has the districts straight after login.
5. Over-500 MB selection: the page blocks Import and shows the server's `msg.import_reason_upload_too_large` (the design has no state for it).
6. Unused `Placeholder.tsx` removed (no page uses it any more). The file deletion is not staged.
7. Pre-existing, not changed: after Log out, logging in again returns to the page that was open before (the sign-in redirect keeps the old path). Harmless, but QA may notice it.
8. The dashboard shows no status segment for a status with 0 assets (design asked for a minimum 8 px segment; 0 is not a share).
9. Files outside my list that I touched: `app/web/vite.config.ts` (the `API_TARGET` line, inside `app/web/**`). I did not touch `app/docker/**`, root `package.json` or the server `package.json`.

## Team board

TB-040 posted (To: Designer, QA, Lead). Read and answered every entry addressed to Developer or All; nothing open.
