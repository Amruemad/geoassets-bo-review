# V2-T10 Pre-Drop Reference Check

Date: 2026-12-21
Branch: `release/2.0.0`
Backup before drops: `geoassets-20261221-124317` (4.7M, `db.dump: OK`, `photos.tar: OK`, `restore-drill` PASS into `geoassets_drill`).

## 1. Codebase search (`git grep`)

Command run:

```text
git grep -n -E "geofence_on|user_district|nearby_distance_m|asset_history|import_job|ga_norm_ar|sub_municipality|municipality|province" -- app/server/src app/server/migrations app/web/src app/shared/src app/server/test
```

### Runtime source (`app/server/src`, `app/web/src`, `app/shared/src`)

| Target | Hits in runtime source | Action |
|---|---|---|
| `geofence_on` | **0** | Safe to drop column + `app_user_geofence_role` check |
| `user_district` | **0** | Safe to drop table |
| `nearby_distance_m` | **1 comment only** (`app/server/src/modules/assets/service.ts:25`) | Safe to drop column + check |
| `asset_history` | **0** | Safe to drop table + `asset_history_asset_idx` |
| `import_job` | **0** | Safe to drop table |
| `province`, `municipality`, `sub_municipality`, `district` | **0** | Safe to delete non-`country` rows from `boundary` and tighten `boundary_layer_check` |
| `asset_photo` `position > 1` | `app/server/src/modules/assets/view.ts:49` uses `ORDER BY position LIMIT 1`; writes use `position = 1` | Safe to delete rows with `position > 1` and tighten `asset_photo_position_check` |
| **`ga_norm_ar`** | **1 active SQL use** (`app/server/src/modules/assets/list.ts:69`: `lower(ga_norm_ar(a.name)) LIKE ...`) + mirror comment in `app/shared/src/arabic.ts:10` | **KEPT** — still required for Arabic asset name search |

### Scripts (`app/scripts`)

| File | Hit | Action |
|---|---|---|
| `app/scripts/safety/restore-drill.sh:12,33` | `asset_history` in `TABLES` and `DRILL_SIMULATE_LOSS` | Update in V2-T10 (remove `asset_history` from `TABLES`; simulate loss on `asset_photo`) |

### Server tests & helpers (`app/server/test`)

| File | References | Action |
|---|---|---|
| `app/server/test/helpers.ts:127` | `DELETE FROM user_district` | Remove in V2-T10 |
| `app/server/test/assets-helpers.ts:54,61,67,277,282` | `nearby_distance_m`, `asset_history`, `setDistance`, `historyOf`, `historyCount` | Update/remove in V2-T10 |
| `app/server/test/assets-access.test.ts` | `historyCount`, `historyOf` | Remove in V2-T10 |
| `app/server/test/assets-create.test.ts:191,347` | `geofence_on`, `addCategory(..., 25)`, `setDistance`, `historyOf` | Update/remove in V2-T10 |
| `app/server/test/assets-edit.test.ts` | `historyCount`, `historyOf`, legacy 3-photo seed test | Update/remove in V2-T10 |
| `app/server/test/dashboard.test.ts:28-29` | `addCategory(..., 10)` | Update call signature in V2-T10 |
| `app/server/test/app-role.test.ts:37-44` | `asset_history` insert/update/delete grant checks | Update in V2-T10 to verify `geo_app` grants on live tables |
| `app/server/test/migrations.test.ts` | `001_init` assertions referencing dropped tables/index/column | Update in V2-T10 to verify current schema after `007_contract_drops.sql` |
| `app/server/test/migration-003-roles.test.ts` | `geofence_on`, `user_district`, dropped tables in `tableCounts` | Update `backToRelease121` in V2-T10 |
| `app/server/test/permission-matrix.test.ts:84,87,97` | `nearby_distance_m` in test payloads / helper SQL | Remove `nearby_distance_m` in V2-T10 |
| `app/server/test/permissions.test.ts:57-58` | `geofence_on` and `asset_history` in snapshot | Remove in V2-T10 |
| `app/server/test/users.test.ts:147-149,209` | Direct SQL checks on `geofence_on` and `user_district` | Remove direct dropped-column/table assertions in V2-T10 (API ignore checks remain) |
| `app/server/test/auth.test.ts:185` | `UPDATE app_user SET geofence_on = false` | Remove SQL update in V2-T10 (API omission check remains) |

### Note on `app/web/test` and `tools/`

- `app/web/test/{asset-form,assetList,map-page}.test.tsx` contain unused mock property `nearby_distance_m: 10` on fixture objects — harmless at runtime; clean up only if needed.
- `tools/qa/*` and `tools/seed/seed-10k.mjs` are historical QA/seed scripts (`seed-10k.mjs` will be addressed if used during V2-T11 perf benchmark).

## 2. Pre-drop database state (`geoassets-db-1`, database `geoassets`)

| Table / slice | Row count before `007_contract_drops.sql` | Expected after `007_contract_drops.sql` |
|---|---:|---:|
| `app_user` | 25 | 25 |
| `category` | 11 | 11 |
| `asset` | 331 | 331 |
| `asset_photo` (all) | 302 | 298 |
| `asset_photo` (`position = 1`) | 298 | 298 |
| `asset_photo` (`position > 1`) | 4 | 0 (dropped) |
| `asset_history` | 589 | table dropped |
| `user_district` | 20 | table dropped |
| `import_job` | 38 | table dropped |
| `boundary` (`layer = 'country'`) | 1 | 1 |
| `boundary` (`layer <> 'country'`) | 481 | 0 (deleted) |
| `session` | 0 | 0 |

Extra `asset_photo` rows (`position > 1`) to be removed from `geoassets` DB (files to check/remove on disk after commit):

| `id` | `asset_id` | `asset_no` | `position` | `file_name` |
|---:|---:|---|---:|---|
| 2 | 1 | `GA-000001` | 2 | `69daec45-a84a-4e11-94d2-0add2e8b202a.jpg` |
| 158 | 50173 | `GA-050173` | 2 | `6d273ac0-9e69-4e98-8eef-bfb27d6ec487.jpg` |
| 160 | 50174 | `GA-050174` | 2 | `52e82607-0c10-4114-aed8-87dd2f437422.jpg` |
| 162 | 50175 | `GA-050175` | 2 | `932b39f9-99fc-4171-a195-afc8249e0a4f.jpg` |
