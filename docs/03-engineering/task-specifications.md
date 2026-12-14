# Task-level technical specifications

> **Written on 2026-12-14 from the implemented solution (release 1.2.1).** These are as-built specifications, not the plan that guided the build. No task-level estimates were made beforehand, so none are given.
> Designs: [feature-level solution design](feature-design.md) · Order and dependencies: [plan](plan.md)

Test files named below are part of the implementation and are not in this review copy.

## TASK-006 Scaffold
- **Implementation:** monorepo with `shared`, `server`, `web`, `docker`; migrations applied in order and recorded in `schema_migrations`; configuration from environment variables, validated at start (`DATABASE_URL`, `APP_DB_PASSWORD`, `PORT`, session and lockout limits).
- **Components and data:** all tables, spatial (GiST) indexes, the restricted role `geo_app`, three seeded categories.
- **Security and exceptions:** the app connects as `geo_app`; central error handler; start fails on invalid configuration.
- **Depends on:** nothing.
- **Tests:** migrations, app-role, config, health, reset-guard.
- **Done when:** a clean database migrates, `/api/health` answers, lint and tests pass.

## TASK-007 Authentication and users
- **Implementation:** session store, `requireSession` and `requireRole` guards, login throttle, user service in transactions.
- **API:** `login {username, password}` → `{user}`; `POST /api/users {username, full_name, role, password, geofence_on?, districts?}` → 201; `PUT /api/users/:id {role?, active?, geofence_on?, districts?}`.
- **Validation and security:** see EP-01 in the design.
- **Exceptions:** 401 `msg.login_failed`, 429 `msg.account_locked`, 422 `msg.username_taken`, `msg.last_admin`, `msg.geofence_role_invalid`.
- **Depends on:** 006.
- **Tests:** auth, lockout, users, permissions, create-admin, no-secrets-in-logs.
- **Done when:** a non-admin gets 403 on every user route and a deactivated user loses access at once.

## TASK-008 Boundaries and categories
- **Implementation:** loader reads four layers (province, municipality, sub-municipality, district) page by page (2,000), translates coded names, merges features sharing a key, repairs geometry, upserts in one transaction; category service.
- **Data contract:** boundary key = (layer, municipality code, code); features without code, Arabic name or geometry are skipped and reported.
- **Exceptions:** unreachable service or count mismatch → 503 and nothing changes; duplicate category → 422; category in use → 409.
- **Depends on:** 006.
- **Tests:** boundaries-loader, boundaries-checks, boundaries-routes, categories, arabic-sql.
- **Done when:** loaded counts are reported per layer and a failed load leaves the previous data.

## TASK-009 Assets API
- **Implementation:** multipart form parsing; field validation; province and geofence checks; photo processing with sharp; nearby query on geography distance; row lock and `version` on edit; history in the same transaction.
- **API:** create fields `name, category_id, status, latitude, longitude, notes?, confirm_nearby?, photos[]`; edit adds `version` and `keep_photos`. Response `{asset}`, or 409 `{code, message, nearby:[{id, asset_no, name, distance_m}]}`.
- **Exceptions:** 422 field, province and photo messages; 403 geofence; 409 edit conflict; 404 unknown or deleted. Photo files are removed if the transaction fails.
- **Depends on:** 007, 008.
- **Tests:** assets-create, assets-edit, assets-access, assets-list, asset-places, asset-number, history-role.
- **Done when:** each role gets the permitted result on every route and each change has one history row.

## TASK-010 Application shell, login and administration pages
- **Implementation:** routes and a role table in `permissions.ts`; authentication context; API client that handles 401 and 403; Arabic/English resources; theme; Users, User form, Categories pages.
- **Validation:** client checks repeat the server rules; the server decides.
- **Exceptions:** network failure shows `msg.load_failed`; a forbidden page shows the no-permission screen.
- **Depends on:** 007, 008, design.
- **Tests:** login, account, guard, permissions, users, categories, i18n, theme.
- **Done when:** navigation shows only permitted pages in both languages.

## TASK-011 Asset list, details, history and deleted assets
- **Implementation:** shared filter store, 250 ms search delay, URL-hash filters from the dashboard, delete and restore dialogs.
- **API:** `GET /api/assets?q&category&status&district&municipality&from&to&page`; history and deleted endpoints.
- **Exceptions:** 400 invalid filter; 422 invalid date range.
- **Depends on:** 009, 010.
- **Tests:** filters, assetList, assetDetails, assetDates, history, deleted, statusShape.
- **Done when:** a viewer can search and open details but sees no write, history or deleted actions.

## TASK-012 Map and asset form
- **Implementation:** ArcGIS SDK map, client clustering, live boundary layers with retry, asset card; form with coordinate inputs, map picker (starts at Dammam), device GPS (15 s timeout), photo slots, nearby, conflict and geofence messages.
- **Exceptions:** location denied, timed out or unavailable; base map or boundary service failure shows a notice and the page stays usable.
- **Depends on:** 009, 010.
- **Tests:** map-page, map-cluster, map-data, map-coords, map-resilience, asset-map-basemap, asset-form, asset-form-rules, asset-submit, geolocation, picker-districts.
- **Done when:** an asset can be added from map, typed coordinates or GPS, and all matching assets appear on the map.

## TASK-013 CSV import and template
- **Implementation:** streamed upload to a temporary folder, ZIP reading with entry and size limits, row processing through the asset service, report as JSON and CSV, Excel template with drop-down lists.
- **Validation and security:** limits in EP-07; only base file names are used from ZIP entries; temporary files are always removed.
- **Exceptions:** whole file refused (422 or 413) with a reason: no CSV, unreadable, semicolon separator, missing column, no rows, too many rows, bad ZIP; row errors reject only that row.
- **Depends on:** 009.
- **Tests:** imports-csv, imports-rows, imports-photos, imports-access, imports-template, imports-timing.
- **Done when:** every row appears once in the counts as saved, saved with nearby, duplicate or rejected.

## TASK-014 Dashboard, operations and performance
- **Implementation:** dashboard queries and charts; Docker images and Compose; Caddy with pre-compressed static files; backup and restore scripts; 10,000-asset seed.
- **API:** `GET /api/dashboard?municipality=` (admin).
- **Exceptions:** 400 invalid municipality list; a failed backup is logged and retried the next day.
- **Depends on:** 009, 012.
- **Tests:** dashboard (server and web), chartMath; performance measured with 10,000 assets.
- **Done when:** one command starts the stack over HTTPS, a backup restores, and list, search, map and dashboard meet the 2–3 s targets.
