# Project-level technical specification, version 2.0.0

**Draft for Business Owner approval · 2026-12-15 · Lead: Technical Lead (Claude Sonnet 5.5).** Basis: Business Analysis revision 6 (approved), the existing application (release 1.2.1, branch `implementation`). No code changes until this and the [feature designs](feature-design-v2.md) and [task specifications](task-specifications-v2.md) are approved.
Review record: AI review by the Lead only. **Human engineering review: pending.**

## 1. Approach
Correct the existing application. Keep everything that serves the approved scope; remove the unapproved features from the code; do not rewrite sound parts. The original stays on branch `implementation`.

## 2. What stays, what changes
| Area | Decision | Reason |
|---|---|---|
| Stack (TypeScript, Fastify, React, PostgreSQL + PostGIS, Caddy, Docker Compose) | Keep | See section 6 |
| Sessions, argon2id, lockout, Origin check, error format, roles guard | Keep (roles reduced to 2) | Sound and tested |
| Asset create, edit, soft delete, optimistic lock, nearby query, photo processing | Keep, with rule changes | Core |
| List, search, details, map (clustering, popup, filters), GPS, categories, i18n, themes | Keep, with rule changes | Core |
| CSV import, Excel template, ZIP photo upload | Remove | Future proposal |
| Geofencing, user districts | Remove | Future proposal |
| ArcGIS service boundary layers, boundary loader from the map service, district and municipality filters | Remove | Future proposal; no client map service assumed |
| Change history, deleted-assets view, restore | Remove; add technical and security logging | Decisions 7, 8 |
| Backup, restore, HTTPS packaging | Keep as engineering recommendations | Decision 18 |

## 3. Target data model (migration 003)
- `app_user`: role limited to `admin`, `viewer`; drop `geofence_on`; drop table `user_district`. Existing `data_entry` users (none are expected in a new install) are converted to `viewer` by the migration.
- `boundary` → holds one row, `layer = 'country'`, the Kingdom boundary; other layers deleted. Loaded from a file bundled with the application (section 5).
- `category`: drop `nearby_distance_m`; replace unique indexes by `btrim(name_ar)` and `lower(btrim(name_en))`.
- `asset`: unchanged columns. `created_by`, `updated_by`, `updated_at` stay in the database for integrity and logs but are not displayed. Soft delete unchanged.
- `asset_photo`: `position` must be 1 (one photo per asset).
- Drop `asset_history`, `import_job`. The `geo_app` grants are simplified.
- Kept: `session`, `login_throttle`, `schema_migrations`.
The migration is written to be re-runnable and is tested on a database with release 1.2.1 data.

## 4. Target API (changes only; the error format and statuses are unchanged)
| Endpoint | Change |
|---|---|
| `GET /api/assets/deleted`, `POST /api/assets/:id/restore`, `GET /api/assets/:id/history` | Removed (404) |
| `GET /api/imports/*`, `POST /api/imports` | Removed |
| `GET /api/boundaries*`, `POST /api/boundaries/refresh` | Removed |
| `GET /api/assets` | Remove `district`, `municipality`; keep `q, category, status, from, to, page`. Date range inclusive, Riyadh time, either bound alone |
| `POST/PUT /api/assets` | Name ≤100; at most one photo, JPG or PNG ≤5 MB; nearby radius fixed 10 m; location must be inside the Kingdom |
| `GET /api/categories`, `POST/PUT /api/categories` | No `nearby_distance_m` |
| `GET /api/dashboard` | Allowed for `viewer`; returns only `total`, `by_status`, `categories` |
| `POST/PUT /api/users` | Roles `admin`, `viewer`; no `geofence_on` or `districts` |
| `GET /api/auth/me` | No `districts` |

## 5. Location validation: boundary source (OP-3)
Requirement: inside the Kingdom, exact polygon test, no tolerance margin, no extra coastal rule.
Criteria: accuracy near the border and coast, coverage of islands, licence permitting redistribution inside the app, file size, ease of verification.
Candidates (to be verified when downloading, which needs your approval before it happens): geoBoundaries ADM0 for Saudi Arabia (open licence with attribution); Natural Earth admin-0 (public domain, coarser scale); OpenStreetMap-derived data (share-alike licence); GADM (licence restricts commercial use, so excluded).
**Recommendation:** geoBoundaries ADM0 if its accuracy test passes; otherwise Natural Earth at the finest scale. Test: 30 known points near borders and coasts, with the result and the licence text recorded in the specification. The chosen file is committed to the repository with its licence and loaded by `npm run db:load-boundary`. The point test is `ST_Covers` on the stored polygon; a point on the border counts as inside. The accepted limits of the source's accuracy are documented, not hidden by a margin.

## 6. Technology review and alternatives
| Layer | Current | Alternatives considered | Assessment |
|---|---|---|---|
| Language and API | TypeScript, Node.js 22 LTS, Fastify 5 | .NET (ASP.NET Core), Java (Spring Boot), Python (Django) | Meets the scale (50 accounts, 10,000 assets). One language end to end. .NET or Java are reasonable if the company's standard is Microsoft or Java; switching would mean a rebuild with no functional gain |
| Pages | React 18, Vite | Angular, Vue; React 19 | React is widely used. Upgrade to 19 is optional later |
| Database | PostgreSQL 16, PostGIS 3.4 | SQL Server spatial, Oracle Spatial | PostGIS has the spatial functions needed and no licence cost; supported versions |
| Map | ArcGIS Maps SDK for JavaScript 4.34, Esri Hybrid base map (approved) | OpenLayers, MapLibre, Leaflet | Approved by you; fits an ArcGIS-based organization. Needs internet for tiles |
| Passwords and sessions | argon2id, server sessions in PostgreSQL | JWT, identity provider | Simple and revocable; an identity provider is a future option |
| HTTPS and static files | Caddy | IIS, nginx | Caddy is simplest; IIS is possible where it is the standard |
| Deployment | Docker Compose; native Windows path documented | Kubernetes, managed services | Right size; anything heavier adds complexity without need |
**Open question for you (Q-080):** which technologies does the company standardize on (language, database, hosting)? We will weigh them against this table. No change of technology is assumed.
Versions in use (Node 22, PostgreSQL 16, Fastify 5, React 18, ArcGIS 4.34) will be checked against their support dates during planning review; the check result is recorded, not assumed.

## 7. Cross-cutting rules
- **Security:** server checks on every route; Origin check on writes; 8 h session, 60 min idle; lockout 5 failures for 15 min; argon2id; parameterized SQL; output escaped by React.
- **Secure recovery of the only administrator (US-008 AC4):** a command-line tool run on the server by someone with access to the machine, `npm run reset-admin -- <username>`, sets a new password and clears the lock; it writes a security log line. No self-service reset while locked.
- **Technical and security logging:** structured JSON on standard output with request id, time, method, path, status, duration, user id and role. Security events logged: login success and failure, lockout, user created, role changed, user deactivated, password reset, 401, 403. Never logged: passwords, session ids, photos. Logs rotate through the container runtime. This is operational logging, not a business audit history.
- **Dates:** stored as timestamps; shown as DD/MM/YYYY in Riyadh time; Arabic-Indic digits in the Arabic interface; filters by Riyadh day.
- **Errors:** unchanged `{code, message, field?, params?, errors?}`. Message keys for removed features are deleted; one new key `msg.outside_country` replaces `msg.outside_province`.

## 8. Quality and test conditions
- **Test conditions are documented:** reference machine, browser, network, data size (10,000 assets), seed script, and the date of the run, in the test report. Targets: pages ≤3 s, search and filters ≤2 s.
- **Re-verification:** no earlier result counts. All automated tests are re-run; test cases are re-mapped (about 189 retired, 212 reviewed, 117 kept); the user guides and install guides are updated for 2.0.0.
- **Automated tests:** tests of removed features are deleted; tests of changed rules are rewritten first (test first), then the code.

## 9. Dependencies and order
See the task list. Order: roles → import removal → country boundary → history removal and logging → asset rules → categories → dashboard → pages → recovery tool → verification and release.
