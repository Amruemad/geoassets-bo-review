# TASK-005: Phase 03 technical spike (map, map service, PostGIS, HTTPS)

| Field | Value |
|---|---|
| Phase | 03 (spike for the Lead's architecture decision) |
| Assignee | developer |
| Depends on | Phase 01 gate (BO APPROVED) |
| Can run in parallel with | TASK-004 |
| Status | APPROVED (check 3 pending Docker) |
| Time spent | Started 2026-12-10 17:25 · Developer submitted 2026-12-10 18:20 (≈55 min) |

## Goal
Prove, with small throw-away code, the four technical risks the Phase 03 plan depends on, so the Lead can fix the architecture on facts. **This is not the product**: no app structure, no frameworks beyond what each check needs.

## Approved inputs
- `docs/decisions/decision-log.md` D-001…D-065 (especially D-032, D-033, D-051, D-059, D-060, D-061, D-062, D-063)
- Skills: `geo-postgis`, `bilingual-rtl` in `.claude/skills/`
- Map service: `https://geoservices1.syadtech.com/arcgis/rest/services/eastern_maps/MAPVIEWR_PUBLIC/MapServer` (layers 14 Province, 0 Municipality, 1 Sub_Municipality, 2 District)

## Checks (put all spike code in `spikes/` at the repo root; one folder per check)
1. **Map page** (`spikes/map/index.html`, ArcGIS Maps SDK for JS 4.x loaded from Esri's CDN is fine for the spike): Esri **hybrid** base map with **no API key** (D-059); the 4 boundary layers shown **live** from the map service (D-061); **10,000 random points inside the Eastern Province** on a client-side layer with built-in **clustering**; Arabic RTL page with the map controls on the correct side. Measure: does the base map load keylessly? time to first render of clusters on desktop Chromium. Use the project Playwright venv (`.venv/Scripts/python`) to load the page headless and take screenshots in `docs/05-testing/evidence/TASK-005-*.png`.
2. **Map service loader** (`spikes/loader/`): query each boundary layer as GeoJSON in EPSG:4326, translate the coded-value domains to Arabic/English names (English missing → Arabic, D-064), and report counts, geometry validity, and time. Confirm the Eastern Province polygon (Province code 105) and whether Dammam, Al Khobar, Dhahran test points fall inside, and Riyadh/Jeddah/Manama outside.
3. **PostGIS** (`spikes/postgis/`): **only if Docker Desktop is running** (`docker info` succeeds). If it is not, do not try to start it or install anything; write "blocked: Docker not running" in the handoff and continue. If running: start `postgis/postgis` in a container, load the loader's output, and time `ST_Covers` (province and district) and the `ST_DWithin` geography nearby query on 10,000 points.
4. **HTTPS for phones on the LAN** (`spikes/https/`, notes only, nothing installed): compare 2–3 simple options for serving the app over HTTPS on the office network so phones get GPS and camera (D-039), e.g. `mkcert` local CA + certificate installed on phones, or a reverse proxy. Recommend one with the exact steps and what the BO's IT must do.

## Expected outputs
- `spikes/` code (it may be kept in Git as evidence; mark it clearly as spike code)
- `docs/03-engineering/spike-report.md`: for each check, what was done, numbers, screenshots, problems, and a recommendation
- Handoff `docs/handoffs/HO-005-dev-to-lead.md` (SUBMITTED)

## Rules
- Do not install software system-wide, do not start or configure Docker Desktop, do not change system settings. `npm`/`pip` packages only inside `spikes/` or the project `.venv`.
- No API keys or secrets anywhere.

## Acceptance checklist (Lead reviews against this)
- [ ] Each of the 4 checks has a clear result (works / doesn't / blocked) with evidence
- [ ] Numbers measured, not estimated
- [ ] RTL map controls checked
- [ ] Recommendation per check
- [ ] Nothing installed or changed outside `spikes/` and `.venv`

## Review notes
Filled in by the Lead.
