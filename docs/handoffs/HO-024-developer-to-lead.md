# HO-024 Developer to Lead: V2-T2 remove CSV import (TASK-034-T2)

Status: SUBMITTED (not approved; no commit made)
Times: start 2026-12-20 16:42 (clock, EST of the shell), tests ended 16:45. The previous run's partial work was reviewed, not trusted.

## What changed
- Server: deleted `src/modules/imports/` (8 files) and its registration in `app.ts`; removed `ImportMode`, `ImportOutcome`, `missing`, the photo-optional option and the import history branch from `assets/service.ts`, `form.ts`, `place.ts`. Removed import message keys from server `ar.json`/`en.json` (parity kept; `msg.upload_failed` kept, still used by the asset upload).
- Web: deleted `pages/import/` (3 files), the route in `App.tsx`, the nav and permissions entries, the Import button in `AssetList.tsx`, `import.*`/`import_csv`/`action.import` keys. The shared "no photo" text moved to `asset.no_photo` (used by list, details, history, map card).
- Dependencies removed from `app/server/package.json`: csv-parse, exceljs, iconv-lite, yauzl, @types/yauzl; lockfile updated.
- Tests: deleted 7 server `imports-*` files and web `import.test.tsx`; removed import rows from `permission-matrix.test.ts` (completeness test passes); added `app/server/test/import-removed.test.ts` (5 routes x admin, viewer, anonymous = 15 tests, all 404) and a web test that no import nav entry or route exists for any role.

## Helpers kept (still used by assets)
Photo processing, name normalisation, the nearby check and `checkPhotos` all stay in `assets/`; nothing lived only inside `imports/` that assets uses.

## Remaining grep matches (not changed)
- `history/write.ts`, `ChangeHistory.tsx`, `hist.created_import` (ar/en): history action `import`. History is out of scope here (the brief says do not touch it); V2 history removal is a later task.
- `web/src/format.ts` comment "API, CSV and URLs always use Western digits" (general rule, comment only).
- `login-hero.webp` binary false match. `import_job` table: untouched (stays until V2-T10).

## Results
- Lint clean; build passes (Node 24.24.0).
- Before: shared 15, server 610, web 427. After: shared 15, server 533, web 409. Net deleted: 77 server, 18 web (new tests included: 15 server, a few web).
- `npm ls` for the five packages: none are direct or used by the server. `iconv-lite` still appears only transitively under `@arcgis/core` (amcharts: d3-dsv, pdfmake), not ours.
- `npm audit` now: 3 vulnerabilities (1 moderate: @vitest/mocker; 2 critical: tinypool and one more, both dev test tooling). The two high findings from V2-T0 are gone from this list; I did not run `audit fix`. Please decide on the dev-tool findings.

## Guides mentioning import (Lead updates in V2-T11)
Not searched in detail; run `grep -rli "import\|استيراد" docs/06-release docs/user-guides` (I edited no docs).

## Known limitations
Full suite run once (at the end) only. No commit, no push.
