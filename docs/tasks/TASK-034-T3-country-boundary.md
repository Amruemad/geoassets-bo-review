# TASK-034-T3: Country boundary (V2-T3)

| Field | Value |
|---|---|
| Phase | 04 (correction cycle) |
| Assignee | developer (model: sonnet) |
| Branch | `release/2.0.0` (checked out; do **not** commit, push or switch branches; the Lead commits) |
| Depends on | V2-T2 (done and committed) |
| Specification | `docs/03-engineering/v2/task-specifications-v2.md` section V2-T3; `project-specification.md` sections 3, 4, 5; `feature-design-v2.md` F2, F4; skills `geo-postgis`, `role-permissions`, `test-driven-development` |
| Status | AI REVIEWED – ACCEPTED 2026-12-21 (Lead). Not an approval. |
| Time | Record start and end clock times (`date`) in your handoff |

## Goal
Replace the Eastern Province check with a check against the Kingdom of Saudi Arabia, using one public boundary file bundled with the app, and stop every code path that uses the old boundary layers (province, municipality, district), geofencing and the map-service loader. **Do not drop any table or column** (V2-T10 does).

## Input already prepared by the Lead (do not download anything)
- `app/data/boundary/saudi-arabia-adm0.geojson` (geoBoundaries gbOpen ADM0 SAU, MultiPolygon, WGS 84, 3.0 MB, SHA-256 `ffb1fd510dde8866edfe0a15540c5a07be4acceda9171a792de4a86a605a3703`, downloaded 2026-12-21 from the `gjDownloadURL` in `app/data/boundary/source-metadata.json`).
- Licence (from the source metadata): Open Data Commons Open Database License 1.0; underlying data OpenStreetMap (Wambacher), year 2017, `licenseSource` https://www.openstreetmap.org/copyright. Attribution required. Put `app/data/boundary/LICENSE.md` (licence name, link, attribution text, the source URL, date, hash).

## Work
1. **Test first.** `server/test/country-boundary.test.ts`: about 40 points with expected result written next to each: major cities (Riyadh, Jeddah, Dammam, Abha, Tabuk, Madinah, Makkah, Al Khobar, Dhahran, Hail, Najran, Jizan, Buraidah, Yanbu, Jubail); Gulf coast and Tarout Island (inside); Farasan island (inside); points just inside and just outside the land border (Bahrain, Qatar, Kuwait, Jordan, Yemen, Oman, UAE, Iraq); open sea in the Red Sea and the Gulf (outside); swapped latitude and longitude of Riyadh (outside); a point on the boundary itself is inside (ST_Covers, build the point from a vertex of the file). Choose coordinates you are confident of (cities: well-known centres; near-border points a few km from the line; if a point near the line is uncertain, move it further from the line so the expectation is not a guess). Test file loads the geojson with `loadCountry` into the test database.
2. **New module `server/src/modules/country/`** with `loadCountry(db, file?)` (reads the file, validates: FeatureCollection, geometry Polygon or MultiPolygon, coordinates inside lng 34..56, lat 15..33, `ST_IsValid`; fixes with `ST_MakeValid` only if needed; writes ONE row `boundary` with `layer='country'`, code `SAU`, replaced in one transaction, idempotent), `isInsideKingdom(db, lng, lat)` using `ST_Covers` on the stored geometry and the GiST index (arguments lng, lat, no tolerance margin), `boundaryLoaded(db)`. Look at `boundary` table columns in `migrations/001_init.sql` and how the old loader wrote rows; if a column is NOT NULL and has no sensible value, put a neutral value (do not alter the schema).
3. `checkPlace` (`modules/assets/place.ts`) becomes the Kingdom check: boundary missing -> 503 `msg.boundaries_unavailable`; outside -> 422 `msg.outside_saudi` with `field: 'location'`. Rename the message `msg.outside_province` to `msg.outside_saudi` in server and web, Arabic and English (key parity), with text "The location is outside the Kingdom of Saudi Arabia" / its Arabic equivalent. Remove text that mentions the Eastern Province.
4. Loading at start: the server start (and `npm run db:migrate` or a new `npm run db:load-country`) loads the file when the `country` row is missing or its stored hash differs (store the file hash in `boundary` if a suitable column exists, otherwise compare by a cheap check such as stored feature count; keep it simple). Test database setup (`reset-test-db`, test helpers) loads the country boundary once. Update the Docker/entrypoint or compose command if the old loader was called there (grep `db:load-boundaries`, `load-boundaries` in `app/docker`, scripts, docs README).
5. **Remove the old callers** (code only): the `/api/boundaries` routes and `registerBoundaries`, the boundary service/loader/checks/domains/normalize modules, the `cli/load-boundaries.ts` and its npm scripts, geofence logic (`isInsideUserDistricts`, any remaining read of `geofence_on` or user districts), the district and municipality filters and `district`/`municipality` query params on asset list/map/dashboard server code, the dashboard municipality filter and top-municipalities query (T7 finishes the dashboard, but nothing may call the removed code now: keep the dashboard working by removing only the municipality parts), and tests of those. The matrix test (permission-matrix) has a completeness check: delete rows of removed routes.
6. **Web:** remove `AssetMap` service layers and layer switches, the boundary loader in `resilience.ts`, `PickerMap` districts and `districts.ts`, district and municipality filter fields in list, map and dashboard (`FilterFields`, `MapFilters`, `filterStore`, `AssetList`, `AssetFormPage`, `submit.ts`, `MapPage`, `Dashboard`), their i18n keys in both languages (key parity test must pass) and their tests. Keep the base-map retry.
7. `docs/03-engineering/v2/boundary-selection.md` (about one page): source and why chosen (candidates in project-specification section 5), URL, date, hash, licence and attribution, validity check result (area, vertex count, bounding box, ST_IsValid), the test set summary and its result, known accuracy limits (2017 data from OpenStreetMap, simplified for web use, points within about a kilometre of the border or coast may differ from the official line; no tolerance margin by decision of the Business Owner).

## Rules
- Data stays: old boundary rows, `user_district`, `geofence_on` column. Code stops using them.
- Do not run the whole suite. Run: lint (`npx eslint` on changed files or `npm run lint`), TypeScript build of server and web (`npm run build`), the new boundary test, `permission-matrix` test and the tests of every file you changed or deleted (server and web). Give the counts.
- Node 24: put `C:\Users\Lenovo\AppData\Local\nvm\v24.24.0` first on PATH inside each command; never `nvm use`. Docker Desktop is running with the test database.
- Never print or commit a secret. No unrelated behaviour change.

## Acceptance checklist (the Lead reviews against this)
- [ ] The test with about 40 points passes; every expectation written next to its point; swapped coordinates outside; boundary vertex inside
- [ ] `grep -ri "outside_province\|isInsideProvince\|isInsideUserDistricts\|districtAt\|municipalityAt\|/api/boundaries\|load-boundaries" app/ --include=*.ts --include=*.tsx --include=*.json --include=*.yml --include=*.md` shows nothing outside migrations and branch-history docs (list any hit you keep and why)
- [ ] `boundary-selection.md`, `app/data/boundary/LICENSE.md` exist with source, date, hash, licence
- [ ] A create with a point outside the Kingdom returns 422 `msg.outside_saudi` field `location`; with no country row 503 `msg.boundaries_unavailable` (tests)
- [ ] Web has no district/municipality filter, no service-layer code; key parity passes
- [ ] Lint, build, targeted tests pass; counts given
- [ ] Handoff `docs/handoffs/HO-028-developer-to-lead.md`, status SUBMITTED, with times, files changed, deleted tests list, open questions

## Review notes
Lead, 2026-12-21: lint clean; grep for isInsideProvince, isInsideUserDistricts, districtAt, outside_province and /api/boundaries in server, web and shared src shows nothing; country-boundary (56 tests, 50 points) and permission-matrix pass (129 together). Developer ran the full server (540) and web (395) suites: pass. Two decisions accepted: migration `004_country_layer_expand.sql` (widens layer check, adds nullable `source_hash`; contract migration in T10 must be 005 or later); `.gitignore` and Docker ignore files changed so `app/data/boundary/` is committed and shipped. Left for later: install guide and `deployment-windows-native.md` still name `db:load-boundaries` (T11); map still opens on the Eastern Province view (T8); dashboard category panel width (T7/T8). Rework: one test coordinate (Oman) corrected.
