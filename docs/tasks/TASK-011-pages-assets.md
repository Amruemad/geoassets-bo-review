# TASK-011: Pages 2 — asset list, search and filters, asset details, change history, deleted assets

| Field | Value |
|---|---|
| Phase | 04 |
| Assignee | developer (Sonnet, D-085) |
| Depends on | TASK-009, TASK-010 APPROVED |
| Can run in parallel with | TASK-012 (map and form pages; different files) |
| Status | APPROVED (Lead, 2026-12-12) |
| Time spent | start 2026-12-11 |

## Goal
Build screens 03, 04, 11 and 12 on the TASK-010 shell against the TASK-009 API.

## Approved inputs
- Designs: `docs/02-product-design/screens/03-asset-list.html`, `04-asset-details.html`, `11-deleted-assets.html`, `12-change-history.html`; `design-system.md` §11–12; `screens/README.md`.
- Stories US-018…US-023, US-043…US-045, US-047, US-048; D-077 (filter chips names only), D-080 (restore on 04 and 11 with one dialog text; drill-down hashes `#status=` / `#category=` read on load), D-081, D-084 (`state-*` hooks; confirm actions are buttons, not links).
- API contract: `docs/04-implementation/TASK-009-assets-notes.md`. Shell, i18n, format, permissions: `app/web/src` from TASK-010 (reuse its components; do not restyle the shell).

## Files you own
New folders `app/web/src/pages/assets/` (list, details), `pages/history/`, `pages/deleted/`, their tests; route lines in the router file and new keys in `i18n/{ar,en}.json` (append only; re-read just before editing — TASK-012 edits the same two files). Do not touch `src/map/**`, `pages/map/**`, `pages/asset-form/**`, or `app/server/**`.

## Expected outputs
- 03: phone dense rows / desktop table, search (Arabic-Indic digits), status chips (single choice, synced with the filter sheet), filter sheet/panel (category, status, district, municipality, date range with Hijri under each date), paging 25, totals, all states (loading, empty, no results, error, boundaries unavailable). Filters are shared with the map through one small store or URL params so switching Map/Assets keeps them (US-020 AC4).
- 04: photos (viewer), status shape + label, small static map or location text, Hijri + Gregorian dates, Edit (links to the form route TASK-012 builds), History (admin), Delete / Restore dialogs (Cancel focused), toasts, Data Entry outside own districts sees no Edit + note, not-found.
- 11 and 12 as designed (admin only).
- Same `data-test` hooks as the designs.
- Vitest tests for list state, filters, dialogs and role visibility; Playwright smoke `tools/qa/smoke_011.py` against the running app (seed a few assets through the API) with screenshots at AR 375 and EN 1366, light and dark, into `docs/05-testing/evidence/p04/task-011/`.
- Handoff `docs/handoffs/HO-011-dev-to-lead.md` (SUBMITTED).

## Acceptance checklist
- [ ] `npm test`, `npm run lint`, `npm run build` pass in `app/`.
- [ ] Screens match the approved designs (screenshots).
- [ ] Role rules per the matrix (history and deleted admin-only; Viewer sees no Edit/Delete).
- [ ] User text rendered as text; digits and dates per US-047/US-048.
- [ ] Bilingual/RTL · Mobile · Permissions · Traceable.
