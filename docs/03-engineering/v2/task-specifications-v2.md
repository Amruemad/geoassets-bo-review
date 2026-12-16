# Task-level technical specifications, correction cycle (version 2.0.0)

**Revision 3 · 2026-12-16 · BO approved revision 2 (D-107); his four points applied; corrections 1–8 applied.** Written before any code change. Each task is one branch commit group, reviewed before the next starts. "Tests first": changed rules get their test rewritten before the code. Estimates are AI working time, rough, and are compared with measured time afterwards. Review: AI review by the Lead; human engineering review pending.

Branch for all code: `release/2.0.0`, created from `implementation` only after approval.

Rule: **code first, schema last** (correction 2). No column, table, index or component is dropped before V2-T10, and V2-T10 first proves by search that nothing references it.

| Task | Summary | Depends on |
|---|---|---|
| V2-T0 | Safety net (backup, restore drill), version and dependency check, Node 24 | none |
| V2-T1 | Roles and users (expand) | T0 |
| V2-T2 | Remove CSV import code | T1 |
| V2-T3 | Country boundary: select, verify, load, use | T1 |
| V2-T4 | Remove history and deleted-assets code; add logging | T1 |
| V2-T5 | Asset rules: fixed 10 m, one photo, idempotent create, photo consistency | T3 |
| V2-T6 | Categories: remove the distance field from code | T5 |
| V2-T7 | Dashboard | T1 |
| V2-T8 | Pages to the updated design | T1–T7 |
| V2-T9 | Administrator recovery command | T1 |
| V2-T10 | Contract migration: drop what no code uses | T2–T9 |
| V2-T11 | Verification, regression, documents, release 2.0.0 | all |

Parallel work (selective): T2 and T4 and T7 and T9 touch different files and may run as parallel agents after T1 (each in its own branch, merged by the Lead in order, with the full test suite re-run after each merge). T3, T5, T6 are sequential because they share the asset service, the boundary module and the category service. Reviews and merge stay with the Lead.

## V2-T0 Safety net, versions, dependencies (~40 min)
- **Backup and restore (correction 1):** scripts `npm run backup` and `npm run restore -- <folder>` for database and photos with checksums; the restore drill into a scratch database; `docs/06-release/restore-runbook.md`; a recorded drill on a copy of release 1.2.1 data. **No migration that deletes or converts data runs before this task passes.**
- **Versions:** switch the runtime and Docker image to Node 24 LTS; run the whole suite; run `npm audit`; fix high or critical findings or record why not; record Esri's lifecycle date for the ArcGIS SDK 4.34; record the checked dates in `docs/03-engineering/v2/version-check.md`.
- **Done when:** restore drill passes, all existing tests pass on Node 24, version check file exists.

## V2-T1 Roles and users (~30 min)
- **Change:** `ROLE` values `admin|viewer`; `requireRole` calls; `users` service and rules; `auth/routes` (`me` and login drop districts); web `permissions.ts`, `UserForm.tsx`, `Users.tsx`.
- **Data (expand, after the T0 backup):** migration 003A converts `data_entry` users to `viewer` (listed in the migration log), replaces the role check so it accepts `admin` and `viewer`, and adds `must_change_password`. `geofence_on` and `user_district` **stay** until V2-T10; the code just stops reading them.
- **API contract:** role values; `geofence_on` and `districts` rejected as unknown (ignored).
- **Validation/security/exceptions:** role must be one of two (422 `msg.required` on `role`); permission matrix test for every route with `admin1`, `viewer1`, anonymous.
- **Tests:** rewrite `users`, `permissions`, `auth`, `me-districts` (delete), web `users`, `permissions`, `guard`. Done when the matrix test passes.

## V2-T2 Remove CSV import (~30 min)
- **Change:** delete `modules/imports/*`, `ImportRefusal`, import routes registration, `ImportMode` from the asset service, web `pages/import`, nav item and route; remove dependencies `csv-parse`, `iconv-lite`, `yauzl`, `exceljs`; remove messages `msg.import_*`; history action `import` not needed.
- **Data:** none now; `import_job` is dropped in V2-T10.
- **Contract:** the import endpoints return 404.
- **Tests:** delete `imports-*` (6 server), web `import`; keep all asset tests. Done when lint, build and tests pass and `npm ls` shows no removed library.

## V2-T3 Country boundary (~45 min)
- **Source (simplified, BO 2026-12-16):** one suitable public source with its licence recorded, a validity check, and an automated test with a representative set of about 40 points (cities, near-border inside and outside, coast and island, open sea, swapped coordinates), as in project specification section 5. Output: `docs/03-engineering/v2/boundary-selection.md` (about one page) and the file with its licence under `app/data/boundary/`.
- **Change:** new module `country`: `loadCountry(file)`, `isInsideKingdom(db, lng, lat)`, `boundaryLoaded(db)`; `checkPlace` becomes the Kingdom check; stop calling the old geofence and layer code. The old `boundaries/*` code and tables are removed in V2-T10 after nothing calls them. Web: remove `AssetMap` service layers, boundary loader in `resilience.ts`, `PickerMap` districts, `districts.ts`, layer switches, district and municipality filter fields.
- **Data (expand):** a `country` row in `boundary`; old rows stay until V2-T10.
- **Exceptions:** boundary missing → 503 `msg.boundaries_unavailable`; outside → 422 `msg.outside_saudi` (field `location`).
- **Done when** the representative test passes with every expectation met, and the source, date, hash and licence are recorded.

## V2-T4 Remove history and deleted view; add logging (~45 min)
- **Change:** delete `modules/history`, `recordHistory` calls (create, edit, delete); remove `listDeleted`, restore, deleted route and view; asset details of a deleted asset return 404 for everyone; web pages `history`, `deleted`, nav items, links; enable the Fastify JSON logger with redaction; add security log events (project specification section 7).
- **Data:** none now; `asset_history` is dropped and grants simplified in V2-T10.
- **Tests:** delete `history-role` and web `history`, `deleted`; add a logging test (events present, no password or session id in output; existing `no-secrets-in-logs` kept).
- **Done when:** tests pass and a manual login failure produces one security log line.

## V2-T5 Asset rules (~75 min)
- **Change:** `NAME_MAX` 100; photo count 1 and 5 MB (`MAX_PHOTO_BYTES`, `PHOTO_MAX`, `checkPhotos`, upload limits, photo slot); **fixed nearby radius 10 m as a constant, no category lookup** (this removes the last use of the category distance, a precondition for V2-T6 and V2-T10); date display DD/MM/YYYY and no Hijri in `format.ts`; Created by and Last edited by removed from views; date filter with a single bound allowed.
- **Duplicate-safe create (correction 4):** `request_id` accepted on create (`uuid`, required from the new web form, optional for old clients), unique per user; repeat returns the existing asset; the nearby-confirmation request runs all checks again.
- **Photo consistency (correction 3):** unique new file name written before the commit; old file deleted only after the commit; recovery sweep; failure paths as in feature F2.
- **Data (expand):** migration 003B adds `asset.request_id` with a unique index (user, request_id). Extra photos (position greater than 1) are only removed in V2-T10.
- **Tests:** rewrite `assets-create`, `assets-edit`, `asset-form-rules`, `assetDates`, `format`, `asset-form`. New: name 100 and 101; photo 5 MB and 5 MB + 1; nearby at 10.00 m and 10.01 m; edit excludes itself; date range one bound; **same create sent five times creates one asset**; response lost then retried; confirmation after permission removed gives 403; confirmation after another asset appeared asks again; photo: failure inside the transaction leaves no new file and the old photo intact; replacement keeps the old file until the commit; failed delete is logged and swept; a process stop between the file write and the commit leaves the old photo valid and the unused file is swept; the sweep never removes a file younger than one hour or one that a row references, and reports missing files.
- **Done when** all pass and no unreferenced file older than one hour remains after the sweep.

## V2-T6 Categories (~30 min)
- **Change:** remove `nearby_distance_m` from service, rules, routes, view, web form; new unique indexes; messages.
- **Data (expand):** migration 003C adds the new unique indexes **only if the duplicate check finds nothing**. The check runs first as a read-only report (in T0 and again before the migration) listing every pair of categories whose names collide under the new rules (English ignoring case and spaces; Arabic trimmed). **If any exist, the migration stops without changing anything, the report is shown to the administrator and the Business Owner, and a person corrects the names.** No category is ever renamed automatically or silently. The column `nearby_distance_m` is dropped in V2-T10, not here.
- **Precondition:** V2-T5 is done, so no code reads the column. A search for `nearby_distance_m` must show only the migration and tests of the old behaviour.
- **Tests:** rewrite `categories` (server and web); add `Trees`/` trees ` and Arabic-as-typed cases. Delete `arabic-sql` test of uniqueness; keep the search-normalization test.
- **Done when:** the cases of US-029 AC4, AC9 pass.

## V2-T7 Dashboard (~20 min)
- **Change:** server query returns three figures; viewer allowed; web Dashboard keeps total, status donut and category bars only; remove chart code no longer used.
- **Tests:** rewrite server and web `dashboard`, `chartMath` as needed. Done when viewer gets 200 and the response has exactly `total`, `by_status`, `categories`.

## V2-T8 Pages to the updated design (~45 min)
- **Change:** align pages with the updated screens (TASK-032): navigation per role, list, details, form, map popup, categories, dashboard, users; i18n keys removed from `ar.json` and `en.json` (key parity test).
- **Status chips (Q-083, BO 2026-12-16):** the list and map filters keep multi-select (OR within a filter, US-020 AC2); redraw screen 03 chips as multi-select first, then align page, test cases and tests.
- **Check:** Playwright screenshots of every page in Arabic 375 px, English 1366 px, light and dark; Designer review.
- **Done when:** key parity, styles and page tests pass and screenshots are reviewed.

## V2-T9 Administrator recovery command (~20 min)
- **Change:** CLI `reset-admin` in `cli/`, using the existing password rules and hashing; clears `login_throttle` and sessions for that user; logs one security line; documented in the install guide.
- **Exceptions:** unknown or non-admin username → exit code 1 with a message.
- **Tests:** CLI test against the test database. Done when a locked admin can log in after the command.

## V2-T10 Contract migration (~30 min)
- **Precondition (correction 2):** a search over `app/`, SQL, tests and docs for each item below shows no use. The result is saved in `docs/04-implementation/v2-drop-check.md`. The T0 backup is repeated and the restore drill run again before this migration.
- **Drops (migration 004, one transaction):** columns `app_user.geofence_on`, `category.nearby_distance_m`; tables `user_district`, `asset_history`, `import_job`; boundary rows of the old layers; extra photos with position greater than 1 (their files are removed after commit and listed); old indexes; grants simplified; `asset_photo.position` check equal to 1.
- **Tests:** migration on a restored copy of release 1.2.1 data and on a clean database; row counts for assets, users, categories and first photos equal before and after; the whole suite passes.
- **Done when** both runs pass and the drop check file is committed.

## V2-T11 Verification, documents, release (~90 min)
- Re-map test cases; run **all** mandatory tests; end-to-end and permission checks; performance with the documented conditions and 10,000 assets (and the 50,000-asset information run); retest every defect; regression for each area touched (area map in the QA plan); traceability check by script; update user guides (Arabic, English), install guides, release notes, restore runbook and glossary; version 2.0.0; QA report; Business Owner acceptance.
- **Real-phone check (BO reviewer question, 2026-12-16):** on a physical phone on the same network, open the app over its HTTPS address, log in, reload, add an asset with GPS and a photo, switch language, log out; check that the cookie is `HttpOnly` and `Secure`, that the session survives reloads and ends at logout or idle time, and what happens when the phone opens a different address of the same server (no session, by design). Result and phone model are recorded in the test report.
- **Done when** every point of the definition of done in the project specification, section 8, holds with evidence, and the Business Owner accepts in writing.

## Total
About 8 hours of estimated AI working time (T0 added 40 min; T3, T5 and T11 grew), plus the reviews. To be compared with measured time in the final report. Estimates are plans, not records.
