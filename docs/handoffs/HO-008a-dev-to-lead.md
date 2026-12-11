# HO-008a: Boundary loader and spatial checks

From: Developer   To: Lead   Ref: TASK-008a   Type: Handoff   Status: SUBMITTED

Traceability: FR-029, US-011, US-038, US-039, D-016, D-020, D-060, D-061, D-064, D-066, architecture §5 `boundary`, §9.

## What changed
- `app/server/src/modules/boundaries/`: `domains.ts` (coded-value domains, subtype per municipality), `normalize.ts` (layer mapping, names, skip rules, merge), `service.ts` (paged GeoJSON fetch, 4326), `loader.ts` (`fetchBoundaries`, `applyBoundaries`, `loadBoundaries`), `checks.ts` (`isInsideProvince`, `districtAt`, `isInsideUserDistricts`, `boundariesLoaded`). No routes.
- `app/server/src/cli/load-boundaries.ts`; npm script `db:load-boundaries` (in `app/package.json` and `app/server/package.json`).
- Tests: `test/boundaries-loader.test.ts` (9), `test/boundaries-checks.test.ts` (10), fixture `test/fixtures/boundary-service.ts` (fake service and fake fetch; no network).
- No migration needed: `boundary` in `001_init.sql` already has the unique key (layer, muni_code, code). `010_` not used.

## How to run
From `app/`: `npm run db:load-boundaries` (uses `app/.env`; about 30 s). On a network failure it prints a clear message, exits 1, and changes nothing (fetch finishes before any write; the write is one transaction).
Check functions take the pool or a client first, then `(lng, lat)`: `isInsideProvince(db, lng, lat)`, `districtAt(db, lng, lat)`, `isInsideUserDistricts(db, userId, lng, lat)`, `boundariesLoaded(db)`. All use `ST_Covers` (border counts as inside). The Eastern Province is `layer='province' AND code='105'`.

## Behaviour worth knowing
- Key: (layer, muni_code, code). Municipalities and provinces have muni_code NULL; sub-municipalities and districts use MUNICIPALITY_NAME. Parent: municipality -> province; sub-municipality -> municipality; district -> sub-municipality, else municipality.
- Skipped and logged: no code, no Arabic name, no geometry. English missing -> Arabic (D-064).
- Merge: the service has two districts that are split into two features each (municipality 10507, codes 413 and 446). They are merged into one MultiPolygon through `ST_Union` instead of the second overwriting the first. The report shows `merged`.
- Geometries: `ST_MakeValid`, extracted to polygons, `ST_Multi`; after load every row is checked with `ST_IsValid` (the load fails and rolls back otherwise). The fetch also fails if the service's count differs from the features returned.
- Upsert keeps the row id, so `user_district` links survive a reload. Rows no longer in the service are not deleted (a deleted district would break links); say if you want that.

## Real load (dev DB geoassets, 2026-12-11)
| Layer | Service | Rows in `boundary` | Skipped | Merged |
|---|---|---|---|---|
| province (14) | 12 | 12 | 0 | 0 |
| municipality (0) | 23 | 23 | 0 | 0 |
| sub_municipality (1) | 13 | 13 | 0 | 0 |
| district (2) | 439 | 433 | 4 (no code: OBJECTID 2829, 2832, 2837, 5101) | 2 |

Total 481 rows, 0 invalid geometries. Re-run: same counts and same ids (idempotent). Dammam (26.420700, 50.088800) is inside province 105; Manama (26.228500, 50.586000) is not (queried on the dev DB).

## Test results (from `app/`)
- `npm test`: server 13 files, 10 passed and 3 failed (the 3 are not mine); web 70 tests passed. The 3 failed files are TASK-007 work in progress, not mine: `test/auth.test.ts`, `test/lockout.test.ts`, `test/messages.test.ts` ("Cannot find module '../src/core/password'" and `'../src/core/messages'`). All 19 boundary tests and every earlier server test pass (28 in the three files I re-ran with `test/migrations.test.ts`).
- `npm run lint`: 1 error, `server/test/helpers.ts:48` `no-explicit-any` (TASK-007 file). My files lint clean (`eslint` on them alone: OK).
- `npm run build`: server `tsc --noEmit` fails only on TASK-007 files (`test/helpers.ts`, `test/messages.test.ts`: missing `src/core/*`, `AppOptions.config`); 0 errors mention boundaries. Web build passes.
- I did not edit any TASK-007 file. Re-run the three commands once TASK-007 lands.

## Deviations and limits
1. **Al-Baha (D-063, architecture §9 step 6) is not loaded.** The brief's outputs do not list it and it needs a second source (Natural Earth, a vendored file or another download). It is display-only. Needs a decision: new small task?
2. **The service was called three times in full**, not once: the first run showed 433 rows against 435 loaded features (two districts split in two features), so I added the merge (with a failing test first) and re-ran; the third run proved idempotence. Each run is 4 metadata, 4 count and 4+ data requests, read only.
3. Merged districts add the `merged` field to the report; `loaded` is rows stored, so `service = loaded + merged + skipped`.
4. `fetch` has a 120 s timeout per request; Node 22 global `fetch` is used (no new dependency).
