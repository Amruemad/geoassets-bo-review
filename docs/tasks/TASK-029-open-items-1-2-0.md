# TASK-029: Open items fixed for release 1.2.0 (US-041, list status chips, design findings, blocked tests)

| Field | Value |
|---|---|
| Phase | 04 fix (then 05 retest, 06 release 1.2.0) |
| Assignee | Technical Lead (small changes to code already reviewed; no agent relaunched, D-085) |
| Depends on | TASK-028 (1.2.0 build) |
| Status | BUILT — waiting for BO retest |
| Time spent | ~3 h (of which ~1.5 h on the blocked-test harnesses) |

## Goal
BO, 2026-12-12, on the open items the Lead listed (US-041 cut, 15 blocked test cases, 2 deferred design points, list status chips single-select): "list them yes and fix those" (D-098).

## Built
- **US-041 / FR-047 (restored, reverses D-089 (1)).** `/api/auth/me` districts carry `code` and `muni_code`. `PickerMap` adds the BO district layer (D-061, layer 2) filtered to the user's own districts (`MUNICIPALITY_NAME = m AND DISTRICT_NAME = c`, integer codes only), white outline, names as labels; a new asset opens on the districts. Admins and users without districts see no layer.
- **List status chips take several statuses** (`AssetList.tsx`), as the map panel does; All clears them.
- **Design finding 1:** login theme check mark sits inside the pill (`login.css`). **Finding 11:** recent assets show the Hijri date as text under the Gregorian date (`Dashboard.tsx`, `dashboard.css`).
- **`start.ps1` / `drop.ps1`:** Docker's progress on stderr no longer stops the script when its output is redirected (Windows PowerShell 5.1).
- **QA harnesses** (`tools/qa/`): `backup_check.ps1` + `stack_seed.py` (TC-362…365), `excel_check.ps1` + `excel_http.py` (TC-239, TC-283), `blocked_browsers.py` (TC-408, 410, 414, 425, 089, 133, 136), `us041_check.py` (TC-320…322), `release_120_shots.py`.

## Acceptance checklist
- [x] Web 438/438, server 548/548; tsc and eslint clean
- [x] Tests: `picker-districts.test.ts` (where clause, injection guard), `asset-form.test.tsx` (districts passed), `me-districts.test.ts` (codes), list chips multi-select, recent Hijri
- [x] Live: US-041 AR 375 and EN 1366 with 2 districts outlined and named, admin none, 0 console errors
- [x] Bilingual and RTL: labels in the UI language; logical CSS only
- [x] Mobile: US-041 at 375 after Set location on map; recent-assets Hijri line fits
- [x] Permissions: the layer only for geofenced users; the server still enforces the geofence (unchanged)
- [x] Blocked cases run where this machine allows; results in test-results §11
- [ ] BO retest and sign-off of 1.2.0

## Review notes
Recorded as D-098. Evidence: `docs/05-testing/evidence/p05/blocked/` and `.../release-120/`.
