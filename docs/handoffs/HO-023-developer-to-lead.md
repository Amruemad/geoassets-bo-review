# HO-023: V2-T1 roles and users (Developer to Lead)

From: Developer   To: Lead   Ref: TASK-034-T1   Type: Handoff   Status: SUBMITTED
Branch `release/2.0.0`. Nothing committed, pushed or staged by me. Node 24.24.0 by path. No secret printed or written.

Time (workstation clock, `date`): start Sun 2026-12-20 15:52:47 EST, end 16:26:14 EST (about 34 min).
Team board: read before starting and before submitting; nothing was addressed to Developer or All that was still open (ACK).

## What changed
- **Roles**: `ROLE` is `admin | viewer` (`shared/src/enums.ts`). Every write route that allowed `data_entry` (assets create and edit, categories, import) is now admin only. Unknown role in a users request: 422 `msg.required` on `role` (unchanged code path, tested with `data_entry`, `Admin`, empty, null, number).
- **Users API** (`users/service.ts`, `auth/routes.ts`, `core/session.ts`): create takes username, full name, role, password; edit takes role and active; `geofence_on` and `districts` in a body are ignored. `GET/POST/PUT /api/users`, `POST /api/auth/login`, `GET /api/auth/me` no longer return `geofence_on` or `districts`. The old column and table are not read or written. argon2id, sessions, lockout, Origin check, last-administrator rule, session end on deactivation and on password reset are untouched (their tests pass unchanged).
- **Migration `003_roles_expand.sql`** (additive, one transaction, touches only `app_user`): lists the `data_entry` users with `RAISE NOTICE`, converts them to `viewer` (and sets their `geofence_on` to false, because the old check `NOT geofence_on OR role='data_entry'` would refuse them otherwise), replaces `app_user_role_check` with `admin, viewer`, adds `must_change_password boolean NOT NULL DEFAULT false`. `geofence_on`, `user_district` and `app_user_geofence_role` stay for V2-T10.
- **Migration output** (`migrate.ts`, `cli/migrate.ts`): `migrate()` has a new optional `onNotice` and the CLI prints notices, so the converted users appear in the command output. Needed to meet "list them in the migration output". Test added.
- **No geofence anywhere** (see list below): the place check is now only "inside the Eastern Province".
- **Web**: `permissions.ts` (two roles; every former writer route is admin only), `UserForm.tsx` (two roles, no geofence section, no district picker or district fetch), `Users.tsx` (no geofence column), `validation.ts`, `auth.tsx` (user has no `geofence_on` or `districts`). Removed the code that read the user's districts: `districts.ts` deleted; the user-districts outline in `PickerMap.tsx`; the geofence banner and `districts` prop in `AssetFormPage.tsx`; the `geofence` failure kind in `submit.ts`; the "outside your districts" note in `AssetDetails.tsx`. Removed i18n keys in both languages (key parity test passes): `role.data_entry`, `role.data_entry_desc`, `geofence.*`, `geofencing`, `assigned_districts`, `asset.outside_my_districts*`, `msg.geofence_blocked`, `msg.geofence_role_invalid`, `msg.select_district`, `msg.import_outside_districts`, `import.outside_districts`; the Data Entry sentence in `msg.import_help_province` (both languages, web and server). Server messages: same removals.

## Where code still reads the old geofence data until its own task (answer to "list every such place")
Nothing reads `app_user.geofence_on` or `user_district` any more except:
1. `server/src/modules/boundaries/checks.ts` `isInsideUserDistricts`: now called by no route (dead); covered by `boundaries-checks.test.ts`, which only inserts its own `user_district` rows. Goes with the boundary code (V2-T3 / T10).
2. The database objects themselves (column, table, geofence check): V2-T10.
Other grep hits of the word "district" are the **boundary** features, not user geofencing, and belong to V2-T3 / V2-T8: `assets/list.ts` district filter, web `AssetList.tsx`, `FilterFields.tsx`, `filterStore.ts`, `MapFilters.tsx`, `MapPage.tsx` layer switch `layer.districts`. In the import code I removed only the dead branch that mapped the geofence error (`imports/run.ts` one `case` line) and the `isGeofenced` guard in `imports/routes.ts`; the rest of the import code is untouched.

Acceptance grep result (`grep -ri "data_entry|data entry|geofence_on|districts"` on `server/src web/src shared/src`): server and shared show only the two lists above (`checks.ts`, and the district filter in `list.ts`); web shows only the district filter and layer files above. No hit in role definitions, validation, users routes, UI or messages. One exception on purpose: `web/src/i18n` still has the keys `district` and `layer.districts` (boundary features).

## Migration on the development database
- 2026-12-20 `npm run backup`: `OK backup geoassets-20261220-172232 (3.6M)`, `db.dump: OK`, `photos.tar: OK` (folder in git-ignored `app/data/backups/`).
- `npm run restore-drill`: **PASS** (live DB untouched): app_user 25/25, category 11/11, asset 331/331, asset_photo 302/302, asset_history 589/589, boundary 481/481, session 0/0, photo files 302/302.
- Counts before and after `npm run db:migrate` (equal for every table): app_user 25, category 11, asset 331, asset_photo 302, asset_history 589, boundary 481, user_district 20, import_job 38, session 0. Roles before: admin 1, data_entry 22, viewer 2; after: admin 1, viewer 24; `geofence_on` true: 19 to 0.
- Output: `003_roles_expand: converted to viewer: smoke_de, smoke_sara, smoke_g020241, smoke_g020270, smoke_g024903, smoke_geo, smoke_g032038, smoke_g081960, smoke_g082079, smoke_g082201, smoke_g082375, smoke_g082400, smoke_g082428, smoke_g082453, smoke_g082521, smoke_g083481, smoke_g083502, smoke_g083523, smoke_g089461, qa110_geo, qa110_de, qa110_us041` (22 users, all smoke or QA fixtures), then `Applied: 003_roles_expand.sql`.
- The dev database has only one administrator (the 22 converted users were test accounts). The 20 `user_district` rows stay until V2-T10.

## Tests
Written first (watched fail, then green): `users.test.ts` (rewritten), `permissions.test.ts`, `auth.test.ts`, `messages.test.ts`, new `migration-003-roles.test.ts`, new `permission-matrix.test.ts`; `me-districts.test.ts` deleted; web `users`, `permissions`, `guard`, `validation`, `i18n` rewritten (the web UI edits were made before their test edits; allowed for layout, and the tests cover the result).
- **Matrix** (`server/test/permission-matrix.test.ts`): 31 routes, each as anonymous, viewer and admin (94 cases): admin 2xx, viewer 403 or 2xx where allowed, anonymous 401 (public: health, login), refused calls change nothing (table counts and password hashes checked). A completeness test reads every `app.get/post/put/delete` in `src/modules` and fails if a route is missing from the table. Dashboard stays admin only (viewer 403) until V2-T7. The photo route returns 404 for a seeded row with no file on disk (guard passed), accepted in the test.
- **Migration test**: runs the real file inside a rolled-back transaction on a database put back to its release 1.2.1 shape: converts seeded `data_entry` users (one geofenced), lists them, leaves admin and viewer alone, counts of nine tables equal, check refuses `data_entry` afterwards, `must_change_password` defaults false, old column and table still there.
- Fixtures: `createUser` default role is `viewer`; the asset "world" has `admin`, `admin2`, `admin3`, `viewer` (the former Data Entry users became extra administrators); geofence tests were replaced by "no geofence" tests.

Results on Node 24.24.0:

| Check | Result |
|---|---|
| `npx eslint .` | clean |
| `npm run build` (tsc server, shared, web; vite build) | pass |
| shared | 15 passed |
| server | 610 passed (34 files); was 551 |
| web | 427 passed (36 files); was not recorded before |

One earlier full server run showed one failure (`still refuses when no province is loaded`), caused by boundary rows my new matrix test had left in the test database in a first, since fixed version (it now clears boundaries before and after). Two later full runs were green.

## Files
Server: `migrations/003_roles_expand.sql` (new), `src/migrate.ts`, `src/cli/migrate.ts`, `src/core/session.ts`, `src/core/messages/{ar,en}.json`, `src/modules/{assets/place,assets/routes,assets/service,assets/view,auth/routes,categories/routes,imports/routes,imports/run,users/service}.ts`. Shared: `src/enums.ts`, `test/enums.test.ts`. Web: `src/{auth.tsx,permissions.ts,validation.ts}`, `src/districts.ts` (deleted), `src/map/PickerMap.tsx`, `src/pages/{UserForm,Users,Categories}.tsx`, `src/pages/asset-form/{AssetFormPage.tsx,submit.ts}`, `src/pages/assets/AssetDetails.tsx`, `src/pages/import/ImportPage.tsx` (comment), `src/pages/map/MapAssetCard.tsx` (comment), `src/i18n/{ar,en}.json`. Tests: about 45 files under `server/test` and `web/test` (see `git status`; `me-districts.test.ts` and `picker-districts.test.ts` deleted, `migration-003-roles.test.ts` and `permission-matrix.test.ts` new).

## How to run
From `app/` with `C:\Users\Lenovo\AppData\Local\nvm\v24.24.0` first on PATH: `npx eslint .`, `npm run build`, `npm test -w @geoassets/shared|server|web`. The test database is migrated automatically by the test setup. For a development database: `npm run backup`, `npm run restore-drill`, `npm run db:migrate`.

## Known limitations and questions
1. Unreachable code left on purpose until its task: `loadReport` still lets an administrator read any report and a non-admin only their own (no non-admin can import now); import reason keys for the removed geofence are gone but the rest of the import is intact (V2-T2).
2. `must_change_password` is added and defaults false; nothing reads or sets it in this task (the recovery task will).
3. The permission matrix lists routes that later tasks remove (import, history, deleted, boundaries); their rows must be deleted with them (the completeness test will tell).
4. Question for the Lead: web `UserForm` edit sends only `{ role }`; username and full name stay read-only as before. No change requested.
5. A test row in `permission-matrix.test.ts` runs a real import and a boundary refresh with the fixture service; both clean up after themselves.
