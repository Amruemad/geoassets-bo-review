---
name: geo-postgis
description: GeoAssets spatial rules on PostgreSQL + PostGIS. Covers storing asset points, the nearby-asset (possible duplicate) warning, the district geofence check, boundary layers from the enterprise map server, coordinate validation, and showing 10,000 assets on a map. Use when designing, building or testing anything about location, the map, duplicates, districts or CSV import coordinates.
---

# GeoAssets — Spatial rules (PostgreSQL + PostGIS)

Decisions: D-002 (nearby check), D-012/D-019/D-030 (geofence), D-016/D-020 (data sources), D-008/D-031 (CSV import), D-025 (digits), D-027 (inside KSA only), D-032 (distance and check order), D-033/D-051 (Esri map), D-035 (BO boundary files), D-036 (geofenced edits), D-041 (in-file duplicates), D-055 (import with photos).
The decision log wins if this file and the log ever differ.

## Data sources (D-020)

| Data | Where it lives | Access |
|---|---|---|
| Assets (points) | Our PostgreSQL + PostGIS database | Read and write |
| District and municipality boundaries | **Files supplied by the BO, with geometries** (D-035) | **Read only.** Loaded into the `boundary` table. The live map server (Q-016) stays deferred. |
| Base map | **Esri hybrid**: World Imagery + reference labels (D-033) | Tiles over the internet with the BO's ArcGIS API key. The key goes in local config and is never committed. |

Load the BO's boundary files into the `boundary` table through **one small loading module**, reprojecting to EPSG:4326 if needed. Until the files arrive, use **sample** polygons (a test fixture with known corner points, D-032). Switching to the live map server later changes only that module. Do not build a generic GIS layer.

## Storage

- Asset location: `geometry(Point, 4326)`, which is WGS84 longitude/latitude. Add a GiST index on it.
- Boundaries: `geometry(MultiPolygon, 4326)`, with a GiST index, a type (`district` or `municipality`), and an Arabic and an English name.
- Watch the axis order: GeoJSON and `ST_MakePoint` take **(lng, lat)**, while most people and many map click events give **lat, lng**. Name the variables `lng` and `lat`, never `x` and `y`.
- Store 6 decimal places, which is about 0.1 m.

## Coordinate validation

- A location is required, and it must be a valid number pair.
- **The point must be inside Saudi Arabia (D-027), otherwise it is rejected**, in the form, the API and CSV. Check it on the server with `ST_Covers(ksa.geom, :p)` against a KSA national boundary polygon in the `boundary` table (`type = 'country'`). Don't use a rectangle: it lets in Bahrain, Qatar, the UAE, parts of Jordan and Iraq, and the Gulf. Use the BO's national boundary if one is supplied with the boundary files (D-035); otherwise a public-domain polygon detailed enough that the Jeddah, Al Khobar and Farasan Islands test points are accepted. The exact source and scale are chosen in Phase 03 (D-032).
- Normalize Arabic-Indic digits (٠–٩) and the Arabic decimal separator (٫) to Western digits before parsing any coordinate (D-025).
- The CSV import runs exactly the same validation on every row.

## Nearby-asset warning (D-002)

- Search radius = the asset's category setting `nearby_distance_m`, **default 10**.
- Match **only assets in the same category** that are not soft-deleted. When editing, exclude the asset being edited.
- Measure distance in metres by using `geography` on the **stored** 6-decimal coordinates (D-032):

```sql
SELECT id, asset_no, name, ST_Distance(location::geography, :p::geography) AS dist_m
FROM asset
WHERE category_id = :category_id
  AND deleted_at IS NULL
  AND id <> COALESCE(:self_id, -1)
  AND ST_DWithin(location::geography, :p::geography, :radius_m)
ORDER BY dist_m
LIMIT 5;
```

- `ST_DWithin` is **inclusive**: an asset exactly at the radius counts as nearby. The BA confirms this in the acceptance criteria.
- The result is a **warning, never a block**. The UI lists the nearby assets with their distances and offers **Save anyway** or **Cancel**. Save anyway sends a flag such as `confirm_nearby=true`, and the server records that the user confirmed in the audit log.
- **Order of checks on save (D-032):** field validation → inside KSA → geofence → photos → nearby warning. `confirm_nearby=true` only skips the nearby warning; it never skips any other check.
- **CSV import (D-031):** a row that is an **exact duplicate** of an existing, non-deleted asset is **not saved** and is reported as a duplicate. Exact duplicate = same category **and** the same location rounded to 6 decimals **and** the same name after normalization (`bilingual-rtl` → Search). Status and notes are **not** compared (BO confirmed). Any other row is **saved**; if it falls within the nearby distance it is flagged "nearby" in the report, with the matching asset numbers. Rows are processed in file order, so a row identical to an earlier saved row of the same file is a duplicate too, and a row near one is flagged nearby (D-041).
- **Import with photos (D-055):** optional CSV columns `photo_1`–`photo_3` name photo files uploaded together with the CSV (several images or one ZIP, ≤ 500 MB in total). A named photo that is missing, not JPG/PNG or over 10 MB rejects the row. Rows with no photo names are saved as "No photo".

## Geofence check (D-012, D-019)

Applies only to **Data Entry users** who have geofencing turned on (D-030). The rules for who and what are in the `role-permissions` skill.

```sql
SELECT EXISTS (
  SELECT 1 FROM user_district ud
  JOIN boundary b ON b.id = ud.boundary_id AND b.type = 'district'
  WHERE ud.user_id = :user_id
    AND ST_Covers(b.geom, :p)
);
```

- Use `ST_Covers`, not `ST_Contains`, so that a point **on the border counts as inside**.
- The check runs on the server on every create, **every edit** and every CSV row. On edit, **both** the asset's current location and the new location must be inside the user's districts (D-036). A geofenced user can't edit an asset outside their districts at all, and can't move one in.

## Map display (10,000 assets, 50 users)

- Map library: **ArcGIS Maps SDK for JavaScript** (D-051), using its built-in point clustering (`featureReduction` of type `cluster`) on a client-side layer. 10k points is small, so one response, or one per extent, is enough. Do not add a tile server or an ArcGIS feature service unless the Phase 03 plan approves it.
- Base map: Esri hybrid (D-033). Check the map controls' position in RTL (`bilingual-rtl`).
- Color the markers by status and **also** use an icon or shape, because color alone isn't enough (Designer rule).
- Draw district and municipality boundaries as a toggleable layer.
- Filtering by district or municipality is done on the server with `ST_Covers` against the chosen boundary.

## Asset number (D-007)

Generated by the server from a database sequence, so it's unique even when two users save at the same moment. The format is proposed by the BA and approved by the BO, e.g. `GA-000123`. The user can't type it or edit it.

## Tests that must exist

| Case | Expected |
|---|---|
| Same category, 9.9 m | Warning |
| Same category, exactly at the radius | Warning (inclusive) |
| Same category, 10.1 m | No warning |
| Different category, 1 m | No warning |
| Nearby asset is soft-deleted | No warning |
| Editing an asset without moving it | It doesn't warn about itself |
| Category radius changed to 25 m | Uses 25 m |
| Geofenced user: inside / on the border / outside / second district | Allow / allow / block / allow |
| Geofenced user edits the status of an asset outside their districts | Blocked (D-036) |
| `confirm_nearby=true` sent for a point outside KSA | Rejected: outside KSA (D-032) |
| CSV row names `photo_1` but the file isn't in the upload | Row rejected |
| Point in Riyadh / Jeddah / Dammam | Accepted |
| Point in Bahrain, Qatar or the Gulf (inside a rectangle around KSA) | Rejected: outside KSA |
| Swapped lat/lng in CSV (lands outside KSA) | Row rejected with a message |
| Coordinates typed with Arabic-Indic digits `٢٤٫٧١٣٦` | Parsed as 24.7136 |
| CSV row with the same category, location and name as an existing asset | Not saved, reported as a duplicate |
| CSV row 5 m from an existing asset of the same category, different name | Saved, flagged "nearby" |
| Same exact row, but the existing asset is soft-deleted | Saved |
