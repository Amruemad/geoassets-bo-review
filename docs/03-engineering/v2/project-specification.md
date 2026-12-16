# Project-level technical specification, version 2.0.0

**Revision 3 · 2026-12-16 · BO approved revision 2 (D-107); his four points applied; corrections 1–8 of the Business Owner's review applied.** First draft 2026-12-15. Lead: Technical Lead (Claude Sonnet 5.5). Basis: Business Analysis revision 6 (approved), the existing application (release 1.2.1, branch `implementation`). No code changes until this and the [feature designs](feature-design-v2.md) and [task specifications](task-specifications-v2.md) are approved.
Review record: AI review by the Lead. **Human engineering review: pending (required by the Business Owner before code starts).** Business Owner decisions of 2026-12-16: keep the current technology; Q-080 answered; Q-081 answered (public boundary sources may be downloaded without asking each time, if no cost or obligation).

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

## 3. Target data model (expand first, contract last)
Migrations follow two steps so nothing is dropped while code still uses it (correction 2): **expand** (migration 003, additive or safe conversions, run at the start) and **contract** (migration 004, drops, run only in task V2-T10 after a code search proves nothing references the dropped item). Every migration that deletes or converts data first needs the backup in section 11.
- (expand) `app_user`: role limited to `admin`, `viewer`; drop `geofence_on`; drop table `user_district`. Existing `data_entry` users (none are expected in a new install) are converted to `viewer` by the migration.
- (expand then contract) `boundary` → holds one row, `layer = 'country'`, the Kingdom boundary; other layers deleted. Loaded from a file bundled with the application (section 5).
- (expand: new indexes, only after the duplicate check passes; never renamed automatically) (contract: drop `nearby_distance_m`) `category`: replace unique indexes by `btrim(name_ar)` and `lower(btrim(name_en))`.
- `asset`: new column `request_id uuid` (expand, unique per creating user, see 7) and otherwise unchanged columns. `created_by`, `updated_by`, `updated_at` stay in the database for integrity and logs but are not displayed. Soft delete unchanged.
- `asset_photo`: `position` must be 1 (one photo per asset).
- (contract) Drop `asset_history`, `import_job`. The `geo_app` grants are simplified.
- Kept: `session`, `login_throttle`, `schema_migrations`.
Both migrations run in one transaction each, are re-runnable, and are tested on a restored copy of a database with release 1.2.1 data before use. Rollback = restore from the backup taken just before (section 11).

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
**Selection and verification (simplified by the Business Owner, 2026-12-16: this is a practical trial, so the work stays proportionate):**
1. Take one suitable public source (geoBoundaries ADM0 first; Natural Earth if it does not pass). Record URL, date, file hash and licence in `docs/03-engineering/v2/boundary-selection.md` (about one page).
2. Check the file is a valid polygon in WGS 84 and covers the mainland and the main islands.
3. A **representative test set** of about 40 points: major cities (Riyadh, Jeddah, Dammam, Abha, Tabuk, Madinah, Makkah, Al Khobar, Dhahran); the Gulf coast points and Tarout Island; points just inside and just outside the land border (Bahrain, Qatar, Kuwait, Jordan, Yemen, Oman, UAE); open sea; a swapped latitude and longitude. Expected results are written next to each point and the test is automated.
4. The source's known accuracy limits are stated in the release notes. No tolerance margin and no extra rule for coastal or marine points.
5. The point test is `ST_Covers` on the stored polygon (border counts as inside), using the GiST index.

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
**Q-080 answered 2026-12-16:** the company uses ASP.NET Core, React, Oracle, SQL Server, Esri, Windows Server and IIS. The Business Owner confirmed that the current technology stays and that the trial does not impose a technology. Maintainability notes: React and Esri match the company; the company can host the app on Windows Server behind IIS using the documented native path; a later move to ASP.NET Core or SQL Server is possible because the API contract, the SQL and the rules are documented and tested, but it is not planned.
**Version support check (2026-12-16, from public sources, to be re-checked at release):**
| Component | In use | Finding | Decision |
|---|---|---|---|
| Node.js | 22 LTS | Maintenance only; end of life 2027-04-30, about four months after release | Upgrade to **Node 24 LTS** in V2-T0 (runtime and Docker image); run all tests |
| PostgreSQL | 16 | Supported until 2028-11-09 | Keep; plan a move to 17 or 18 in 2027 |
| Fastify | 5 | Current major; version 4 was retired 2025-06-30 | Keep |
| React | 18 | No end-of-life date, but only critical security fixes are backported; 19 is current | Keep for v2.0.0 (no functional gain justifies rework); upgrade to 19 listed as a future maintenance item |
| ArcGIS Maps SDK for JavaScript | 4.34 | Esri moved to semantic versioning with 5.x; says earlier releases are not affected; no retirement date for 4.34 found | Keep; check Esri's lifecycle page in V2-T0 and record the date; upgrade to 5.x listed as a future item |
| PostGIS, Caddy, sharp, argon2, zod | as installed | `npm audit` and the image tags are checked in V2-T0 | Fix high or critical findings |

## 7. Cross-cutting rules
- **Security:** server checks on every route; Origin check on writes; 8 h session, 60 min idle; lockout 5 failures for 15 min; argon2id; parameterized SQL; output escaped by React.
- **Secure recovery of the only administrator (US-008 AC4; correction 5):** command `npm run reset-admin -- <username>` (inside the app container: `docker compose exec app npm run reset-admin -- <username>`). It works only for a user with role `admin`, and only for someone with command-line access to the server, which is the proof of authority.
  - The new password is **never** on the command line and never printed back. It is read from a hidden prompt (twice), or, with `--generate`, a random 20-character password is created and shown once on the terminal and not logged.
  - It must pass the normal password rules, then is hashed with argon2id like any other.
  - In one transaction it sets the hash, clears the lock and failed-attempt counters, **deletes every session of that user**, and marks the password as "must change at next login" (field `must_change_password`, expand migration).
  - One security log line: event `admin_recovery`, username, operating-system user, time. No password, hash or session id in any log. Failure (unknown user, not an admin, weak password) exits with code 1 and also logs one line.
  - Documented in the install guide; tested (locked admin, old sessions rejected, log content, no secret in output or logs).
- **Duplicate-safe saving (correction 4):** every create request carries a client-generated `request_id` (UUID, made when the form opens and kept for retries). The server stores it on the asset with a unique index per user. If the same `request_id` arrives again, the server returns the asset already created (same status, same body) and creates nothing. The nearby-confirmation request uses the same `request_id` and **runs every check again** (session, role, field rules, inside the Kingdom, photo, nearby), never trusting the earlier answer. Edits are protected by the `version` number (409 on a second submit), and a delete is naturally repeatable. Test: send the same create five times, one with the response dropped, and count one asset.
- **Photo and file consistency (correction 3):** see feature F2. Rule: a photo file is written under its own new unique name **before** the database commit, and the old file is never touched until the commit succeeded, so a crash or failure at any step can leave an unused file but never a missing photo. A recovery sweep removes unused files and reports missing ones.
- **Technical and security logging:** structured JSON on standard output with request id, time, method, path, status, duration, user id and role. Security events logged: login success and failure, lockout, user created, role changed, user deactivated, password reset, 401, 403. Never logged: passwords, session ids, photos. Logs rotate through the container runtime. This is operational logging, not a business audit history.
- **Dates:** stored as timestamps; shown as DD/MM/YYYY in Riyadh time; Arabic-Indic digits in the Arabic interface; filters by Riyadh day.
- **Errors:** unchanged `{code, message, field?, params?, errors?}`. Message keys for removed features are deleted; one new key `msg.outside_saudi` replaces `msg.outside_province`.

## 8. Quality, test conditions and definition of done (correction 6)
- **Test conditions are documented:** reference machine, browser, network, data size (10,000 assets), seed script, and the date of the run, in the test report. Targets: pages ≤3 s, search and filters ≤2 s.
- **Re-verification:** no earlier result counts. Test cases are re-mapped (about 189 retired, 212 reviewed, 117 kept); user guides and install guides are updated for 2.0.0.
- **Tests first** for changed rules; tests of removed features are deleted.
- **Definition of done for release 2.0.0 (all must hold, not only "no P1 defect"):**
  1. Every mandatory test passes in a clean run: server, web, migration, permission matrix, bilingual key parity, end-to-end, performance, backup and restore, recovery command.
  2. Every defect found is fixed, **retested**, and logged with its fix commit; no defect of any severity is open without a Business Owner decision.
  3. Regression runs for every area touched by a change (the area map is in the QA plan), with results attached.
  4. Every approved story has at least one passing test case; traceability from requirement to story, task, test case, defect and release is complete and checked by script.
  5. Evidence is attached for each claim: test report, screenshots, logs, timings under the documented conditions.
  6. Migration verified twice: on a restored copy of release 1.2.1 data and on a clean install; restore drill passed.
  7. Boundary source, licence and the representative test set recorded; dependency check and version check recorded.
  8. Documents for 2.0.0 are updated, and the Business Owner accepts in writing.

## 9. Dependencies and order (correction 2)
Rule: **code first, schema last.** Order: safety net and platform (T0) → roles → import code removal → country boundary → history code removal and logging → asset rules (removes the use of the category distance) → categories (removes the field from API and pages only after the asset rules no longer read it) → dashboard → pages → recovery tool → **contract migration** (drops, after a search proves no use) → verification and release. A task may remove a column, table or component only in V2-T10, after `grep` over code, SQL and tests returns no reference to it.

## 10. Growth without extra build (correction 8)
Designed so that growth needs configuration, not rework; nothing is built beyond the approved scale (10,000 assets, 50 accounts):
- **Spatial:** GiST index on the geography column; nearby query uses the index (`ST_DWithin`); map loading is a compact bounding-box query with a limit and a stable order, so a later switch to viewport tiles changes one query.
- **Search:** one normalized name column with a trigram index (`pg_trgm`) so search stays fast beyond 10,000 assets without changes to the API.
- **Lists:** keyset or offset pagination behind the same `page` parameter; counts are computed once per request.
- **Map data:** compact JSON, status and category as small integers, gzip on the wire; clustering stays in the browser.
- **Measured, not guessed:** the performance test also runs at 50,000 assets once, and the result is reported as information (not a requirement), so the first bottleneck is known.

## 11. Backup, restore and migration safety (correction 1)
Before any migration that deletes or converts data (003 conversions, 004 drops):
1. `npm run backup` creates a labelled `pg_dump` (custom format) and a copy of `data/photos/`, with SHA-256 checksums, in `backups/pre-migration-<date>/`.
2. **Restore drill:** the dump is restored into a scratch database and the photos into a scratch folder; row counts per table and the checksum of the photo list are compared with the source. The migration may only run if this passes.
3. The migration runs in a transaction on the real database; on any error nothing changes.
4. After the migration the same counts are checked (assets, users, categories, photos), and the application tests run on it.
5. Rollback = stop the app, restore the dump and photo copy, start the previous release. Documented as `docs/06-release/restore-runbook.md` and tested once for 2.0.0.
The nightly backup service stays as an engineering recommendation (decision 18).

## 12. Technical gaps, risks and how removed features would return
**Gaps and risks we know of (stated so the plan is honest; none blocks v2.0.0):**
| # | Gap or risk | Impact | Treatment |
|---|---|---|---|
| G1 | One server, one database, no high availability | An outage stops the service | Accepted for a trial; documented; backup and restore runbook (section 11) |
| G2 | Backups stay on the same machine unless copied | Disk loss loses data and backups | Runbook says copy backups off the machine; recommendation only (decision 18) |
| G3 | The base map and its tiles come from Esri over the internet | No internet: no base map | Notice in the UI; markers and data still work |
| G4 | Anyone can lock a known username with 5 wrong passwords | Denial of service on one account | Accepted for a trial; per-address rate limit listed as a future hardening item; admin recovery command exists |
| G5 | Photos on local disk | No sharing between servers | Fine at this size; recovery sweep (F2); object storage is a future option |
| G6 | `tls internal` certificate must be trusted once on each phone | GPS needs HTTPS; an untrusted certificate blocks it | Install guide step; a real domain with a public certificate removes it |
| G7 | Search is a `LIKE` scan on normalized names | Slower beyond tens of thousands of assets | Measured at 10,000 (and an information run at 50,000); trigram index is the planned fix (section 10), not built now |
| G8 | Boundary file accuracy is that of its source | Points very near the border or coast may differ from the official line | Stated in the release notes; no margin added (BO) |
| G9 | No business audit history, no restore of deleted assets | Cannot see who changed what or undo a delete | Approved scope (decisions 7, 8); technical and security logs only |
| G10 | No password reset by email | A forgotten password needs an administrator | Administrator resets users; command-line recovery for the administrator |

**Removed features: why, and how each would be built if the Business Owner adds it later** (the old code and tests stay on branch `implementation` and can be reused):
- **Geofencing and user districts.** Removed because decision 9 puts geofencing in the future proposals and decision 11 limits the boundary check to the Kingdom. Design if added: a table `user_area(user_id, boundary_id)` and a per-user switch; the same server function that checks the Kingdom also checks `ST_Covers(area, point)` for the new location and, on edit, the old one; admins are never limited; area polygons come from a boundary file or the Business Owner's map service; an area picker on the user form; every refusal returns `msg.outside_area`.
- **Change history.** Removed by decision 8 (business audit history is future). Design if added: an append-only table `asset_history(asset_id, user_id, action, changes jsonb old/new, at)` written by the service in the **same transaction** as the change, with update and delete revoked from the application role; `GET /api/assets/:id/history` for administrators; a history tab on the details page.
- **Deleted-assets view and restore.** Removed by decision 7 (soft delete only). Design if added: `GET /api/assets/deleted` for administrators (`deleted_at IS NOT NULL`, paged) and `POST /api/assets/:id/restore` that clears `deleted_at`, re-runs the category, Kingdom and nearby checks (a restored asset may now be next to a new one), and writes a history row; the soft-delete column and the category-deletion rule (deleted assets count) already support it.

