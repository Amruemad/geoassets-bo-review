# TASK-034-T10 — Contract migration (drops)

- **Status:** `AI REVIEWED – ACCEPTED (not an approval)` (awaiting BO acceptance for release 2.0.0)
- **Date:** 2026-12-21
- **Branch:** `release/2.0.0`
- **Pre-T10 backup:** `geoassets-20261221-124317` (4.7M, `db.dump: OK`, `photos.tar: OK`, `restore-drill` PASS)
- **Pre-T10 full suite #1:** shared 15/15 (3 files), server 519/519 (32 files), web 354/354 (34 files) — **888/888 passed**

## Changes

1. **Pre-drop reference check:** Recorded in [v2-drop-check.md](../04-implementation/v2-drop-check.md). Confirmed `0` runtime references to all dropped tables/columns and confirmed `ga_norm_ar` **is kept** for asset name search (`list.ts:69`).
2. **Contract migration:** Added `app/server/migrations/007_contract_drops.sql` (single transaction):
   - Deletes `asset_photo` rows with `position > 1` (logs filenames) and tightens `asset_photo_position_check` to `CHECK (position = 1)`.
   - Drops tables `user_district`, `asset_history` (and `asset_history_asset_idx`), `import_job`.
   - Drops `app_user_geofence_role` constraint and `app_user.geofence_on` column.
   - Drops `category.nearby_distance_m` column (and its check constraint).
   - Deletes non-`country` rows from `boundary` and tightens `boundary_layer_check` to `CHECK (layer = 'country')`.
   - Keeps `ga_norm_ar` and preserves `geo_app` least-privilege grants (no access to `schema_migrations`).
3. **Backup drill script:** Updated `app/scripts/safety/restore-drill.sh` to remove `asset_history` from `TABLES` and simulate loss on `asset_photo`.
4. **Tests & helpers updated:** Cleaned dropped-schema references in `helpers.ts`, `assets-helpers.ts`, `assets-access.test.ts`, `assets-create.test.ts`, `assets-edit.test.ts`, `dashboard.test.ts`, `permission-matrix.test.ts`, `permissions.test.ts`, `users.test.ts`, `auth.test.ts`, `app-role.test.ts`, `migrations.test.ts`, `migration-003-roles.test.ts`. Added `migration-007-contract.test.ts`.

## Verification

- **Clean test DB:** `NODE_ENV=test npm run db:reset:test` applied `001`–`007` cleanly.
- **Dev DB (`geoassets-db-1`, `geoassets`):** Applied `007_contract_drops.sql` → deleted 4 extra `asset_photo` rows and 481 non-country `boundary` rows. Row counts match expected: `app_user=25`, `category=11`, `asset=331`, `asset_photo=298` (298 distinct assets), `boundary(country)=1`, `boundary(other)=0`, `session=0`. `npm run photos:sweep` deleted the exact 4 orphaned photo files (`{"deletedOrphans":4,"deletedTemps":0,"missingFiles":[],"keptRecent":0}`).
- **Release 1.2.1 → 2.0.0 upgrade drill (`geoassets_121_drill`, copied from `geoassets-pkg-db-1`, source untouched):** Applied `003`–`007` + `loadCountry`. Counts before/after: `app_user 1→1`, `category 3→3`, `asset 10001→10001`, `asset_photo 1→1`, `boundary(country) 0→1`, `boundary(other) 481→0`. Scratch DB dropped.
- **Lint & build:** `npm run lint` clean; `npm run build` clean across all workspaces.
- **Targeted server tests:** 14/14 files, 334/334 tests passed.
