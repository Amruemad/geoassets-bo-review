# HO-031: Developer to Lead — TASK-034-T6 (Categories cleanup and unique indexes)

| Field | Value |
|---|---|
| Task | [TASK-034-T6-categories.md](../tasks/TASK-034-T6-categories.md) |
| Status | SUBMITTED |
| Start | 2026-12-21 11:28:29 |
| End | 2026-12-21 11:31:18 (~2 min 49 s) |
| Branch | `release/2.0.0` |

## Summary
- Ran read-only `npm run categories:duplicates` first → **No category name collisions.**
- Added `app/server/migrations/006_category_unique_expand.sql` (numbered `006` because `003`–`005` exist): verifies zero collisions inside the transaction (aborts without changes if any exist), replaces `category_name_ar_key` with `btrim(name_ar)` (Arabic as typed) and `category_name_en_key` with `lower(btrim(name_en))`. Column `nearby_distance_m` stays until V2-T10.
- Removed `nearby_distance_m`, `DEFAULT_DISTANCE`, and `parseDistance` from `categories/rules.ts`, `categories/service.ts`, `Categories.tsx`, `validation.ts`, `AssetList.tsx`, and removed unused distance keys from server/web messages (`nearby.m` kept because `NearbyDialog` uses it).

## Verification
- `npm run lint` & `npm run build` (`shared`, `server`, `web`) → passed.
- Acceptance grep (`nearby_distance_m` in `app/server/src` & `app/web/src`) → 0 code references (only 1 comment in `assets/service.ts`).
- Server targeted tests (5 files: `migration-006-categories`, `categories`, `categories-duplicates`, `arabic-sql`, `permission-matrix`) → 98/98 passed.
- Web targeted tests (3 files: `categories`, `validation`, `i18n`) → 31/31 passed.
