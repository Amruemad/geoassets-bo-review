# GeoAssets 2.0.0 — QA Verification Report

- **Release:** `2.0.0` (branch `release/2.0.0`, TASK-034 V2-T0 → V2-T11)
- **Date:** 2026-12-21
- **Environment:** Windows 11 (`10.0.26300`, x64), 13th Gen Intel Core i7-13650HX (20 logical cores), 23.8 GB RAM, Node.js `v24.24.0`, Docker PostgreSQL 16 + PostGIS 3.4 (`geoassets-db-1`)
- **Overall Automated Status:** **PASS** — **ready for the BO's acceptance**
- **Pending Human-Only Checks:** (1) Visual design review of `docs/02-product-design/screenshots-v2/` (**PENDING**), (2) Real-phone HTTPS check (**PENDING — requires physical phone**), (3) Written BO acceptance of 2.0.0 (**PENDING**)

---

## 1. Automated Verification Summary

### Full Test Suite #1 (Pre-T10 Gate — 2026-12-21 11:42–11:45)
| Workspace | Test Files | Tests | Duration | Status |
|---|---:|---:|---:|---|
| `@geoassets/shared` | 3 / 3 | 15 / 15 | 0.46 s | PASS |
| `@geoassets/server` | 32 / 32 | 519 / 519 | 112.34 s | PASS |
| `@geoassets/web` | 34 / 34 | 354 / 354 | 5.23 s | PASS |
| **Total** | **69 / 69** | **888 / 888** | — | **PASS** |

### Full Test Suite #2 (Release 2.0.0 Final — after sweep guard & review fixes, 2026-12-21 12:59–13:05)
- `npm run lint`: **PASS** (0 errors, 0 warnings)
- `npm run build` (`shared`, `server`, `web`): **PASS**
| Workspace | Test Files | Tests | Duration | Status |
|---|---:|---:|---:|---|
| `@geoassets/shared@2.0.0` | 3 / 3 | 15 / 15 | 1.21 s | PASS |
| `@geoassets/server@2.0.0` | 32 / 33 (33 / 33 incl. rerun) | 521 / 522 (522 / 522 incl. rerun) | 130.66 s | PASS* |
| `@geoassets/web@2.0.0` | 34 / 34 | 354 / 354 | 21.78 s | PASS |
| **Total** | **70 / 70** | **891 / 891** | — | **PASS\*** |

*\*In the parallel full server run, `test/create-admin.test.ts:45` (spawns `npx tsx` + Argon2 hashing) hit Vitest's default 5,000 ms timeout under CPU contention. Re-run standalone immediately afterwards: **6/6 passed** in 4.13 s. The same timeout also appeared once during the Item 1 server run and passed on immediate rerun. Pre-existing non-blocking notice: Fastify 5.6 emits `[FSTDEP023] FastifyDeprecation: disableRequestLogging` warning in server test output.*

---

## 2. Backup, Restore Drill, and Migration Verification

- **Pre-T10 backup:** `geoassets-20261221-124317` (4.7M, `db.dump: OK`, `photos.tar: OK`).
- **Pre-T10 restore drill (`geoassets_drill`):** **PASS** — `app_user: 25/25`, `category: 11/11`, `asset: 331/331`, `asset_photo: 302/302`, `asset_history: 589/589`, `boundary: 482/482`, `session: 0/0`, photo files `302/302`.
- **Clean DB reset (`NODE_ENV=test npm run db:reset:test`):** **PASS** — applied `001`–`007` and loaded Kingdom boundary.
- **Dev DB (`geoassets-db-1`, `geoassets`) migration `007_contract_drops.sql`:** **PASS** — deleted 4 extra `asset_photo` rows (`position > 1`) and 481 non-`country` `boundary` rows; dropped `user_district`, `asset_history`, `import_job`, `app_user.geofence_on`, `category.nearby_distance_m`; kept `ga_norm_ar()`. Post-migration counts: `app_user=25`, `category=11`, `asset=331`, `asset_photo=298` (298 distinct), `boundary(country)=1`, `boundary(other)=0`, `session=0`. `npm run photos:sweep` swept the exact 4 dropped files (`{"deletedOrphans":4,"deletedTemps":0,"missingFiles":[],"keptRecent":0}`).
- **Release 1.2.1 → 2.0.0 upgrade drill (`geoassets_121_drill`, copied from `geoassets-pkg-db-1`, source untouched):** **PASS** — applied `003`–`007` + `loadCountry()`. Counts before → after: `app_user 1→1`, `category 3→3`, `asset 10001→10001`, `asset_photo 1→1`, `boundary(country) 0→1`, `boundary(other) 481→0`. Scratch DB dropped.
- **Backup recovery incident during perf benchmark (caught & resolved):** The isolated perf server (`geoassets_perf_v2`) briefly inherited the default `PHOTO_DIR` (`app/data/photos`), so its startup `photos:sweep` removed the 298 unreferenced dev photos. All 298 live dev photos were immediately restored from `geoassets-20261221-124317/photos.tar` (removing the 4 dropped `position > 1` files), and `npm run photos:sweep` verified `{"deletedOrphans":0,"deletedTemps":0,"missingFiles":[],"keptRecent":0}`. Operational warning added to `release-notes.md`.

---

## 3. Defect Retests (DEF-006, DEF-007, DEF-008)

| Defect | Summary | Regression Test(s) | Status |
|---|---|---|---|
| **DEF-006** | Asset details large photo preview shows full image (`object-fit: contain`) | `app/web/test/release-121-defects.test.ts` (7/7 pass) | **PASS** (automated) |
| **DEF-007** | Map popup buttons (`View details`, `Edit`, `Zoom to`) wrap cleanly without sideways scroll | `app/web/test/release-121-defects.test.ts` (7/7 pass) | **PASS** (automated) |
| **DEF-008** | Base map loads before `MapView` creation so tiles always draw after navigation | `app/web/test/asset-map-basemap.test.tsx` (3/3 pass) | **PASS** (automated) |

---

## 4. Performance Benchmark (HTTP End-to-End, Real Fastify Server + PostGIS)

Measured on scratch database `geoassets_perf_v2` (dropped immediately afterwards) with `ANALYZE asset`, Node `v24.24.0`, warm request (second call) against `http://127.0.0.1:3199`.

| Endpoint | 10,000 assets (server / E2E ms) | 10k Size | Target | Result | 50,000 assets (info: server / E2E ms) | 50k Size |
|---|---:|---:|---|---|---:|---:|
| `GET /api/assets/map` | 30.3 / 430 ms | 582.8 KB | ≤ 3,000 ms | **PASS** | 91.3 / 1,769 ms | 3,000.3 KB |
| `GET /api/assets?page=1` | 10.9 / 37 ms | 6.2 KB | ≤ 3,000 ms | **PASS** | 26.2 / 49 ms | 6.3 KB |
| `GET /api/assets?q=عمود` | 42.0 / 67 ms | 6.5 KB | ≤ 2,000 ms | **PASS** | 183.2 / 195 ms | 6.5 KB |
| `GET /api/assets?status=maint` | 9.0 / 30 ms | 5.8 KB | ≤ 2,000 ms | **PASS** | 16.1 / 38 ms | 5.9 KB |
| `GET /api/assets?category=1` | 7.3 / 32 ms | 6.5 KB | ≤ 2,000 ms | **PASS** | 13.6 / 36 ms | 6.5 KB |
| `GET /api/assets?from=2026-06-01&to=2026-12-01` | 9.6 / 34 ms | 6.2 KB | ≤ 2,000 ms | **PASS** | 21.2 / 44 ms | 6.3 KB |
| `GET /api/dashboard` | 8.4 / 25 ms | 0.3 KB | ≤ 3,000 ms | **PASS** | 20.3 / 36 ms | 0.3 KB |

*Note:* At 50,000 assets, `GET /api/assets/map` returns a ~3 MB JSON payload (91 ms server time, 1.77 s loopback E2E). For large-scale field deployments above 20k–30k assets on slow cellular links, viewport bounding-box filtering is recommended as a future enhancement.

---

## 5. Requirements Traceability (34 Approved Stories — Revision 6)

Verified by script (`npm run traceability` → `tools/qa/traceability_check.mjs`; saved verbatim to [traceability-2.0.0.txt](evidence/traceability-2.0.0.txt)):

- **Total approved stories:** `34`
- **Stories with 0 active test cases:** `0` (exit code `0`)
- **Stories with literal `US-###` references in `app/server/test` or `app/web/test`:** `30`
- **Stories without a literal `US-###` tag in automated tests (mapped explicitly in the script and `traceability.md`):**
  - `US-017` (register an asset in the field on a phone) → `app/web/test/asset-form.test.tsx` *(manual physical-phone check PENDING)*
  - `US-025` (asset popup on map) → `app/web/test/map-page.test.tsx`, `app/web/test/release-121-defects.test.ts`
  - `US-046` (switch AR/EN) → `app/web/test/i18n.test.ts`, `app/web/test/account.test.tsx`, `app/server/test/auth.test.ts`
  - `US-048` (Gregorian dates only) → `app/web/test/format.test.ts`, `app/web/test/assetDates.test.ts`, `app/server/test/assets-list.test.ts`

---

## 6. Real-Phone HTTPS Check — **PENDING (requires physical phone)**

Complete on one iPhone (Safari) and one Android phone (Chrome) over office Wi-Fi before production rollout:

1. Start stack with LAN address: `.\start.ps1 -SiteAddress "<office-hostname>, <LAN-IP>"`.
2. Export `geoassets-root.crt` (see [install-guide.md §5](../06-release/install-guide.md)) and install + trust it on the phone.
3. Open `https://<LAN-IP>` on the phone and confirm **trusted padlock with no warning**.
4. Log in as `admin`, verify **Map** opens on the Kingdom view with Esri tiles and no sideways scroll.
5. Tap **Add asset**, use **My location** (confirm GPS permission prompt works and places pin inside Saudi Arabia).
6. Attach **1 photo** from the phone camera (test JPEG ≤ 5 MB) and save; confirm Gregorian `DD/MM/YYYY` date and photo preview on Asset Details.
7. Switch between **Arabic (RTL, Arabic-Indic digits)** and **English (LTR)**, and toggle **Light / Dark** theme.
8. Log out, log in as `viewer`, verify **Dashboard** opens and **Add / Edit / Delete / Categories / Users** are hidden.
9. Record phone model, OS version, browser version, date, and pass/fail result here.

**Status:** **PENDING** (cannot be executed without physical device).

---

## 7. Visual Design Review — **PENDING (human review)**

40 Playwright screenshots (10 screens × AR 375 px light/dark + EN 1366 px light/dark) were generated during V2-T8 in `docs/02-product-design/screenshots-v2/`.

**Status:** **PENDING** (submitter/human visual design review required; AI does not mark this complete).

---

## 8. Limits of this report

- **What was NOT re-run after the photo-sweep guard commit (`5c0482b`):**
  - The 10,000 / 50,000 asset HTTP performance benchmark (§4) was run before commit `5c0482b` (the sweep guard only checks `asset_photo` count once at startup/sweep and does not affect query endpoints).
  - The release `1.2.1 → 2.0.0` database upgrade drill (`geoassets_121_drill`) and pre-T10 backup drill (§2) were run during V2-T10 and not re-run afterwards (no migrations changed after V2-T10).
  - The 40 Playwright screenshots in `docs/02-product-design/screenshots-v2/` were captured during V2-T8 and not re-captured afterwards (no UI changes were made after V2-T9).
  - **Three-run stability check & `create-admin.test.ts` fix (2026-12-21):**
    - Baseline 3 runs of `@geoassets/web`: **3/3 PASS** (`354/354` in 8.41 s, 7.97 s, 7.67 s).
    - Baseline 3 runs of `@geoassets/server`: **3/3 PASS** (`522/522` in 117.63 s, 107.79 s, 104.06 s), with `test/create-admin.test.ts` taking 2,869–2,991 ms (spawning `npx tsx` via `shell: true`, causing `DEP0190` and pushing the test past 5,000 ms under full-suite CPU load).
    - Root-cause fix: updated `test/create-admin.test.ts` to call `process.execPath` directly with `node_modules/tsx/dist/cli.mjs` (removing `npx` and `shell: true`) and added a per-test `15_000` ms timeout with comment on those two CLI-spawning tests only (global timeout unchanged).
    - Post-fix 3 consecutive runs of `@geoassets/server`: **3/3 PASS** (`522/522` in 99.31 s, 98.54 s, 97.86 s); `create-admin.test.ts` dropped to **877 / 886 / 893 ms** (~3.3× faster, zero `DEP0190` warnings).
- **What was run against the final code:** `npm run lint`, `npm run build`, `npm test` (`shared`, `server`, `web`, plus `create-admin` standalone rerun), `npm run traceability` (`exit 0`, saved to [traceability-2.0.0.txt](evidence/traceability-2.0.0.txt)), and `git grep` checks across both rewritten user guides.
- **Three human-only items remain PENDING:**
  1. Visual design review of `docs/02-product-design/screenshots-v2/` — **PENDING**
  2. Real-phone HTTPS check (§6, physical iOS/Android phone) — **PENDING**
  3. Written Business Owner acceptance of release `2.0.0` — **PENDING** (this report states only **ready for the BO's acceptance**, not approved).
