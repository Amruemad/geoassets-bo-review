# Feature-level solution design

> **Written on 2026-12-14 from the implemented solution (release 1.2.1).** These are as-built designs. They did not exist before implementation and did not guide it. Submitted for your review.
> Companion: [task specifications](task-specifications.md) · [architecture](architecture.md) · [plan](plan.md)

## Common rules (all features)

- **Stack:** TypeScript; Fastify 5 API; PostgreSQL 16 + PostGIS 3.4 (parameterized SQL); React 18 + Vite; Caddy (HTTPS).
- **Roles:** `admin`, `data_entry`, `viewer`. Every API route checks the role on the server; the pages hide what a role cannot use.
- **Errors:** `{code, message, field?, params?, errors?[]}`; the message is Arabic or English. Statuses: 400 bad request, 401 no session, 403 not allowed or foreign origin, 404 not found, 405 method, 409 conflict, 413 upload too large, 422 validation, 429 locked, 503 boundaries unavailable, 500 unexpected (details only in the server log).
- **Cross-site protection:** POST, PUT, PATCH and DELETE need an `Origin` header matching the host, else 403.
- **Text and digits:** Arabic-Indic and Persian digits are converted before parsing; search and uniqueness ignore tashkeel, tatweel, alef forms, ta marbuta and alef maqsura (same rules in SQL `ga_norm_ar()` and TypeScript `normalizeArabic()`).

## EP-01 Authentication and users
**Data:** `app_user`, `session`, `login_throttle`.
**API:** `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `PUT /api/auth/me/language`; admin only: `GET|POST /api/users`, `PUT /api/users/:id`, `POST /api/users/:id/password`.
**Design:** argon2id (19 MiB, 2 passes); 32-byte random session id in an HttpOnly, SameSite=Lax cookie `ga_sid` (Secure over HTTPS), stored only as SHA-256; 8 h maximum and 60 min idle. 5 failures lock a username for 15 minutes, whether or not it exists. Unknown users take the same verification time.
**Rules:** username `[a-z0-9._]{3,30}`, stored lower case; password 8–200 characters with a letter and a digit; full name up to 100. Deactivation or password reset ends that user's sessions. The last active admin cannot be demoted or deactivated (advisory lock).
**Pages:** Login, Users, User form.

## EP-02 Asset registration and editing
**Data:** `asset`, `asset_photo`, `asset_history`.
**API:** `POST /api/assets`, `PUT /api/assets/:id` (multipart; admin, data_entry); `DELETE /api/assets/:id`, `POST /api/assets/:id/restore` (admin); `GET /api/photos/:file` (session).
**Design:** number `GA-000001` from a database sequence; coordinates rounded to 6 decimals; one transaction per write. Check order: fields → province → geofence → photos → nearby.
**Rules:** name required, up to 150; notes up to 1,000; status `good|maint|out`; 1–3 photos, JPEG or PNG, up to 10 MB each, re-encoded to JPEG quality 80, longest side 1600 px. Nearby = same category within the category's distance; the first save returns 409 with up to 5 assets and saves only with `confirm_nearby=true`. Editing needs the current `version`, else 409.
**Pages:** Asset form with map picker, GPS, photo slots, nearby and conflict dialogs.

## EP-03 Asset list, search, filters and details
**API:** `GET /api/assets` (25 per page, newest first), `GET /api/assets/:id`.
**Design:** search matches asset number or normalized name; filters: category, status, district, municipality (spatial `ST_Covers`), registration date range in Riyadh time. Deleted assets and their photos are visible to the admin only.
**Pages:** Asset list, Asset details. The list and map share one filter state.

## EP-04 Interactive map
**Data/API:** `GET /api/assets/map` returns compact column/row arrays for all matching assets.
**Design:** ArcGIS Maps SDK 4.34, Esri hybrid base map (no key); markers differ by status in colour and shape; clustering only at scales smaller than 1:50,000; boundary layers come live from the organization's ArcGIS service, are loaded only when switched on, retried once after 2 s, then a notice is shown.
**Pages:** Map with filter panel, asset card, group list.

## EP-05 Categories
**Data:** `category`. **API:** `GET /api/categories` (session); `POST|PUT|DELETE` (admin, data_entry).
**Rules:** Arabic and English names required, up to 60, unique after normalization; nearby distance 1–100 m, default 10. A category used by any asset, deleted ones included, cannot be deleted (409 with the count). Three categories are seeded.

## EP-06 Dashboard
**API:** `GET /api/dashboard?municipality=1,2` (admin).
**Design:** computed on request: total, by status, by category, top 10 municipalities, assets per month for 12 months, added in the last 30 days, 5 most recent. The municipality filter limits every figure. No cache.

## EP-07 CSV import and Excel template
**Data:** `import_job`. **API:** `GET /api/imports/template.xlsx`, `POST /api/imports`, `GET /api/imports/:id`, `GET /api/imports/:id/report.csv` (admin, data_entry; a user sees only their own report, the admin all).
**Design:** upload is a CSV plus photos or ZIP files; returns 202 and runs in the background; progress saved every 25 rows. Each row goes through the same create logic as the form.
**Rules:** up to 10,000 rows, CSV up to 10 MB, upload up to 500 MB; UTF-8 or Windows-1256; required columns `name, category, status, latitude, longitude`; an exact duplicate (same category, location and normalized name) is not saved; nearby assets are saved and flagged; photos are optional for imported rows. CSV report cells that could run as formulas are prefixed.

## EP-08 Geofencing
**Data:** `boundary`, `user_district`. **API:** `GET /api/boundaries?layer=`, `GET /api/boundaries/status`, `POST /api/boundaries/refresh` (admin).
**Design:** every asset must be inside the Eastern Province. A geofenced Data Entry user can add or import only inside their districts; on edit both the old and new positions must be inside (403). Without loaded boundaries the check refuses (503). Boundaries are copied from the map service in one transaction and verified against the service's counts.

## EP-09 Asset history and deleted assets
**API:** `GET /api/assets/:id/history`, `GET /api/assets/deleted` (admin).
**Design:** delete is soft (`deleted_at`, `deleted_by`). Every create, edit, import, delete and restore writes a history row with old and new values. The application database account can only insert and read history.

## EP-10 Language and layout
**Design:** Arabic (right-to-left, default) and English; language saved per user and on the device; Arabic-Indic digits; Hijri (Umm al-Qura) and Gregorian dates; light, dark and system themes saved per device; phone width from 360 px.

## EP-11 Operations
**Design:** Docker Compose services `db`, `app`, `caddy`, `backup`; health checks; migrations run at app start; HTTPS with a local certificate; nightly `pg_dump` and photo archive at 02:00, 7 copies kept; documented restore. A native Windows path is described for servers without Docker.

## Known limitations of the current build
1. An import runs inside the app process; a restart leaves the job unfinished and it is not resumed.
2. Anyone who knows a username can lock it for 15 minutes; there is no per-address rate limit.
3. Removing a photo deletes the file; history keeps only its name.
4. Boundaries update only when an admin refreshes them.
5. The history action type `status` exists but is unused: status changes are recorded as `edit`.
6. The base map and boundary layers need internet access.
7. Backups stay on the same machine unless copied elsewhere.
