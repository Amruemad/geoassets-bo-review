# TASK-014a: Dashboard, import page, and polish items from TASK-011/012 reviews

| Field | Value |
|---|---|
| Phase | 04 |
| Assignee | developer (Sonnet, D-085) |
| Depends on | TASK-011, TASK-012, TASK-013 APPROVED |
| Can run in parallel with | TASK-014b (packaging; different files) |
| Status | APPROVED (Lead, 2026-12-12) |
| Time spent | start 2026-12-12 |

## Goal
Finish every remaining screen and close the gaps the Lead moved here.

## Approved inputs
- Designs `docs/02-product-design/screens/08-dashboard.html`, `09-import.html`; design-system §11–12.
- US-032 (dashboard; D-080: totals, status, category, drill-down `#status=` / `#category=`, no municipality block), US-033…US-036, US-040, US-049, US-050 (import page), US-041 (Could), US-043.
- Import API contract `docs/04-implementation/TASK-013-import-notes.md` (202 + polling). Approvals 2026-12-12 in `docs/approvals/approval-log.md` (the gap lists).

## Files you own
`app/web/**`, a new `app/server/src/modules/dashboard/*` (one `GET` route, admin only, plus tests and one register line), and in `app/server/src/modules/auth/*` only the `/me` response (add the user's districts with names for geofenced Data Entry users). Do not touch `app/docker/**`, root or server `package.json` scripts other than adding a dependency (re-read before editing; TASK-014b edits scripts).

## Expected outputs
1. Dashboard page (08) + `GET /api/dashboard` (counts exclude deleted assets; status shares; per category including 0; Arabic-Indic digits; loading/zero/error states; drill-down links to the list).
2. Import page (09): stepper Upload → Check → Report, template download, CSV + photos/ZIP pickers with the 500 MB meter, progress by polling, report with the five counts and the non-plain rows, report download, role rules (Viewer none; Data Entry geofenced messages).
3. Move the `--map-*`, `--ph-*`, `--st-ring`, `--maint-line`, `--maint-mark` tokens into `tokens.css` (light and dark) and use them; give status shapes their white ring as designed.
4. Asset details (04): small static map of the location (use the map module), keep coordinates text.
5. Outside-districts note on 04 and geofence errors on 05 name the user's districts (from `/me`).
6. Map clusters: status-mix ring (green/amber/red share) around the count as designed; keep 10k ≤ 3 s.
7. Clear the filter store on logout; shorter English search placeholder ("Search number or name").
8. US-041 (Could) only if time remains: show the geofenced user's own districts outlined on the picker.
- Tests for each item; extend the smoke scripts or add `tools/qa/smoke_014a.py` with screenshots (AR 375, EN 1366, light and dark) in `docs/05-testing/evidence/p04/task-014a/`; re-measure the 10k map time.
- Handoff `docs/handoffs/HO-014a-dev-to-lead.md` (SUBMITTED).

## Acceptance checklist
- [ ] `npm test`, `npm run lint`, `npm run build` pass.
- [ ] Dashboard and import pages match the designs; permission rules per matrix.
- [ ] Items 3–7 done (8 optional, state it).
- [ ] 10k map still ≤ 3 s.
- [ ] Bilingual/RTL · Mobile · Permissions · Traceable.
