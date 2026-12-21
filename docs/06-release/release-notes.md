# GeoAssets 2.0.0: correction release

Release date: 2026-12-21. Package: `geoassets-2.0.0.zip`. Branch: `release/2.0.0` (TASK-034, V2-T0 through V2-T11). Status: **ready for the BO's acceptance** (human visual review of `screenshots-v2/` and physical-phone HTTPS check remain pending).

## What changed in 2.0.0

- **Two roles only (V2-T1):** `admin` (System Administrator) and `viewer` (Viewer). Former `data_entry` accounts are migrated to `viewer` with geofencing cleared. Geofencing and district restrictions are removed.
- **CSV import removed (V2-T2):** import routes, pages, Excel template download, and `import_job` table are removed.
- **Kingdom-wide bundled boundary (V2-T3):** replaced the four external map-service boundary layers (province, municipality, sub-municipality, district) with a single bundled Saudi Arabia boundary file (`app/data/boundary/saudi-arabia-adm0.geojson`, geoBoundaries gbOpen ADM0 SAU, `CC BY 4.0`). Loaded automatically by `db:migrate` / server start (or `npm run db:load-country`). No internet is required for boundary validation.
- **History and deleted-asset views removed; structured logging added (V2-T4):** removed `/api/assets/deleted`, `/api/assets/:id/restore`, `/api/assets/:id/history`, pages, and `asset_history` table. Soft-deleted assets and their photos return `404` for both roles. Added Pino-style JSON request logs and security audit events (`login_success`, `login_failure`, `lockout`, `user_created`, `role_changed`, `user_deactivated`, `password_reset`, `unauthorized`, `forbidden`) with header redaction.
- **Asset rules, idempotent create, and photo safety (V2-T5):**
  - Asset name max 100 chars; **1 photo max** (`5 MB` max), atomic `.tmp` → rename write before DB commit, cleanup on rollback, best-effort post-commit deletion.
  - Orphan photo sweep (`npm run photos:sweep`) runs at server start and every 24 hours.
  - Fixed **10 m** nearby radius (per-category radius removed).
  - Duplicate-safe create via client `request_id` UUID (unique per creating user).
  - **Gregorian dates only** (`DD/MM/YYYY`, `Asia/Riyadh`, Arabic-Indic digits in AR); all Hijri dates removed; `created_by`/`updated_by` removed from asset API responses and views.
- **Categories cleanup (V2-T6):** removed `nearby_distance_m`; replaced unique indexes with `btrim(name_ar)` and `lower(btrim(name_en))` (migration aborts without changing data if collisions exist).
- **Simplified dashboard open to Viewers (V2-T7):** `GET /api/dashboard` returns strictly `{ total, by_status, categories }` and is available to both `admin` and `viewer`. Removed municipality drill-down, monthly chart, and recent assets panel.
- **Kingdom map view & visual alignment (V2-T8):** main map opens on the Kingdom view (`[45.0, 24.0]`, zoom `5`); picker fallback retains city zoom (`>= 10`, D-079). Captured 40 Playwright screenshots in `docs/02-product-design/screenshots-v2/`.
- **Administrator recovery CLI & forced password change (V2-T9):** added `npm run reset-admin` (with `--generate`) and `must_change_password` enforcement (`403 msg.password_change_required` until `POST /api/auth/change-password` completes).
- **Contract migration drops (V2-T10):** `007_contract_drops.sql` removes `user_district`, `asset_history`, `import_job`, `app_user.geofence_on`, `category.nearby_distance_m`, non-`country` boundary rows, and `asset_photo` rows with `position > 1`, tightening checks (`position = 1`, `layer = 'country'`). Keeps `ga_norm_ar()` for Arabic asset name search.

## What was removed in 2.0.0

- `data_entry` role, geofencing (`app_user.geofence_on`), and district assignments (`user_district`).
- CSV import endpoints, pages, Excel template download, parser dependencies (`csv-parse`, `iconv-lite`, `yauzl`, `exceljs`), and `import_job` table.
- Four external map-service boundary layers (province, municipality, sub-municipality, district), `/api/boundaries*`, `db:load-boundaries`, and municipality/district filters.
- Asset change history (`asset_history`), deleted-assets list, and restore endpoints/pages.
- Hijri date display and tooltips (Gregorian `DD/MM/YYYY` only).
- Per-category nearby distance (`category.nearby_distance_m`) and extra photos (`position > 1`).
- Dashboard municipality filter, monthly registrations chart, 30-day tile, embedded map, and recent assets panel.

## Migrations (003 to 007)

| Migration | Type | Summary |
|---|---|---|
| `003_roles_expand.sql` | Expand | Converts `data_entry` users to `viewer`, clears `geofence_on`, restricts role check to `admin`/`viewer`, adds `must_change_password`. |
| `004_country_layer_expand.sql` | Expand | Widens `boundary_layer_check` to allow `'country'` and adds `source_hash`. |
| `005_asset_request_id.sql` | Expand | Adds nullable `asset.request_id uuid` with unique index `(created_by, request_id) WHERE request_id IS NOT NULL`. |
| `006_category_unique_expand.sql` | Expand | Aborts if duplicate names exist; replaces unique indexes with `btrim(name_ar)` and `lower(btrim(name_en))`. |
| `007_contract_drops.sql` | Contract | Deletes `asset_photo` rows with `position > 1` and tightens `position = 1`; drops `user_district`, `asset_history`, `import_job`, `app_user.geofence_on`, `category.nearby_distance_m`; deletes non-`country` boundary rows and tightens `layer = 'country'`. Keeps `ga_norm_ar()` for Arabic asset search. |

## Upgrading from 1.2.x to 2.0.0

1. Take a verified backup (`npm run backup`) and confirm `npm run restore-drill` prints `PASS`.
2. Check for category name collisions (`npm run categories:duplicates`). Resolve any collision manually before migrating.
3. Deploy the 2.0.0 app code (keeping `.env`) and run `npm run db:migrate` (or start the server/container). Migrations `003`–`007` run transactionally and load the bundled Kingdom boundary automatically.
4. Run `npm run photos:sweep` to remove orphaned photo files left after dropping extra (`position > 1`) photo rows.

## Photo-sweep incident and safety guard

During V2-T11 performance testing, a temporary server connected to an empty scratch database inherited the default `PHOTO_DIR` (`app/data/photos`), causing startup `photos:sweep` to delete all 298 live development photos. All 298 photos were immediately restored from the verified pre-T10 backup (`geoassets-20261221-124317/photos.tar`, excluding the 4 dropped `position > 1` files), and `npm run photos:sweep` confirmed `{"deletedOrphans":0,"deletedTemps":0,"missingFiles":[],"keptRecent":0}`.

A **safety guard** was then added to `runPhotoSweep`: whenever `asset_photo` has `0` rows while photo files exist on disk, the sweep deletes nothing, logs `photo_sweep_skipped` with the counts, and returns `{ skipped: true, reason: 'empty_db_with_files' }`. Only the explicit CLI flag `npm run photos:sweep -- --force` overrides this guard. Never point a scratch or secondary database at a shared/production `PHOTO_DIR`.

## Boundary source, accuracy limits, and known issues

- **Boundary source & accuracy:** `app/data/boundary/saudi-arabia-adm0.geojson` (geoBoundaries gbOpen ADM0 SAU, `CC BY 4.0`). Simplified national polygon — coastal edges, islands, and border zones may differ by tens to hundreds of metres from official cadastral surveys. Do **not** use for legal land disputes or exact border demarcation.
- **External dependencies:** Only Esri basemap tiles require internet access on client browsers. Without internet, the basemap falls back gracefully (DEF-001/DEF-008) while markers and forms continue to work.
- **Known non-blocking issue:** Fastify 5.6 emits `[FSTDEP023] FastifyDeprecation: disableRequestLogging` warning in server logs/tests (cosmetic; will be updated prior to Fastify 6).
- **Large map payload note:** At 50,000 assets, `GET /api/assets/map` returns ~3.0 MB JSON (91 ms server, 1.77 s loopback E2E). Viewport bounding-box filtering is recommended if deployments grow past 20k–30k assets on slow mobile links.
- **Pending human checks:** Visual design review of `docs/02-product-design/screenshots-v2/`, physical-phone HTTPS check (`docs/05-testing/qa-report-2.0.0.md` §6), and written BO acceptance.

## Operational recommendations

- Keep Node.js 24 LTS (`engines: >=24.0.0`).
- Copy `BACKUP_DIR` off-host regularly; a backup on the same disk does not survive disk failure.
- Monitor container logs for security events and `photos:sweep` warnings (`photo_sweep_skipped` / missing files).
- Run `npm run reset-admin -- --username <admin> --generate` only from a trusted host shell.

## Fixed defects carried forward & retested

- **DEF-006** (asset details photo preview `object-fit: contain`), **DEF-007** (map popup buttons wrap cleanly, no sideways scroll), and **DEF-008** (map view initialized after basemap load) — verified passing in automated tests.

---

## History: earlier releases (features described there were removed in 2.0.0)

> The sections below are preserved unchanged as historical records of releases 1.0.0, 1.1.0, and 1.2.0. Features such as Data Entry users, CSV import, geofencing/districts, change history, deleted-assets/restore, Hijri dates, Eastern Province restriction, municipality filters, and extra dashboard panels were removed in release 2.0.0.

### GeoAssets 1.2.0: what changed since 1.1.0

Release date: 2026-12-15. Package: `geoassets-1.2.0.zip`. BO change request CR-07 (D-096, TASK-028); review fixes (D-097); open items fixed (D-098, TASK-029).

- **Dashboard by municipality (CR-07):** pick one or more municipalities at the top of the dashboard; every figure, the map and the recent assets then count only the assets inside them, and every link into the list keeps them.
- **Dashboard months:** each month in Registrations per month opens the list for that month; on phones every third month name is shown so the names no longer overlap.
- **Map:** the popup's Zoom to button shows its label; the filter panel shows a Status heading over the chips.
- **Own districts on the add and edit map (US-041, D-098):** a Data Entry user limited to districts sees them outlined in white with their names, and a new asset opens on them.
- **Asset list status buttons:** several statuses can be chosen together, as in the map's filter panel.
- **Small fixes:** the login theme check mark sits inside its pill; recent assets on the dashboard show the Hijri date as text (readable on phones); `start.ps1` and `drop.ps1` no longer stop when their output is saved to a file.

---

### GeoAssets 1.1.0: what changed since 1.0.0

Release date: 2026-12-15. Package: `geoassets-1.1.0.zip`. BO change requests CR-01…CR-06 (D-091, D-092, D-093, TASK-022); GitHub milestone "Release 1.1.0".

- **Map filters on the map (CR-01, CR-02):** the filter button opens and closes a filter panel on the map (status multi-select, category, district, municipality, dates, live count) instead of opening the asset list. The status chips live inside the panel.
- **Asset popup (CR-03):** selecting an asset opens a popup anchored on it with photo, number, name, status, category, district, municipality, registration date (Hijri and Gregorian), coordinates and last edit; actions View details, Edit (role-aware), Zoom to. Phones keep the bottom sheet with the same fields. The popup opens from a click on the asset's marker on the map as well as from the list (DEF-005, BO retest 2026-12-12). 
- **Clusters (CR-06, D-093):** clustering stops from 1:50,000 inward, so every asset can be clicked on its own; a click on a cluster (or on markers on top of each other) lists all its assets in the popup, each opening its card with Back to the list.
- **Login (CR-04):** split screen on computers (form + satellite image of the Eastern Province coast), centred card on tablets, image band on phones; light and dark.
- **Dashboard (CR-05):** panel layout in the style of ArcGIS Dashboards: KPI tiles, status donut chart, status-coloured map, assets by category, top 10 municipalities, registrations per month, recent assets. Every figure opens the filtered asset list. API `GET /api/dashboard` adds `by_municipality`, `monthly`, `added_30d`, `recent`.
- **Run it with one command:** `.\start.ps1` starts the whole Docker stack and `.\drop.ps1` removes it (TASK-023).
- **Documents:** technology and architecture rationale in English and Arabic (TASK-024).
- Known data note: some municipality names in the BO map service have no or misspelt English names (for example "Damam Municipality"); the app shows the service data, falling back to Arabic (see DEF-003).

---

### GeoAssets 1.0.0: release notes (original)

Release date: 2026-12-13. Package: `geoassets-1.0.0.zip`.

## What is included

| Epic | What it gives you |
|---|---|
| EP-01 Authentication and users | Login with lockout after repeated wrong passwords; the administrator creates users, changes roles, resets passwords, deactivates and reactivates. |
| EP-02 Asset registration | Add and edit assets with a system-generated number (`GA-000123`), name, category, status (Good condition, Needs maintenance, Out of service), notes, a location picked on the map or typed, and 1 to 3 photos. Nearby-asset warning (same category, distance set per category). Locations outside the Eastern Province are refused. Edit conflicts are detected. |
| EP-03 List, search, details | Asset list with search (Arabic spelling variants and digits normalized), filters, paging and details. |
| EP-04 Map | Esri hybrid base map, clustering, status filters and four live boundary layers (provinces, municipalities, sub-municipalities, districts) from the BO's map service. |
| EP-05 Categories | Bilingual categories with a nearby distance each. |
| EP-06 Dashboard | Totals and charts by status and category, with links into the list (administrator). |
| EP-07 CSV import | Excel 2016 template, CSV import with optional photos or a ZIP, a report of saved, nearby, duplicate and rejected rows. |
| EP-08 Geofencing | Per Data Entry user: districts to which adding and editing is limited. Viewing is never limited. |
| EP-09 History and deleted assets | Soft delete, restore and a full change history (administrator). |
| EP-10 Language and layout | Arabic (default, RTL) and English, phone and desktop, light and dark theme, Hijri and Gregorian dates, Arabic-Indic digits in Arabic. |
| EP-11 Operations | One `docker compose` start (database, server, HTTPS web front, nightly backup), backup and restore scripts. |

Roles: System Administrator (everything), Data Entry user (assets, import, categories), Viewer (read only). All rules are enforced on the server.

## Known limitations

- **US-041** is not in this release (cut, D-089). It stays in the backlog.
- **DEF-003:** the BO's map service names the Eastern Province "Eastren Province" in English (layer 14, code 105). This is service data; the app shows what the service sends. The BO's GIS team can correct it.
- **Al-Baha** (D-087): the province is missing from the BO's service and is not drawn; this does not affect any rule, because only the Eastern Province is accepted.
- **Performance (Q-058):** the speed targets (NFR-006) were measured on a developer PC with 10,000 assets only. Phones, Excel 2016 and the reference office PC have not been tested yet.
- Map pictures and boundary lines need internet access on the server machine and on every device.
- The nightly backup lives on the same machine unless `BACKUP_DIR` points elsewhere; copy it to another disk regularly.

## Requirements

- One Windows machine that stays on, with Docker Desktop and a fixed LAN address.
- Free ports 80 and 443 (or others set in `.env`; the database uses `127.0.0.1:5433`).
- Internet access for the map. Phones need the HTTPS certificate installed once (install guide, section 5).

## Guides

- Install: `docs/06-release/install-guide.md` (Arabic: `install-guide-ar.md`)
- Users: `docs/06-release/user-guide-en.md`, `user-guide-ar.md`
