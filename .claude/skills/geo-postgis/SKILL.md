---
name: geo-postgis
description: GeoAssets spatial rules on PostgreSQL + PostGIS. Covers storing asset points, the nearby-asset (possible duplicate) warning, the district geofence check, boundary layers from the enterprise map server, coordinate validation, and showing 10,000 assets on a map. Use when designing, building or testing anything about location, the map, duplicates, districts or CSV import coordinates.
---

# GeoAssets — Spatial rules (PostgreSQL + PostGIS)

Decisions: D-002 (nearby check), D-012/D-019/D-030 (geofence), D-016/D-020 (data sources), D-008/D-031 (CSV import), D-025 (digits), D-027 (inside KSA only).
The decision log wins if this file and the log ever differ.

## Data sources (D-020)

| Data | Where it lives | Access |
|---|---|---|
| Assets (points) | Our PostgreSQL + PostGIS database | Read and write |
| District and municipality boundaries | The BO's enterprise map server | **Read only.** Product, protocol and URL are still open (Q-016). |

Until Q-016 is answered, load **sample** district and municipality polygons from a GeoJSON file into a local `boundary` table. Keep all boundary loading in **one small module**, so that switching to the real map server later changes only that module. Do not build a generic GIS layer.

## Storage

- Asset location: `geometry(Point, 4326)`, which is WGS84 longitude/latitude. Add a GiST index on it.
- Boundaries: `geometry(MultiPolygon, 4326)`, with a GiST index, a type (`district` or `municipality`), and an Arabic and an English name.
- Watch the axis order: GeoJSON and `ST_MakePoint` take **(lng, lat)**, while most people and many map click events give **lat, lng**. Name the variables `lng` and `lat`, never `x` and `y`.
- Store 6 decimal places, which is about 0.1 m.

## Coordinate validation

- A location is required, and it must be a valid number pair.
- **The point must be inside Saudi Arabia (D-027), otherwise it is rejected**, in the form, the API and CSV. Check it on the server with `ST_Covers(ksa.geom, :p)` against a KSA national boundary polygon in the `boundary` table (`type = 'country'`). Don't use a rectangle: it lets in Bahrain, Qatar, the UAE, parts of Jordan and Iraq, and the Gulf. The boundary comes from the map server once Q-016 is answered; until then use the simplified public-domain Natural Earth admin-0 polygon.
- Normalize Arabic-Indic digits (٠–٩) and the Arabic decimal separator (٫) to Western digits before parsing any coordinate (D-025).
- The CSV import runs exactly the same validation on every row.

## Nearby-asset warning (D-002)

- Search radius = the asset's category setting `nearby_distance_m`, **default 10**.
- Match **only assets in the same category** that are not soft-deleted. When editing, exclude the asset being edited.
- Measure distance in metres by using `geography`:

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
- **CSV import (D-031):** a row that is an **exact duplicate** of an existing, non-deleted asset is **not saved** and is reported as a duplicate. Exact duplicate = same category **and** the same location rounded to 6 decimals **and** the same name after normalization (`bilingual-rtl` → Search). Any other row is **saved**; if it falls within the nearby distance it is flagged "nearby" in the report, with the matching asset numbers. The BO still has to confirm this definition of "exact"; the BA includes it in the AC.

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
- The check runs on the server on every create, on every edit that changes the location, and on every CSV row.

## Map display (10,000 assets, 50 users)

- Cluster the points on the client. 10k points is small, so one GeoJSON response, or one per bounding box, is enough. Do not add a tile server unless the Phase 03 plan approves it.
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
| Point in Riyadh / Jeddah / Dammam | Accepted |
| Point in Bahrain, Qatar or the Gulf (inside a rectangle around KSA) | Rejected: outside KSA |
| Swapped lat/lng in CSV (lands outside KSA) | Row rejected with a message |
| Coordinates typed with Arabic-Indic digits `٢٤٫٧١٣٦` | Parsed as 24.7136 |
| CSV row with the same category, location and name as an existing asset | Not saved, reported as a duplicate |
| CSV row 5 m from an existing asset of the same category, different name | Saved, flagged "nearby" |
| Same exact row, but the existing asset is soft-deleted | Saved |
