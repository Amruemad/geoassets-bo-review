# HO-028 Developer to Lead: V2-T3 Country boundary (TASK-034-T3)

From: Developer   To: Lead   Ref: TASK-034-T3
Type: Handoff   Status: SUBMITTED
Start 09:49 (clock, 2026-12-21)   End 10:06   (about 17 min of working time including about 4 min of full-suite runs)
Nothing committed. The deleted files were removed with `git rm`, so they are staged as deletions; everything else is unstaged.

## What changed
- New module `server/src/modules/country/country.ts`: `loadCountry(pool, file?, {force?})`, `isInsideKingdom(db, lng, lat)` (ST_Covers, GiST index, no margin), `boundaryLoaded(db)`, `COUNTRY_FILE`. The loader validates (FeatureCollection with one feature, Polygon or MultiPolygon, coordinates inside lng 34..56 and lat 15..33, ST_IsValid, ST_MakeValid only when needed), replaces ONE row (`layer='country'`, code `SAU`) in one transaction, and skips the load when the stored hash equals the file hash.
- `checkPlace`: 503 `msg.boundaries_unavailable` when no country row; 422 `msg.outside_saudi` (field `location`) when outside. `msg.outside_province` renamed to `msg.outside_saudi` in server and web, ar and en; `msg.boundaries_unavailable` text no longer mentions districts.
- Loading at start: `npm run db:migrate` now loads the country after the migrations (same owner connection, so Docker `app-start.sh`, Windows `install-services.ps1` and dev all get it, no entrypoint change needed); new `npm run db:load-country` (root and server); `db-reset.ts` (reset-test-db) and `test/global-setup.ts` load it once per run (skipped when the hash matches).
- Removed server code: whole `modules/boundaries/*`, `registerBoundaries`, `cli/load-boundaries.ts`, npm scripts `db:load-boundaries`, district and municipality parameters in asset list/map (`parseFilters`/`buildWhere`), `district`/`municipality` in the asset view, `municipality` filter and `by_municipality` in the dashboard. `isInsideUserDistricts` went with `checks.ts`; nothing reads `geofence_on` or `user_district` in code.
- Removed web code: AssetMap service layers, loader and labels; `BOUNDARY_*` in `sdk.ts`; `createBoundaryLoader` in `resilience.ts` (base-map retry kept); layers button and panel and the layer switches in MapPage; district and municipality fields in FilterFields, MapFilters, AssetList (tags), filterStore (also `#municipality=` in the dashboard hash); district and municipality rows in the map popup (MapAssetCard); the dashboard municipality filter, tags, top-municipalities panel; i18n keys `boundary_layers`, `district`, `municipality`, `layer.*` (4), `dash.add_municipality`, `dash.no_municipalities`, `dash.top_municipalities` in both languages. Dead CSS for those removed. `PickerMap` and `districts.ts` had no district code any more (nothing to remove).
- Documents: `docs/03-engineering/v2/boundary-selection.md`, `app/data/boundary/LICENSE.md`, README lines.

## Needs your decision (deviations from the brief, all small)
1. **Migration `004_country_layer_expand.sql` (new).** The old table check `boundary_layer_check` allowed only province/municipality/sub_municipality/district, so a row with `layer='country'` was impossible without a schema change. The migration only widens the check (old values still allowed) and adds a nullable column `source_hash` for the file hash. Nothing is dropped. The project specification calls the contract migration "004"; T10 should therefore be named 005 or later.
2. **`.gitignore` and Docker.** `app/data/` was ignored by Git, so the boundary file would never have been committed, and `Dockerfile.dockerignore` excluded `data`, so the image would have lacked it. I changed `.gitignore` (`app/data/*` plus `!app/data/boundary/`), the dockerignore (`!data/boundary`) and the Dockerfile app stage (`COPY data/boundary data/boundary`). Please check `git status` shows `app/data/boundary/` as untracked (it does) and, if you can, an image build (not run here).
3. I ran the **whole** server and web suites, not only the targeted ones (they were fast enough); results below.

## Test results (Node 24)
- Lint (`npm run lint`): clean. Build (`npm run build`, server tsc, web tsc + vite): no errors.
- New: `country-boundary.test.ts` (50-point set: 29 inside, 21 outside; 4 boundary vertices inside; one valid row; idempotent; hash skip and reload; 56 tests), `country-validate.test.ts` (5: not a FeatureCollection, Point, out-of-range/swapped coordinates, refusal leaves the row, bow-tie repaired), `boundaries-removed.test.ts` (9: three old routes x admin/viewer/anon give 404).
- Updated: `assets-create` (Kingdom check, 422 `msg.outside_saudi` also after Save anyway, 503 `msg.boundaries_unavailable` with no row), `assets-edit` (outside Kingdom 422), `assets-list` (district/municipality parameters ignored), `dashboard` (no `by_municipality`, parameter ignored), `permission-matrix` (three boundary rows deleted; completeness check passes), `assets-helpers`, web `asset-form`, `asset-submit`, `assetList`, `assetDetails`, `dashboard`, `map-page`, `map-resilience`, `asset-map-basemap`, `filters`.
- Server, full suite: **28 files, 540 tests passed**. Web, full suite: **35 files, 395 tests passed** (one failure in `filters.test.ts` for the removed `#municipality=` hash was fixed, then the file re-run: 8 passed). Shared tests not touched and not run.
- Key parity of the web i18n files and the server messages passes (inside the suites above).
- Acceptance grep (`outside_province|isInsideProvince|isInsideUserDistricts|districtAt|municipalityAt|/api/boundaries|load-boundaries` in app/): only hits are the three URLs in `server/test/boundaries-removed.test.ts`, kept on purpose (they prove the 404). Outside app/: `docs/06-release/install-guide*.md` (3 lines) and `docs/06-release/deployment-windows-native.md` line 153 still say `npm run db:load-boundaries`; not mine to edit, T11 should change them to `db:migrate` / `db:load-country`.

## Files changed
Server: `migrations/004_country_layer_expand.sql` (new), `src/modules/country/country.ts` (new), `src/cli/load-country.ts` (new), `src/cli/migrate.ts`, `src/db-reset.ts`, `src/app.ts`, `src/modules/assets/{place,list,view}.ts`, `src/modules/dashboard/routes.ts`, `src/core/messages/{ar,en}.json`, `package.json`; tests as listed above plus `test/global-setup.ts`.
Deleted: `src/modules/boundaries/{checks,domains,loader,normalize,routes,service}.ts`, `src/cli/load-boundaries.ts`, tests `boundaries-checks`, `boundaries-loader`, `boundaries-routes`, `asset-places` (district/municipality in asset details), `fixtures/boundary-service.ts`; removed test blocks: district/municipality filters (`assets-list`), municipality figures and filter (`dashboard` server and web), boundary layers switches and popup place fields (`map-page`), `createBoundaryLoader` (`map-resilience`), boundary-unavailable filter test (`assetList`), the "no district boundaries loaded" cases (`assets-create`, `assets-edit`).
Web: `map/{AssetMap.tsx,resilience.ts,sdk.ts}`, `pages/map/{MapPage,MapFilters,MapAssetCard}.tsx`, `pages/map/map-page.css`, `pages/assets/{FilterFields,AssetList,filterStore}`, `pages/asset-form/{AssetFormPage,submit}`, `pages/dashboard/{Dashboard.tsx,dashboard.css}`, `i18n/{ar,en}.json`.
Other: `package.json` (root script), `README.md`, `scripts/windows/install-services.ps1` (message only), `.gitignore`, `docker/Dockerfile`, `docker/Dockerfile.dockerignore`, `app/data/boundary/LICENSE.md`, `docs/03-engineering/v2/boundary-selection.md`.

## Known limitations and notes
- Boundary accuracy limits are in `boundary-selection.md` (2017 OpenStreetMap data, simplified; about one kilometre near border and coast; no tolerance margin by decision).
- Test fixtures: the old Eastern Province fixture points were replaced by real coordinates; `PT.inB` moved from lng 50.2 (which is sea) to 49.95; Riyadh is now inside the Kingdom, so "outside" tests use Amman (`PT.outside`) and Manama.
- The map still opens on the Eastern Province view (`EASTERN_PROVINCE_VIEW` in `AssetMap.tsx`). Moving it to a Kingdom-wide view is a design choice for T8 and I left it alone.
- The dashboard now has no municipality panel, so the category panel is half width until T7/T8 lays it out again.
- `users/service.ts` comment still mentions `geofence_on` (a comment that the column is not selected); tests of old behaviour still read `geofence_on`/`user_district` columns, as allowed.

## Open questions
None blocking. Decisions 1 and 2 above need your confirmation. Team board: no entry addressed to Developer or All was open when I started or finished.
