# GeoAssets 1.2.0: what changed since 1.1.0

Release date: 2026-12-15. Package: `geoassets-1.2.0.zip`. BO change request CR-07 (D-096, TASK-028); review fixes (D-097); open items fixed (D-098, TASK-029).

- **Dashboard by municipality (CR-07):** pick one or more municipalities at the top of the dashboard; every figure, the map and the recent assets then count only the assets inside them, and every link into the list keeps them.
- **Dashboard months:** each month in Registrations per month opens the list for that month; on phones every third month name is shown so the names no longer overlap.
- **Map:** the popup's Zoom to button shows its label; the filter panel shows a Status heading over the chips.
- **Own districts on the add and edit map (US-041, D-098):** a Data Entry user limited to districts sees them outlined in white with their names, and a new asset opens on them.
- **Asset list status buttons:** several statuses can be chosen together, as in the map's filter panel.
- **Small fixes:** the login theme check mark sits inside its pill; recent assets on the dashboard show the Hijri date as text (readable on phones); `start.ps1` and `drop.ps1` no longer stop when their output is saved to a file.

---

# GeoAssets 1.1.0: what changed since 1.0.0

Release date: 2026-12-15. Package: `geoassets-1.1.0.zip`. BO change requests CR-01…CR-06 (D-091, D-092, D-093, TASK-022); GitHub milestone "Release 1.1.0".

- **Map filters on the map (CR-01, CR-02):** the filter button opens and closes a filter panel on the map (status multi-select, category, district, municipality, dates, live count) instead of opening the asset list. The status chips live inside the panel.
- **Asset popup (CR-03):** selecting an asset opens a popup anchored on it with photo, number, name, status, category, district, municipality, registration date (Hijri and Gregorian), coordinates and last edit; actions View details, Edit (role-aware), Zoom to. Phones keep the bottom sheet with the same fields. The popup opens from a click on the asset's marker on the map as well as from the list (DEF-005, BO retest 2026-12-12). 
- **Clusters (CR-06, D-093):** clustering stops from 1:50,000 inward, so every asset can be clicked on its own; a click on a cluster (or on markers on top of each other) lists all its assets in the popup, each opening its card with Back to the list.
- **Login (CR-04):** split screen on computers (form + satellite image of the Eastern Province coast), centred card on tablets, image band on phones; light and dark.
- **Dashboard (CR-05):** panel layout in the style of ArcGIS Dashboards: KPI tiles, status donut chart, status-coloured map, assets by category, top 10 municipalities, registrations per month, recent assets. Every figure opens the filtered asset list. API `GET /api/dashboard` adds `by_municipality`, `monthly`, `added_30d`, `recent`.
- **Run it with one command:** `.\start.ps1` starts the whole Docker stack and `.\drop.ps1` removes it (TASK-023).
- **Documents:** technology and architecture rationale in English and Arabic (TASK-024).
- Known data note: some municipality names in the BO map service have no or misspelt English names (for example "Damam Municipality"); the app shows the service data, falling back to Arabic (see DEF-003).

---

# GeoAssets 1.0.0: release notes (original)

Release date: 2026-12-13. Package: `geoassets-1.0.0.zip`.

## What is included

| Epic | What it gives you |
|---|---|
| EP-01 Authentication and users | Login with lockout after repeated wrong passwords; the administrator creates users, changes roles, resets passwords, deactivates and reactivates. |
| EP-02 Asset registration | Add and edit assets with a system-generated number (`GA-000123`), name, category, status (Good condition, Needs maintenance, Out of service), notes, a location picked on the map or typed, and 1 to 3 photos. Nearby-asset warning (same category, distance set per category). Locations outside the Eastern Province are refused. Edit conflicts are detected. |
| EP-03 List, search, details | Asset list with search (Arabic spelling variants and digits normalized), filters, paging and details. |
| EP-04 Map | Esri hybrid base map, clustering, status filters and four live boundary layers (provinces, municipalities, sub-municipalities, districts) from the BO's map service. |
| EP-05 Categories | Bilingual categories with a nearby distance each. |
| EP-06 Dashboard | Totals and charts by status and category, with links into the list (administrator). |
| EP-07 CSV import | Excel 2016 template, CSV import with optional photos or a ZIP, a report of saved, nearby, duplicate and rejected rows. |
| EP-08 Geofencing | Per Data Entry user: districts to which adding and editing is limited. Viewing is never limited. |
| EP-09 History and deleted assets | Soft delete, restore and a full change history (administrator). |
| EP-10 Language and layout | Arabic (default, RTL) and English, phone and desktop, light and dark theme, Hijri and Gregorian dates, Arabic-Indic digits in Arabic. |
| EP-11 Operations | One `docker compose` start (database, server, HTTPS web front, nightly backup), backup and restore scripts. |

Roles: System Administrator (everything), Data Entry user (assets, import, categories), Viewer (read only). All rules are enforced on the server.

## Known limitations

- **US-041** is not in this release (cut, D-089). It stays in the backlog.
- **DEF-003:** the BO's map service names the Eastern Province "Eastren Province" in English (layer 14, code 105). This is service data; the app shows what the service sends. The BO's GIS team can correct it.
- **Al-Baha** (D-087): the province is missing from the BO's service and is not drawn; this does not affect any rule, because only the Eastern Province is accepted.
- **Performance (Q-058):** the speed targets (NFR-006) were measured on a developer PC with 10,000 assets only. Phones, Excel 2016 and the reference office PC have not been tested yet.
- Map pictures and boundary lines need internet access on the server machine and on every device.
- The nightly backup lives on the same machine unless `BACKUP_DIR` points elsewhere; copy it to another disk regularly.

## Requirements

- One Windows machine that stays on, with Docker Desktop and a fixed LAN address.
- Free ports 80 and 443 (or others set in `.env`; the database uses `127.0.0.1:5433`).
- Internet access for the map. Phones need the HTTPS certificate installed once (install guide, section 5).

## Guides

- Install: `docs/06-release/install-guide.md` (Arabic: `install-guide-ar.md`)
- Users: `docs/06-release/user-guide-en.md`, `user-guide-ar.md`
