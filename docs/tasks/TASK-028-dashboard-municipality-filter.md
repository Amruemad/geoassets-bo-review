# TASK-028: Dashboard filter by one or more municipalities (CR-07, release 1.2.0)

| Field | Value |
|---|---|
| Phase | 04 change request (then 05 retest, 06 release 1.2.0) |
| Assignee | Technical Lead (small change on code the Lead already reviewed in TASK-022; no agent relaunched, D-085) |
| Depends on | TASK-022 (1.1.0 signed off, D-094) |
| Status | BUILT — waiting for BO retest |
| Time spent | ~1 h |

## Goal
BO, 2026-12-12: "new filters on the dashboard for filtering by municipality the dashboard all of it get filtered with the assets", then "we can filter on more than one" (D-096).

## Built
- Server `GET /api/dashboard?municipality=<id>,<id>…`: every figure counts only non-deleted assets inside any of the municipalities (`ST_Covers`, same test as the list); malformed → 400, unknown → zeros (`app/server/src/modules/dashboard/routes.ts`).
- Web `Dashboard.tsx`: Municipality selector at the top ("All", then "Add a municipality"), a tag per chosen municipality with remove, Clear filters; the choice is in the address `?municipality=`; the map uses `/api/assets/map?municipality=`; every drill-down link carries `&municipality=` (KPIs, donut, categories, months).
- List hash reader accepts several municipalities (`#municipality=12,13`); a list tag removes one municipality at a time.
- New text: `dash.add_municipality` ("Add a municipality" / "إضافة بلدية").

## Acceptance checklist
- [x] Server tests: one municipality, several (union, each asset once), malformed 400, unknown zeros
- [x] Web tests: add, links, tags, remove one, clear, open from the address; hash parser with several ids
- [x] Bilingual: AR/EN labels; names in the UI language; logical CSS
- [x] Mobile: selector full width under the title; tags wrap
- [x] Permissions: dashboard stays admin only (unchanged guard)
- [ ] Live check on the running build, AR 375 and EN 1366 (Lead)
- [ ] BO retest and sign-off of 1.2.0

## Review notes
Recorded as D-096 (BO request, Lead assumptions) and D-097 (review fixes shipped with it).
