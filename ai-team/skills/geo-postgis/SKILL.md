---
name: geo-postgis
description: GeoAssets spatial rules for version 2.0.0 on PostgreSQL + PostGIS. Covers storing asset points, the 10 m nearby warning, the inside-Saudi-Arabia check against a verified Kingdom boundary, coordinate validation and showing 10,000 assets on a map. Use when designing, building or testing anything about location, the map or nearby assets.
---

# GeoAssets: spatial rules (version 2.0.0)

Source of truth: requirements revision 6 and `docs/03-engineering/v2/project-specification.md`. Removed from scope (never build): districts, municipalities, province boundaries, geofencing, boundary layers from a map service, CSV coordinates.

## Storage
- Asset location: `geography(Point, 4326)` with a GiST index. Latitude -90..90, longitude -180..180, six decimals, both required.
- Store longitude, latitude in that order in PostGIS; the UI and API show latitude first (watch for swaps).

## Inside Saudi Arabia (R-05)
- One polygon, the Kingdom boundary, one suitable public source with its licence recorded, a valid polygon, and an automated test with a representative set of about 40 points (task V2-T3). Proportionate to a trial; known accuracy limits are stated, not hidden.
- Test: `ST_Covers(boundary, point)`; a point on the border is inside. **No tolerance margin and no extra rule for coastal or marine points.** Error `msg.outside_saudi`, field `location`, on create and on edit, also after the nearby warning was confirmed.
- The check runs on the server; the UI only mirrors it.

## Nearby warning (R-06)
- Fixed radius **10 m for all categories** (10.00 m included), active assets of the **same category**, the edited asset excluded, soft-deleted assets ignored.
- Query with `ST_DWithin(geography, geography, 10)`; return up to 5 nearest, nearest first. First request returns 409 with the list; saving needs the confirmation, and the confirmation request re-runs every check.

## Map data (R-10)
- One compact query for all matching assets, ordered, with a defined maximum. Clustering in the browser below 1:50,000. Base map: Esri Hybrid, no key.

## Duplicate-safe saving
- Create requests carry a `request_id`; repeats return the same asset.

## Test checklist
- [ ] The representative set of the boundary-selection report passes; swapped coordinates refused.
- [ ] 10.00 m warns, 10.01 m does not; other category does not; deleted asset does not; edit excludes itself.
- [ ] 10,000 assets on the map within the documented limits.
