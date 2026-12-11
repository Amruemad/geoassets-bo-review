# TASK-012: Pages 3 — map (clusters, service layers, legend, popup, filters) and add/edit asset with the location picker

| Field | Value |
|---|---|
| Phase | 04 |
| Assignee | developer (Sonnet, D-085) |
| Depends on | TASK-009, TASK-010 APPROVED |
| Can run in parallel with | TASK-011 (list/details pages; different files) |
| Status | APPROVED (Lead, 2026-12-12) |
| Time spent | start 2026-12-11 |

## Goal
Build screens 06 (map) and 05 (add/edit asset) with `@arcgis/core`, against the TASK-009 API.

## Approved inputs
- Designs: `docs/02-product-design/screens/06-map.html`, `05-asset-form.html`; `design-system.md` §11–12.
- Stories US-009…US-017, US-024…US-027, US-038, US-039, US-041 (Could), US-046; architecture §8 map design; D-051 (clusters, 10k), D-059 (hybrid base map, no key), D-061 (live service layers 14, 0, 1, 2 from `https://geoservices1.syadtech.com/arcgis/rest/services/eastern_maps/MAPVIEWR_PUBLIC/MapServer`), D-066 (`@arcgis/core` from npm, assets served by the app), D-077 (layers panel separate from a tiny legend button; tools 38 px), D-078, D-079 (fixed centre pin, Use my location with accuracy, tap-to-recentre, typed coordinates), D-081 (counter, no hard maxlength, compact language toggle on the phone form header), D-084.
- API contract: `docs/04-implementation/TASK-009-assets-notes.md` (`confirm_nearby`, `version`, `keep_photos`, 409 nearby list, 503 boundaries). TASK-010 shell and components.

## Files you own
`app/web/src/map/**`, `app/web/src/pages/map/**`, `app/web/src/pages/asset-form/**`, their tests, the `@arcgis/core` dependency and its Vite config; route lines in the router file and new keys in `i18n/{ar,en}.json` (append only; re-read just before editing — TASK-011 edits the same two files). Do not touch `pages/assets/**`, `pages/history/**`, `pages/deleted/**`, or `app/server/**`.

## Expected outputs
- 06: map fills the screen; clustered asset layer from `GET /assets/map` (status by shape + colour, D-078); the four boundary switches in the layers panel, all off at start; tiny legend button + card; popup/asset card with View details; search and status chips drive the map with the same filter store TASK-011 uses (agree on it through the board: TASK-011 owns the store file, you import it); phone peek sheet with Add asset (Data Entry/Admin).
- 05: add and edit with the D-079 picker (phone full-screen picker; desktop map beside the form), photos 1–3 (camera or gallery), nearby dialog (Save anyway first, Cancel focused) sending `confirm_nearby`, province / geofence / boundaries-unavailable errors, conflict 409 with Reload, discard dialog, counters (D-081), coordinates LTR with Arabic-Indic digits accepted.
- US-041 (Could): show the user's own districts on the picker map only if time allows; say so in the handoff.
- Vitest tests for the form rules and dialogs (mock the map module); Playwright smoke `tools/qa/smoke_012.py` against the running app with screenshots at AR 375 and EN 1366, light and dark, into `docs/05-testing/evidence/p04/task-012/`, and a timing of the map with 10,000 seeded assets (clusters visible, target ≤ 3 s, NFR-006).
- Handoff `docs/handoffs/HO-012-dev-to-lead.md` (SUBMITTED).

## Acceptance checklist
- [ ] `npm test`, `npm run lint`, `npm run build` pass in `app/`.
- [ ] Map and form match the approved designs (screenshots); map mirrors nothing in RTL except the UI chrome.
- [ ] 10k assets cluster within 3 s (timing reported).
- [ ] Nearby, province, geofence and conflict flows work end to end against the API.
- [ ] No API key; basemap and service layers load from the browser only.
- [ ] Bilingual/RTL · Mobile (one-handed picker) · Permissions · Traceable.
