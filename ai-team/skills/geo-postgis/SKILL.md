---
name: geo-postgis
description: GeoAssets spatial rules on PostgreSQL + PostGIS. Covers storing asset points, the nearby-asset (possible duplicate) warning, the district geofence check, boundary layers from the BO's ArcGIS map service, coordinate validation, and showing 10,000 assets on a map. Use when designing, building or testing anything about location, the map, duplicates, districts or CSV import coordinates.
---

# GeoAssets — Spatial rules (PostgreSQL + PostGIS)

Decisions: D-002 (nearby check), D-012/D-019/D-030 (geofence), D-016/D-020 (data sources), D-008/D-031 (CSV import), D-025 (digits), D-062 (inside the Eastern Province only; supersedes D-027), D-060/D-061 (map service), D-063 (Al-Baha), D-064 (name fallback), D-032 (distance and check order), D-033/D-051 (Esri map), D-035 (BO boundary files), D-036 (geofenced edits), D-041 (in-file duplicates), D-055 (import with photos).
The decision log wins if this file and the log ever differ.

## Data sources (D-020)

| Data | Where it lives | Access |
|---|---|---|
| Assets (points) | Our PostgreSQL + PostGIS database | Read and write |
| Province, municipality, sub-municipality and district boundaries | **The BO's ArcGIS map service** (D-060): `https://geoservices1.syadtech.com/arcgis/rest/services/eastern_maps/MAPVIEWR_PUBLIC/MapServer`, layers 14 Province, 0 Municipality, 1 Sub_Municipality, 2 District | **Read only.** Shown on the map **live from the service** (D-061). A copy for server-side checks is imported into the `boundary` table by the loader, **only from this service**. |
| Base map | **Esri hybrid**: World Imagery + reference labels (D-033) | Tiles over the internet, **no API key** (D-059). |

The **loader module** queries the service (`/query?where=1=1&outFields=*&outSR=4326&f=geojson`, ≤ 2,000 features per request; districts are 439), translates the coded-value domains to Arabic/English names (English missing → Arabic name, D-064), and upserts into `boundary`. Run it at install and on demand by an admin command; checks keep working if the service is down. Al-Baha (missing from the service's 12 provinces) is added from Natural Earth admin-1 (public domain), for display completeness only (D-063). Tests use a fixture with known corner points (D-032), not the live service. Do not build a generic GIS layer.

## Storage

- Asset location: `geometry(Point, 4326)`, which is WGS84 longitude/latitude. Add a GiST index on it.
- Boundaries: `geometry(MultiPolygon, 4326)`, with a GiST index, a type (`province`, `municipality`, `sub_municipality`, `district`), the service code, an Arabic and an English name, and the parent code.
- Watch the axis order: GeoJSON and `ST_MakePoint` take **(lng, lat)**, while most people and many map click events give **lat, lng**. Name the variables `lng` and `lat`, never `x` and `y`.
- Store 6 decimal places, which is about 0.1 m.

## Coordinate validation

- A location is required, and it must be a valid number pair.
- **The point must be inside the Eastern Province (D-062), otherwise it is rejected**, in the form, the API and CSV. Check it on the server with `ST_Covers(p.geom, :p)` against the Eastern Province polygon (`type = 'province'`, code 105) in the `boundary` table. A point on the border counts as inside. Don't use a rectangle.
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
- **Order of checks on save (D-032):** field validation → inside the Eastern Province → geofence → photos → nearby warning. `confirm_nearby=true` only skips the nearby warning; it never skips any other check.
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
| `confirm_nearby=true` sent for a point outside the Eastern Province | Rejected: outside the Eastern Province (D-032) |
| CSV row names `photo_1` but the file isn't in the upload | Row rejected |
| Point in Dammam / Al Khobar / Dhahran | Accepted |
| Point in Riyadh or Jeddah (inside KSA, outside the Eastern Province) | Rejected: outside the Eastern Province |
| Point in Bahrain or the Gulf | Rejected |
| Swapped lat/lng in CSV | Row rejected with a message |
| Coordinates typed with Arabic-Indic digits `٢٤٫٧١٣٦` | Parsed as 24.7136 |
| CSV row with the same category, location and name as an existing asset | Not saved, reported as a duplicate |
| CSV row 5 m from an existing asset of the same category, different name | Saved, flagged "nearby" |
| Same exact row, but the existing asset is soft-deleted | Saved |
