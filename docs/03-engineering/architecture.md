# GeoAssets — Solution Architecture (Phase 03)

| Field | Value |
|---|---|
| Phase | 03 Engineering Planning & Solution Design |
| Owner | Technical Lead |
| Status | APPROVED by BO 2026-12-11 (Phase 03 gate) |
| Date | 2026-12-10 |
| Inputs | Approved Phase 01 (revision 3), decisions D-001…D-066, spike report `docs/03-engineering/spike-report.md` |

## 1. Design principles

1. **One application, one database.** One web app with its API and pages, one PostgreSQL + PostGIS database, and nothing else. The scale is 50 users and 10,000 assets, so microservices, queues, caches or a separate GIS server would only add risk.
2. **The server is the authority.** Every rule that matters runs on the server: role, geofence, Eastern Province, photos, nearby check, duplicates. The UI only mirrors those rules to give faster feedback.
3. **Portable local deployment (D-017).** One `docker compose up` on the BO's machine. Moving to production hosting later is a copy of the same compose file.
4. **The map service stays the source of boundaries (D-060, D-061).** The map shows its layers live, and our database keeps a loaded copy only for the server-side checks.
5. **Boring, proven libraries.** Every dependency below is mainstream and maintained. There's no ORM, no UI component kit and no state-management library.

## 2. Technology stack

| Layer | Choice | Why |
|---|---|---|
| Language | **TypeScript** on both sides, Node.js 24 LTS | One language for the API, the pages and the shared validation rules. The ArcGIS SDK is JavaScript. Node is already installed. |
| API server | **Fastify 5** | Small and fast, with built-in schema validation, multipart uploads and cookie sessions. |
| Database | **PostgreSQL 16 + PostGIS 3.4** (`postgis/postgis:16-3.4` image) | D-020. Geography distance, `ST_Covers`, `ST_MakeValid` and GiST indexes cover every spatial rule. |
| DB access | **`pg` (node-postgres) with plain parameterized SQL** and SQL migration files | The spatial queries are SQL anyway, and an ORM would hide them. Parameterized queries are required (NFR-007). |
| Validation | **zod** schemas in a `shared/` package used by API and UI | The same rules on both sides (BR-015: CSV = form rules). |
| Pages | **React 18 + Vite + react-router**, plain CSS with **logical properties** and design tokens from Phase 02 | The project has 13+ screens with forms and states, which is easy in React. Plain CSS keeps RTL under our control (`bilingual-rtl`). |
| i18n | **i18next** with `ar.json` / `en.json`, plus `Intl` for digits and Hijri/Gregorian dates | D-025, D-026, D-032. Verified in Chromium. |
| Map | **`@arcgis/core` 4.34** from npm, served by the app (D-066) | Hybrid base map without a key (D-059), built-in clustering (D-051), live service layers (D-061). |
| Auth | Username/password, **argon2id** hashes, server-side **session in PostgreSQL**, `HttpOnly` + `SameSite=Lax` + `Secure` cookie (Lax, as NFR-007, so a link opened from another app keeps the session; all writes are POST/PUT/DELETE with JSON or multipart, so Lax plus an `Origin` check blocks cross-site writes) | D-047, D-056, NFR-007. No JWT, because there's nothing to scale out. |
| Photos | `@fastify/multipart` + **sharp**: resize to ≤ 1600 px, JPEG quality 80, EXIF orientation applied; stored on disk under `data/photos/` | D-037. Keeps 10 MB phone photos small on disk and fast on the map popup. |
| CSV / ZIP / Excel | **csv-parse**, **iconv-lite** (Windows-1256 fallback, D-048), **yauzl** (ZIP, D-055), **exceljs** (template, Excel 2016-safe, D-018) | Mainstream and streaming-capable. |
| HTTPS | **Caddy** with `tls internal` on the office network (D-039, spike check 4) | Phones need HTTPS for GPS and the camera. Caddy issues and renews the certificate itself. |
| Tests | **Vitest** for unit and API tests against a real PostGIS test database; **Playwright (Python)** for QA end-to-end tests | `test-driven-development` for the server rules; `webapp-testing` for QA. |

## 3. Runtime view

```
 Phone / PC browser ──HTTPS──► Caddy (443, tls internal)
                                  │
                                  ▼
                       GeoAssets app (Node 24, Fastify)
                       ├─ serves the built React pages and @arcgis/core assets
                       ├─ /api/*  JSON API (session cookie)
                       └─ /photos/* (permission-checked)
                                  │ SQL
                                  ▼
                       PostgreSQL 16 + PostGIS ◄── loader (on install + admin "refresh boundaries")
                                                     │ HTTPS query (read-only)
 Browser ──HTTPS──► Esri basemap tiles (hybrid)      ▼
 Browser ──HTTPS──► BO map service (live boundary layers)  ◄────┘
```

Docker Compose services: `db` (PostGIS), `app` (Node), `caddy`, `backup` (nightly `pg_dump` plus a copy of the photos folder, D-054). Volumes: `pgdata`, `photos`, `backups`, `caddy-data`.

Only base-map tiles and boundary layers come from the internet, and the browser fetches them. No asset or user data leaves the machine (NFR-008).

## 4. Code layout

```
app/
  shared/        zod schemas, normalizeDigits(), normalizeArabic(), status/role enums (used by server and web)
  server/
    src/modules/ auth, users, categories, assets, photos, history, imports, boundaries, dashboard
    src/core/    db pool, permission guard, geofence + province checks, error mapping, i18n messages
    migrations/  001_init.sql …
    test/        Vitest (unit + API against a test PostGIS)
  web/
    src/pages/   one folder per screen from Phase 02
    src/map/     ArcGIS map wrapper (clustered asset layer, service layers, location picker)
    src/i18n/    ar.json, en.json
  docker/        compose.yml, Caddyfile, backup.sh
tools/qa/        Playwright tests (QA)
```

Each module owns its routes, SQL and tests. There's no repository/service/controller layering beyond a route file and a small module file, which keeps the code simple.

## 5. Data model

| Table | Key columns | Notes |
|---|---|---|
| `app_user` | id, username (unique, citext), full_name, role (`admin`/`data_entry`/`viewer`), password_hash, active, geofence_on, language, failed_logins, locked_until | Users are never deleted (D-042). |
| `user_district` | user_id, boundary_id | One or more districts (D-019), Data Entry users only (D-030). |
| `category` | id, name_ar, name_en (unique after normalization), nearby_distance_m (1–100) | Seeded with 3 categories (D-046). |
| `asset` | id, asset_no (from sequence → `GA-000001`), name, category_id, status, **location geometry(Point,4326)**, notes, registered_at, created_by, updated_by, updated_at, **version**, deleted_at, deleted_by | GiST index on location; partial indexes `WHERE deleted_at IS NULL`; `version` for the optimistic lock (D-032 point 7). |
| `asset_photo` | id, asset_id, file_name, width, height, bytes, position 1–3 | |
| `asset_history` | id, asset_id, user_id, action, changes jsonb (field → old/new), nearby_confirmed text[], at | Insert-only. No UPDATE or DELETE is granted to the app role (NFR-009). |
| `boundary` | id, layer (`province`/`municipality`/`sub_municipality`/`district`), muni_code, code, name_ar, name_en, parent_code, **geom geometry(MultiPolygon,4326)**, loaded_at | Unique on (layer, muni_code, code) (D-066). GiST index. Stored with `ST_MakeValid`. |
| `import_job` | id, user_id, file_name, started_at, finished_at, counts jsonb, report jsonb | Visible to the importer and admins. |
| `session` | sid, user_id, created_at, last_seen_at, data | 8-hour absolute limit and 60-minute idle limit (D-056). |

## 6. API

All JSON, under `/api`. Errors are `{ code, message }`, with the message in the user's language.

| Area | Endpoints |
|---|---|
| Auth | `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, `PUT /auth/me/language` |
| Users (admin) | `GET/POST /users`, `PUT /users/:id` (role, active, geofence, districts), `POST /users/:id/password` |
| Categories | `GET/POST /categories`, `PUT/DELETE /categories/:id` |
| Assets | `GET /assets?q&category&status&district&municipality&from&to&page` (list), `GET /assets/map` (all matching, minimal fields), `GET /assets/:id`, `POST /assets`, `PUT /assets/:id` (with `version` and optional `confirm_nearby`), `DELETE /assets/:id`, `POST /assets/:id/restore`, `GET /assets/deleted`, `GET /assets/:id/history` |
| Photos | Sent **inside** the `POST /assets` and `PUT /assets/:id` multipart request (asset fields + 1–3 images in one request; on edit, the photos to keep are listed by id), so the 1-photo minimum is checked in one transaction. `GET /photos/:file` serves them. No separate photo routes (D-070). |
| Import | `GET /imports/template.xlsx`, `POST /imports` (CSV + images/ZIP), `GET /imports/:id`, `GET /imports/:id/report.csv` |
| Boundaries | `GET /boundaries?layer=district` (names for pickers and filters), `POST /boundaries/refresh` (admin) |
| Dashboard | `GET /dashboard` (admin) |

**Status codes:** 200/201 success · 400 malformed request · **401** not logged in · **403** role or geofence denied · 404 not found or soft-deleted for non-admins · **409** nearby warning (returns the list; nothing saved) or a version conflict · 413 file too large · **422** validation failed (field errors, outside the province). Also: **405** for unsupported methods (e.g. `PATCH /assets/:id`); **422** when the request sets geofencing on an admin or Viewer account; **503** `msg.boundaries_unavailable` when a geofenced user saves and no district boundaries are loaded (nothing saved); **403** when a user opens another user's import report (admins excepted). This closes QA finding TR-04 and Q-056.

## 7. Cross-cutting rules (how the requirements are enforced)

| Rule | Implementation |
|---|---|
| Permissions (`role-permissions`) | One `requireRole(...)` guard on every route, plus row-level checks in the module. The permission matrix is tested route by route. |
| Check order (D-032) | One `validateAssetWrite()` used by the form API and the CSV import: fields → Eastern Province (`ST_Covers`) → geofence → photos → nearby (409 unless `confirm_nearby`). |
| Nearby / duplicates | The SQL from `geo-postgis`, on `geography`, using stored coordinates. |
| Optimistic lock | `UPDATE … WHERE id=$1 AND version=$2`; zero rows updated → 409. |
| Output safety | React escapes all text by default; `dangerouslySetInnerHTML` is banned by lint; map popups use text-only content; downloaded CSV cells starting with `= + - @` get a `'` prefix. |
| Digits / Arabic search | `normalizeDigits()` and `normalizeArabic()` in `shared/`, applied on input and in search (a stored normalized name column is used for search and duplicates). |
| Dates | Stored as `timestamptz`; displayed with `Intl` in `Asia/Riyadh`, `ar-SA-u-ca-islamic-umalqura-nu-arab` / `en-GB` (D-026, D-032). |
| Audit | Every write inserts into `asset_history` in the same transaction. |
| Photos access | `GET /photos/:file` checks the session and that the asset is visible to the user. |
| Secrets | Only `.env` (DB password, session secret). It's never committed; `.env.example` is committed. |
| Test configuration (Q-057) | Time limits come from environment variables with production defaults: `SESSION_MAX_HOURS=8`, `SESSION_IDLE_MINUTES=60`, `LOCKOUT_MINUTES=15`, `LOCKOUT_ATTEMPTS=5`, `BACKUP_SCHEDULE`. The test environment (`.env.test`) shortens them. The test database is reset by a CLI script (`npm run db:reset:test`) that refuses to run unless `NODE_ENV=test`; there is **no** reset endpoint over HTTP. |

## 8. Map design (D-051, D-059, D-061, D-066)

- Base map `hybrid`, no key. The four service layers are FeatureLayers drawn in the browser, labelled with `DomainName()` in Arial Unicode MS. When an English name is missing, the Arabic one is shown (D-064).
- Assets: `GET /assets/map` returns all matching assets (≈ 10k × 60 bytes) in one response, loaded into a client-side FeatureLayer with `featureReduction: cluster`. Status uses colour plus a filled shape.
- Location picker: one shared component used by the add/edit form, the way Phase 02 decides (D-032 point 6), plus a "Use my current location" button (D-052).
- Every UI control uses `*-leading` / `*-trailing` positions.

## 9. Boundary loader (D-060, D-066)

A command (`npm run boundaries:load`) and an admin API call do the following:
1. Query layers 14, 0, 1 and 2 as GeoJSON in EPSG:4326.
2. Translate the coded-value domains to names, including the per-municipality lookups.
3. Skip and log features that have no code.
4. Upsert into `boundary` with `ST_MakeValid`.
5. Verify that every geometry is valid and that the counts match the service.
6. Add Al-Baha from Natural Earth admin-1 (public domain), for display only (D-063).

It runs at install. If the service is down, the last loaded copy keeps working.

## 10. Testing strategy

| Level | Tool | Owner | Scope |
|---|---|---|---|
| Unit | Vitest | Developer, written test-first | normalize functions, validation, asset number format, CSV row parsing |
| API / DB | Vitest + real PostGIS (test database in the compose stack) | Developer, written test-first | permission matrix for every route, check order, nearby and duplicate tables, geofence, optimistic lock, history |
| End-to-end | Playwright (Python) | QA | stories' acceptance criteria in AR 375 px / AR desktop / EN desktop, evidence screenshots |
| Performance | Playwright timing + seeded 10,000 assets | QA | NFR-006 / D-051: list ≤ 2 s, clusters ≤ 3 s, measured on the BO's machine or one like it |

## 11. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Docker Desktop not running or not allowed on the BO's machine | Started on the dev machine now. Fallback for the BO: a native PostgreSQL + PostGIS installer and `node` running directly, documented in Phase 06. |
| Map service or Esri unreachable (internet) | Checks use the loaded copy. The map shows a clear message for missing layers (US-027 AC7). Assets stay usable in the list. |
| Phones can't trust the local certificate | Caddy root certificate installed once per phone (steps in `spikes/https/README.md`); ask the BO's IT about a company CA. |
| 47 Musts in 4 days | Plan in `plan.md` with a cut line; QA writes tests in parallel; the backend starts before the Phase 02 gate. |
| Map service data quality (invalid polygons, repeated codes, missing English names) | Loader rules in D-066, with tests. |
