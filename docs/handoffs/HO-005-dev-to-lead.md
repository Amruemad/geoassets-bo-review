# HO-005 · Developer → Lead · Phase 03 technical spike

```
From: Developer   To: Lead   Ref: TASK-005
Type: Handoff / Review request
Status: SUBMITTED
```

## What I produced

| File | Contents |
|---|---|
| `docs/03-engineering/spike-report.md` | Result, numbers, screenshots, problems and recommendation for each of the 4 checks |
| `spikes/README.md` | What each spike folder is and how to run it (spike code, not the product) |
| `spikes/map/index.html`, `spikes/map/run_map_spike.py` | Map page (ArcGIS JS 4.34, keyless hybrid, live boundaries in 2 variants, 10k clustered points, RTL) and the headless runner |
| `spikes/map/points.json`, `spikes/map/out/metrics.json` | 10,000 seeded points inside the Eastern Province; all measured map metrics |
| `spikes/loader/loader.py`, `domains.py`, `test_domains.py` | Map-service loader spike, subtype-aware domain translation (D-064 fallback), 9 unit tests |
| `spikes/loader/out/summary.json` | Loader counts, validity, timings, point checks |
| `spikes/postgis/README.md` | Blocked note |
| `spikes/https/README.md` | HTTPS options, recommendation, exact steps for the BO's IT |
| `docs/05-testing/evidence/TASK-005-*.png` | 12 screenshots |
| `docs/questions/open-questions.md` | Added Q-052 (boundary key, district codes not unique) |

## Results

| # | Check | Result |
|---|---|---|
| 1 | Map | **Works.** Hybrid loads keyless (0 tokens, 0 errors). 10k clusters drawn in median 2.59 s, view idle median 3.20 s (3 cold runs, software WebGL). Controls right in Arabic / left in English with `top-leading`; SDK default `top-left` does not mirror. |
| 2 | Loader | **Works.** 12 requests, 16.0 s; counts 12/23/13/439 match; 7/7 point checks pass. Eastern Province polygon invalid as served (fixed by make-valid); district codes not unique. |
| 3 | PostGIS | **Blocked: Docker not running.** |
| 4 | HTTPS | **Notes done.** Recommend IT's CA if available, otherwise Caddy `tls internal` + root certificate on phones. |

## How to run

```
.venv/Scripts/python -m unittest discover -s spikes/loader -v     # 9 tests
.venv/Scripts/python spikes/loader/loader.py --offline            # or without --offline: 12 live requests
.venv/Scripts/python spikes/map/run_map_spike.py                   # ~10 headless page loads, writes screenshots
```

## Test results

- `unittest`: 9 tests, all pass (each written first and seen failing: missing module, then the case-insensitive `typeIdField` case).
- `py_compile` on all spike Python files: OK. No linter is configured for `spikes/` (spike code, no project lint set-up yet).
- Map runner: 10 scenarios + 4 variant-B scenarios, 0 HTTP errors, 0 console errors, 0 failed requests.

## Known limitations

- Map timings are headless Chromium with **software WebGL**, empty cache, one machine and one network. A real GPU and a warm cache weren't measured.
- HTTPS steps not tried on a real phone.
- No PostGIS numbers (blocked).
- The loader's validity check uses Shapely (GEOS), the same engine as PostGIS, but not PostGIS itself.

## Installed / changed outside spikes/

- `shapely` 2.2.0 (+ `numpy`) into the project `.venv` only. Nothing system-wide; Docker not touched.
- Note: commit `7a5a8a5` picked up my in-progress spike files, including ~19 MB of generated data. I added `spikes/loader/.gitignore`; untracking is your call (spike report, "Points for the Lead" 4).

## Questions for the Lead

- Q-052: key for `boundary` rows (district codes not unique).
- Boundary display variant: I recommend FeatureLayers (names) over MapImageLayer (codes). Your decision in Phase 03.
- SDK major version: 4.34 (tested) vs 5.x (current, ESM-only, not tested).
