# HO-030: Developer to Lead — TASK-034-T5 (Asset rules, idempotent create, photo consistency)

| Field | Value |
|---|---|
| Task | [TASK-034-T5-asset-rules.md](../tasks/TASK-034-T5-asset-rules.md) |
| Status | SUBMITTED |
| Start | 2026-12-21 10:37:51 |
| End | 2026-12-21 11:27:51 (~50 min, incl. pause) |
| Branch | `release/2.0.0` |

## Summary
- **Asset rules:** `NAME_MAX = 100` (server & web); `MAX_PHOTOS = 1` / `PHOTO_MAX = 1` / `MAX_UPLOADS = 2`; `MAX_PHOTO_BYTES = 5 MB`; fixed nearby radius `FIXED_NEARBY_RADIUS_M = 10` (no read of `category.nearby_distance_m` anywhere in assets/nearby/place).
- **Dates & display:** Gregorian `DD/MM/YYYY` in `Asia/Riyadh` with Arabic-Indic digits in AR; removed all Hijri code, tooltips, and attributes; removed `created_by`, `updated_by`, `deleted_by`, `deleted_at` from `AssetView` and all web views (`AssetDetails`, `AssetFormPage`, `MapAssetCard`). Legacy assets with extra photos return `LIMIT 1` (position 1).
- **Migration `005_asset_request_id.sql`** (numbered `005` because `003` and `004` were already applied): additive, re-runnable `asset.request_id uuid` + partial unique index `asset_created_by_request_id_uq (created_by, request_id) WHERE request_id IS NOT NULL`. Applied to both test and dev databases.
- **Duplicate-safe create:** `request_id` accepted on `POST /api/assets` (generated via `crypto.randomUUID()` when the web form opens, reused across retries & nearby confirmation, Save disabled while pending). Repeat returns the same asset with 201 even if `confirm_nearby` differs. Fixed a real concurrent race condition caught by the 5x parallel create test by re-checking `(created_by, request_id)` inside the committing transaction and before returning `409 nearby`.
- **Photo consistency & recovery sweep:** atomic temp+rename (`savePhotoFile`) before DB transaction; new file deleted on rollback/failure; old file deleted best-effort after commit with warning logged on unexpected failure; added `app/server/src/modules/photos/sweep.ts`, `cli/photos-sweep.ts`, `npm run photos:sweep`, startup + nightly timer (`unref`).

## Verification
- `npm run lint` → passed.
- `npm run build` (`shared`, `server`, `web`) → passed (plus `tsc --noEmit` on server after final edit).
- Server targeted tests (9 files: `migration-005-request-id`, `photos-sweep`, `assets-create`, `assets-edit`, `assets-access`, `assets-list`, `permission-matrix`, `categories`, `categories-duplicates`) → 221/221 passed (including 50/50 `assets-create` after race fix).
- Web targeted tests (11 files: `format`, `assetDates`, `asset-form-rules`, `asset-submit`, `asset-form`, `assetDetails`, `assetList`, `map-page`, `dashboard`, `chartMath`, `i18n`) → 134/134 passed.
- Acceptance grep: `nearby_distance_m` only remains in `modules/categories/` (removed in T6) and one comment; zero Hijri code/keys; zero `created_by`/`updated_by` in web src.

## Notes
- `005_asset_request_id.sql` was used instead of `003B` because `003_roles_expand.sql` and `004_country_layer_expand.sql` were already applied.
- Extra photos (`position > 1`) and `category.nearby_distance_m` column remain untouched until V2-T10.
