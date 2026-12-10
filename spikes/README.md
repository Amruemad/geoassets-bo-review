# spikes/ — SPIKE CODE (TASK-005), not the product

Throw-away code that proved the Phase 03 technical risks. Nothing here is imported by `app/`.
Results: `docs/03-engineering/spike-report.md`.

| Folder | Check | Run (from the repo root) |
|---|---|---|
| `loader/` | Map-service loader: 4 boundary layers → GeoJSON 4326, names, validity, point checks | `.venv/Scripts/python spikes/loader/loader.py` (live, 12 requests) or `--offline` (uses `out/raw/`) · tests: `.venv/Scripts/python -m unittest discover -s spikes/loader` |
| `map/` | ArcGIS JS 4.34 map: keyless hybrid, live boundaries, 10k clustered points, RTL | `.venv/Scripts/python spikes/map/run_map_spike.py` (needs `map/points.json` from the loader) |
| `postgis/` | PostGIS timings | Blocked: Docker not running (see README there) |
| `https/` | HTTPS on the LAN for phones | Notes only |

Python packages used (project `.venv` only): `playwright` (already there), `shapely` (added for the loader spike).
