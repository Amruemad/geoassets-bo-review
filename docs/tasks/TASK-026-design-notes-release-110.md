# TASK-026: Design records for release 1.1.0 (screens 01, 06, 08 and the design system)

| Field | Value |
|---|---|
| Phase | 02 (record of the 1.1.0 changes; no redesign) |
| Assignee | product-designer |
| Depends on | TASK-022 (APPROVED, BO signed off, D-094) |
| Can run in parallel with | TASK-025 (BA), TASK-027 (QA) |
| Status | APPROVED (Lead, 2026-12-15) |
| Time spent | |

## Goal
The approved designs for login (01), map (06) and dashboard (08) were superseded in release 1.1.0 by BO change requests built to the Lead's rules (D-092, D-093). Record that in the design files so Phase 02 matches the product, and add the new components to the design system. **Do not redraw the screens**; the built screenshots are the reference.

## Approved inputs
- D-091, D-092, D-093, D-094 in `docs/decisions/decision-log.md`; `docs/tasks/TASK-022-cr-map-login-dashboard.md`.
- Built screenshots: `docs/04-implementation/evidence/task-022/` (login, map, map-filters, map-popup, dash; AR 375 / AR 1366 dark / EN 1366) and `docs/05-testing/evidence/p04/task-012/06-map-cluster-list-en-1366-light.png` (cluster list popup).
- Built styles for reference (read only): `app/web/src/pages/login.css`, `app/web/src/pages/map/map-page.css`, `app/web/src/pages/dashboard/` (charts.tsx, CSS).
- Existing design files: `docs/02-product-design/screens/01-login.html`, `06-map.html`, `08-dashboard.html`, `screens/README.md`, `design-system.md`.

## Expected outputs
- In each of `01-login.html`, `06-map.html`, `08-dashboard.html`: a visible "Revision 6 — release 1.1.0 (D-091…D-093)" notes block at the top of the existing notes section, saying which parts are superseded, what the built screen does now (bullet list), and linking the built screenshots (relative paths). Keep the old design below it as history.
- `screens/README.md`: a line per screen stating revision 6 and the reason.
- `design-system.md`: a "Release 1.1.0 components" section: map filter panel (glass panel, status chips multi-select, count badge on the filter button, `aria-expanded`), anchored popup (pointer, above/below placement, phone bottom sheet), cluster list popup (title "{n} assets at this place", rows, Back to the list), split login (≥1024 split, 768–1023 centred card, phone image band, Esri credit), dashboard KPI tile, donut chart, bar list. Use the existing token names from the CSS; invent no new tokens.
- UX review of the built 1.1.0 screens against D-092 (cross-review duty): findings posted to `docs/team/team-board.md` `To: Lead, Developer` (numbered; "none" is a valid result).
- Handoff `docs/handoffs/HO-026-design-to-lead.md` (SUBMITTED).

## Acceptance checklist (Lead reviews against this)
- [ ] The three screen files and the README carry revision 6 notes with working relative image links
- [ ] Design system lists every new 1.1.0 component with tokens that exist in the CSS
- [ ] Nothing redrawn; old designs kept as history
- [ ] Bilingual and RTL considered (mirroring of panel, popup pointer, login split side)
- [ ] Mobile considered (phone sheet, login band)
- [ ] Permissions considered (Edit action only when allowed)
- [ ] UX review findings posted (or "none")

## Rules
Read the team board entries for Designer or All before starting and before submitting. Do not edit app code or other roles' files.

## Review notes
Filled in by the Lead.
