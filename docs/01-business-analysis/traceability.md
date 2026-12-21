# GeoAssets — Traceability (Revision 6 / Release 2.0.0)

Updated 2026-12-21 for Release 2.0.0 (`TASK-034-T11`). Verified by `npm run traceability` (`tools/qa/traceability_check.mjs`, output saved in `docs/05-testing/evidence/traceability-2.0.0.txt`).

| Story | Requirement | Acceptance criteria | V2.0.0 primary test cases | Automated test mapping |
|---|---|---:|---|---|
| US-001 · Log in | R-01 | 11 | TC-001…TC-011, TC-539 | `auth.test.ts`, `login.test.tsx`, `logging.test.ts` |
| US-002 · Log out | R-01 | 3 | TC-012…TC-014 | `auth.test.ts`, `account.test.tsx` |
| US-003 · Permissions are enforced on the server | R-01 | 9 | TC-015…TC-024, TC-535 | `permission-matrix.test.ts`, `permissions.test.ts`, `guard.test.tsx` |
| US-004 · Create a user account | R-01 | 7 | TC-025…TC-033 | `users.test.ts`, `users.test.tsx` |
| US-005 · Change a user's role | R-01 | 2 | TC-034…TC-038 | `users.test.ts`, `users.test.tsx` |
| US-006 · Reset a user's password | R-01 | 4 | TC-039…TC-043, TC-534 | `users.test.ts`, `reset-admin.test.ts` |
| US-007 · Deactivate and reactivate a user | R-01 | 6 | TC-044…TC-050 | `users.test.ts`, `users.test.tsx` |
| US-008 · Lock a username after repeated failed logins | R-02 | 5 | TC-051…TC-055, TC-534 | `auth.test.ts`, `login.test.tsx`, `logging.test.ts` |
| US-009 · Add an asset | R-04 | 11 | TC-056…TC-064, TC-524, TC-527, TC-528 | `assets-create.test.ts`, `asset-form.test.tsx` |
| US-010 · Set the asset location on the map or by coordinates | R-03 | 8 | TC-065…TC-067, TC-446…TC-455 | `assets-create.test.ts`, `map-coords.test.ts`, `asset-form.test.tsx` |
| US-011 · Reject a location outside Saudi Arabia | R-05 | 5 | TC-068…TC-074, TC-519, TC-520 | `country-boundary.test.ts`, `assets-create.test.ts` |
| US-012 · Attach one optional photo | R-06 | 8 | TC-075…TC-081, TC-525, TC-526, TC-529 | `assets-create.test.ts`, `photos-sweep.test.ts`, `migration-007-contract.test.ts` |
| US-013 · Warn about a nearby asset of the same category | R-07 | 13 | TC-082…TC-097, TC-521…TC-523 | `assets-create.test.ts`, `assets-edit.test.ts`, `asset-form.test.tsx` |
| US-014 · Edit an asset | R-04 | 9 | TC-098…TC-107 | `assets-edit.test.ts`, `asset-form.test.tsx` |
| US-015 · Delete an asset (soft delete) | R-08 | 7 | TC-108…TC-114 | `assets-access.test.ts`, `assetDetails.test.tsx` |
| US-016 · Use my current location | R-11 | 5 | TC-542, TC-446…TC-455 | `geolocation.test.ts` |
| US-017 · Register an asset in the field on a phone | R-03 | 6 | TC-115…TC-119, TC-543 | `asset-form.test.tsx` (automated) + **physical-phone check PENDING** |
| US-018 · Browse the asset list | R-09 | 5 | TC-120…TC-126 | `assets-list.test.ts`, `assetList.test.tsx` |
| US-019 · Search by asset number or name | R-09 | 9 | TC-127…TC-135 | `assets-list.test.ts`, `arabic-sql.test.ts`, `assetList.test.tsx` |
| US-020 · Filter by category and status | R-09 | 6 | TC-136…TC-141, TC-537 | `assets-list.test.ts`, `assetList.test.tsx`, `filters.test.ts` |
| US-022 · Filter by registration date | R-09 | 5 | TC-151…TC-155, TC-540 | `assets-list.test.ts`, `assetList.test.tsx` |
| US-023 · View an asset's details | R-09 | 5 | TC-156…TC-160, TC-541 | `assets-access.test.ts`, `assetDetails.test.tsx` |
| US-024 · See all assets on the map by status | R-10 | 8 | TC-161…TC-164, TC-545 | `map-page.test.tsx`, `asset-map-basemap.test.tsx`, `map-cluster.test.ts` |
| US-025 · See an asset's data by selecting it on the map | R-10 | 14 | TC-165…TC-169, TC-545 | `map-page.test.tsx`, `release-121-defects.test.ts` *(no literal `US-025` tag in test)* |
| US-026 · Search and filter on the map | R-10 | 13 | TC-170…TC-174, TC-538 | `map-page.test.tsx`, `filters.test.ts` |
| US-028 · View the categories | R-12 | 3 | TC-180…TC-183 | `categories.test.ts`, `categories.test.tsx` |
| US-029 · Add a category | R-12 | 6 | TC-184…TC-190, TC-532, TC-533 | `categories.test.ts`, `migration-006-categories.test.ts`, `categories-duplicates.test.ts` |
| US-030 · Edit a category | R-12 | 2 | TC-191…TC-196 | `categories.test.ts`, `categories.test.tsx` |
| US-031 · Delete an unused category | R-12 | 4 | TC-197…TC-201 | `categories.test.ts`, `categories.test.tsx` |
| US-032 · View the dashboard | R-13 | 10 | TC-202…TC-207, TC-536 | `dashboard.test.ts`, `dashboard.test.tsx`, `chartMath.test.ts` |
| US-046 · Switch between Arabic and English | R-14 | 7 | TC-305…TC-310 | `i18n.test.ts`, `account.test.tsx`, `auth.test.ts` *(no literal `US-046` tag in test)* |
| US-047 · Show numbers in the digits of the chosen language | R-14 | 4 | TC-311…TC-314 | `digits.test.ts`, `format.test.ts` |
| US-048 · Show dates in the Gregorian calendar | R-15 | 2 | TC-315…TC-318, TC-541 | `format.test.ts`, `assetDates.test.ts`, `assets-list.test.ts` *(no literal `US-048` tag in test)* |
| US-052 · Choose a light or dark theme | optional (N-05 note) | 0 | TC-422…TC-439 | `theme.test.ts`, `tokens.test.ts` |
