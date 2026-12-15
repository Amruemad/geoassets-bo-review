# Task-level technical specifications, correction cycle (version 2.0.0)

**Draft for Business Owner approval · 2026-12-15.** Written before any code change. Each task is one branch commit group, reviewed before the next starts. "Tests first": changed rules get their test rewritten before the code. Estimates are AI working time, rough, and are compared with measured time afterwards. Review: AI review by the Lead; human engineering review pending.

Branch for all code: `release/2.0.0`, created from `implementation` only after approval.

| Task | Summary | Depends on |
|---|---|---|
| V2-T1 | Roles and users | none |
| V2-T2 | Remove CSV import | T1 |
| V2-T3 | Country boundary replaces province, geofence and service layers | T1 |
| V2-T4 | Remove history and deleted-assets view; add logging | T1 |
| V2-T5 | Asset rules | T3 |
| V2-T6 | Categories | none |
| V2-T7 | Dashboard | T1 |
| V2-T8 | Pages to the updated design | T1–T7 |
| V2-T9 | Administrator recovery command | T1 |
| V2-T10 | Verification, documents and release 2.0.0 | all |

## V2-T1 Roles and users (~30 min)
- **Change:** `ROLE` values `admin|viewer`; `requireRole` calls; `users` service and rules; `auth/routes` (`me` and login drop districts); web `permissions.ts`, `UserForm.tsx`, `Users.tsx`.
- **Data:** migration 003 part A: convert `data_entry` to `viewer`, replace role check, drop `geofence_on`, constraint and `user_district`.
- **API contract:** role values; `geofence_on` and `districts` rejected as unknown (ignored).
- **Validation/security/exceptions:** role must be one of two (422 `msg.required` on `role`); permission matrix test for every route with `admin1`, `viewer1`, anonymous.
- **Tests:** rewrite `users`, `permissions`, `auth`, `me-districts` (delete), web `users`, `permissions`, `guard`. Done when the matrix test passes.

## V2-T2 Remove CSV import (~30 min)
- **Change:** delete `modules/imports/*`, `ImportRefusal`, import routes registration, `ImportMode` from the asset service, web `pages/import`, nav item and route; remove dependencies `csv-parse`, `iconv-lite`, `yauzl`, `exceljs`; remove messages `msg.import_*`; history action `import` not needed.
- **Data:** migration part B drops `import_job`.
- **Contract:** the import endpoints return 404.
- **Tests:** delete `imports-*` (6 server), web `import`; keep all asset tests. Done when lint, build and tests pass and `npm ls` shows no removed library.

## V2-T3 Country boundary (~60 min)
- **Change:** replace `boundaries/*` with a small module: `loadCountry(file)`, `isInsideKingdom(db, lng, lat)`, `boundaryLoaded(db)`; remove `place.ts` geofence branch, `checkPlace` becomes the Kingdom check; remove `routes` for boundaries; remove `/api/boundaries*` registrations; web: remove `AssetMap` service layers, `resilience.ts` boundary loader, `PickerMap` districts, `districts.ts`, layer switches, filter fields for district and municipality.
- **Data:** migration part C keeps `boundary` with only `layer='country'`; delete other rows.
- **Source:** chosen as in project specification section 5; file, licence and accuracy test committed under `app/data/boundary/`. Downloading the file needs the Business Owner's approval first.
- **Exceptions:** boundary missing → 503 `msg.boundaries_unavailable`; outside → 422 `msg.outside_country` (field `location`).
- **Tests:** new tests with a fixture polygon and 30 recorded points; border point accepted; swapped coordinates refused. Delete `boundaries-*` and `picker-districts`. Done when the 30-point test passes.

## V2-T4 Remove history and deleted view; add logging (~45 min)
- **Change:** delete `modules/history`, `recordHistory` calls (create, edit, delete); remove `listDeleted`, restore, deleted route and view; asset details of a deleted asset return 404 for everyone; web pages `history`, `deleted`, nav items, links; enable the Fastify JSON logger with redaction; add security log events (project specification section 7).
- **Data:** migration part D drops `asset_history`; simplify grants.
- **Tests:** delete `history-role` and web `history`, `deleted`; add a logging test (events present, no password or session id in output; existing `no-secrets-in-logs` kept).
- **Done when:** tests pass and a manual login failure produces one security log line.

## V2-T5 Asset rules (~45 min)
- **Change:** `NAME_MAX` 100 (server, web rules, validation); photo count 1 and 5 MB (`MAX_PHOTO_BYTES`, `PHOTO_MAX`, `checkPhotos`, upload limits, photo slots); fixed nearby radius 10 m (constant, remove category lookup); date display DD/MM/YYYY and no Hijri in `format.ts`; remove Created by and Last edited by from views; date filter semantics (single bound allowed).
- **Data:** migration part E: `asset_photo.position` check =1 (existing extra photos removed in the migration, documented).
- **Tests:** rewrite `assets-create`, `assets-edit`, `asset-form-rules`, `assetDates`, `format`, `asset-form`; add boundary tests: name 100 and 101, photo 5 MB and 5 MB + 1, nearby at 10.00 m and 10.01 m, edit excludes itself, date range one bound.
- **Done when:** all of these pass.

## V2-T6 Categories (~30 min)
- **Change:** remove `nearby_distance_m` from service, rules, routes, view, web form; new unique indexes; messages.
- **Data:** migration part F: drop column; replace indexes. Duplicate names that would break the new index are reported and fixed by the migration with a numbered suffix (documented).
- **Tests:** rewrite `categories` (server and web); add `Trees`/` trees ` and Arabic-as-typed cases. Delete `arabic-sql` test of uniqueness; keep the search-normalization test.
- **Done when:** the cases of US-029 AC4, AC9 pass.

## V2-T7 Dashboard (~20 min)
- **Change:** server query returns three figures; viewer allowed; web Dashboard keeps total, status donut and category bars only; remove chart code no longer used.
- **Tests:** rewrite server and web `dashboard`, `chartMath` as needed. Done when viewer gets 200 and the response has exactly `total`, `by_status`, `categories`.

## V2-T8 Pages to the updated design (~45 min)
- **Change:** align pages with the updated screens (TASK-032): navigation per role, list, details, form, map popup, categories, dashboard, users; i18n keys removed from `ar.json` and `en.json` (key parity test).
- **Check:** Playwright screenshots of every page in Arabic 375 px, English 1366 px, light and dark; Designer review.
- **Done when:** key parity, styles and page tests pass and screenshots are reviewed.

## V2-T9 Administrator recovery command (~20 min)
- **Change:** CLI `reset-admin` in `cli/`, using the existing password rules and hashing; clears `login_throttle` and sessions for that user; logs one security line; documented in the install guide.
- **Exceptions:** unknown or non-admin username → exit code 1 with a message.
- **Tests:** CLI test against the test database. Done when a locked admin can log in after the command.

## V2-T10 Verification, documents, release (~60 min)
- **Change:** re-map test cases and mark retired ones; run all automated tests; run the end-to-end and permission checks; performance run with the documented conditions and 10,000 assets; update user guides (Arabic, English), install guides, release notes and glossary for 2.0.0; version 2.0.0; QA report and BO acceptance.
- **Done when:** QA report has no open P1 defect, the test conditions are recorded and the Business Owner accepts.

## Total
About 6.5 hours of AI working time, plus review by the Business Owner and a human engineer. To be compared with measured time in the final report.
