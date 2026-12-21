# HO-035 — V2-T10 Developer to Lead

- **Task:** V2-T10 Contract migration (`007_contract_drops.sql`)
- **Date:** 2026-12-21
- **Status:** `AI REVIEWED – ACCEPTED (not an approval)`

## Summary
- Audited all drop candidates in `docs/04-implementation/v2-drop-check.md` (kept `ga_norm_ar` for Arabic asset name search).
- Added and applied `app/server/migrations/007_contract_drops.sql` across clean test DB, dev DB (`geoassets`), and a scratch copy of release 1.2.1 (`geoassets-pkg-db-1` → `geoassets_121_drill`, untouched source).
- Updated `app/scripts/safety/restore-drill.sh` (removed `asset_history`, simulate loss on `asset_photo`).
- Cleaned dropped-schema references from server test helpers/tests and added `migration-007-contract.test.ts`.
- Verified `npm run photos:sweep` cleaned the 4 orphaned photo files dropped from `asset_photo` (`position > 1`).

## Evidence
- Pre-T10 backup: `geoassets-20261221-124317` (4.7M, checksums OK, `restore-drill` PASS).
- Pre-T10 full suite #1: 69/69 files, 888/888 tests passed (`shared` 15, `server` 519, `web` 354).
- Dev DB row counts: `app_user=25`, `category=11`, `asset=331`, `asset_photo=298`, `boundary_country=1`, `boundary_other=0`, `session=0`.
- 1.2.1 upgrade drill: `app_user=1`, `category=3`, `asset=10001`, `asset_photo=1`, `boundary_country=1`, `boundary_other=0`.
- `npm run lint` clean; `npm run build` clean; targeted server tests 14/14 files, 334/334 tests passed.

## Next
- Proceed directly to **V2-T11** (full suite #2, defect retests, perf benchmark 10k + 50k info, traceability, version 2.0.0, docs/guides/release notes/QA report/BO summary, `dist/geoassets-2.0.0.zip`).
