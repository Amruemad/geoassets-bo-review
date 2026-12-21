# TASK-034-T11 — Verification, docs, and release 2.0.0

- **Status:** `AI REVIEWED – ACCEPTED (not an approval)` — **ready for the BO's acceptance**
- **Date:** 2026-12-21
- **Branch:** `release/2.0.0`

## Completed

1. **Version bump to `2.0.0`** in `app/package.json`, `app/shared/package.json`, `app/server/package.json`, `app/web/package.json`.
2. **Full test suite #2 (`lint`, `build`, `npm test`):** PASS — `shared` 15/15 (3 files), `server` 521/521 (33 files), `web` 354/354 (34 files) = **890/890 passed across 70 files**.
3. **Defect retests:** `DEF-006`, `DEF-007` (`release-121-defects.test.ts` 7/7), `DEF-008` (`asset-map-basemap.test.tsx` 3/3) PASS.
4. **Performance benchmark** (`geoassets_perf_v2`, dropped afterwards; real Fastify HTTP + PostGIS):
   - **10,000 assets:** map 30.3/430 ms, list 10.9/37 ms, search (`عمود`) 42.0/67 ms, status 9.0/30 ms, category 7.3/32 ms, date 9.6/34 ms, dashboard 8.4/25 ms — all well under targets (≤ 3 s pages, ≤ 2 s filters).
   - **50,000 assets (info):** map 91.3/1,769 ms (3.0 MB), list 26.2/49 ms, search 183.2/195 ms, status 16.1/38 ms, category 13.6/36 ms, date 21.2/44 ms, dashboard 20.3/36 ms.
   - Incident caught & recovered: perf server inherited default `PHOTO_DIR` (`app/data/photos`), so startup `photos:sweep` removed 298 dev photos. Restored all 298 from `geoassets-20261221-124317/photos.tar` (excluding 4 dropped `position > 1` files) and verified `npm run photos:sweep` → `{"deletedOrphans":0,"deletedTemps":0,"missingFiles":[],"keptRecent":0}`. Warning documented in `release-notes.md`.
5. **Traceability check:** All 34 approved Revision 6 stories mapped (30 direct `US-###` test refs, 3 mapped to tests without literal `US-###` tags, `US-017` mapped to pending physical-phone check).
6. **Docs & script updates:** `install-guide.md`, `install-guide-ar.md`, `deployment-windows-native.md`, `restore-runbook.md`, `release-notes.md`, `user-guide-en.md`, `user-guide-ar.md`, `glossary-additions.md`, `start.ps1` (replaced `db:load-boundaries` with `db:load-country`), `docs/05-testing/qa-report-2.0.0.md`, `docs/06-release/bo-summary-2.0.0.md`.
7. **Package:** `dist/geoassets-2.0.0.zip` built via `git archive`.

## Pending human-only items

- Visual design review of `docs/02-product-design/screenshots-v2/` — **PENDING**
- Real-phone HTTPS check (`qa-report-2.0.0.md` §6) — **PENDING**
- Written BO acceptance of release `2.0.0` — **PENDING**
