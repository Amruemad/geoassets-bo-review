# TASK-008a: Boundary loader and spatial checks

| Field | Value |
|---|---|
| Phase | 04 |
| Assignee | developer (Sonnet, D-085) |
| Depends on | TASK-006 APPROVED |
| Can run in parallel with | TASK-007 (different files) |
| Status | APPROVED (Lead, 2026-12-11) |
| Time spent | start 2026-12-11 |

## Goal
Load the four boundary layers from the BO's map service into the `boundary` table, and provide the spatial check functions later tasks call (Eastern Province check, geofence check, district lookup). No HTTP routes (TASK-008b adds them after TASK-007's guard exists).

## Approved inputs
- architecture.md §9 Boundary loader, §5 `boundary` table, §7.
- FR-029 (layers 14, 0, 1, 2: province, municipality, sub-municipality, district), US-011 (outside the Eastern Province refused), US-038/US-039 (geofence), D-016, D-020, D-060, D-061, D-063, D-064, D-066 (unique on layer, muni_code, code).
- Map service: `https://geoservices1.syadtech.com/arcgis/rest/services/eastern_maps/MAPVIEWR_PUBLIC/MapServer` (public, read-only, no key).
- Skill `geo-postgis`.

## Files you own
`app/server/src/modules/boundaries/*` (loader + check functions, no routes), `app/server/src/cli/load-boundaries.ts`, an npm script `db:load-boundaries`, a migration `00x_boundaries_*.sql` only if needed (number it after TASK-007's: use `010_`), their tests. Do **not** touch `src/core/*`, `src/app.ts`, auth or users (TASK-007).

## Expected outputs
- Loader: queries each layer as GeoJSON (`f=geojson`, `outSR=4326`, paged with `resultOffset`), stores with `ST_MakeValid`, upserts on (layer, muni_code, code), keeps Arabic and English names (D-064: English falls back to Arabic), logs counts per layer. Idempotent. On network failure it keeps the existing rows and exits non-zero with a clear message.
- Check functions (SQL, parameterized): `isInsideProvince(lon, lat)`, `districtAt(lon, lat)`, `isInsideUserDistricts(userId, lon, lat)`, `boundariesLoaded()`.
- Tests against `geoassets_test` with small fixture polygons (no network in tests): inside/outside province, on the edge (`ST_Covers`), district lookup, geofence allow/deny, unloaded boundaries.
- Run the real loader once against the dev DB and report the row counts per layer in the handoff.
- Handoff `docs/handoffs/HO-008a-dev-to-lead.md` (SUBMITTED).

## Acceptance checklist
- [ ] `npm test`, `npm run lint`, `npm run build` pass.
- [ ] Real load done; counts per layer reported; re-run changes nothing (idempotent).
- [ ] Sample point 26.420700, 50.088800 (Dammam) is inside the province; 26.228500, 50.586000 (Manama) is outside.
- [ ] Tests use fixtures, not the network.
- [ ] Traceable (FR/US IDs in handoff).
