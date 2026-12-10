# Spike report — TASK-005 (Phase 03 technical spike)

| Field | Value |
|---|---|
| Author | Developer |
| Date | 2026-12-10 |
| Status | SUBMITTED (for the Lead's Phase 03 architecture decision) |
| Code | `spikes/` (spike code, not the product; see `spikes/README.md`) |
| Evidence | `docs/05-testing/evidence/TASK-005-*.png`, `spikes/map/out/metrics.json`, `spikes/loader/out/summary.json` |
| Environment | Windows 11, headless Chromium 159.0.8154.6 (project Playwright venv), **software WebGL (SwiftShader)**, office internet line |

## Summary

| # | Check | Result | Key numbers |
|---|---|---|---|
| 1 | Map page: keyless hybrid, live boundaries, 10k clustered points, RTL | **Works** | Hybrid loads with no key (0 token URLs, 0 HTTP errors, 0 calls to key-only endpoints). 10,000 points: clusters drawn in **2.45–2.88 s**, whole view idle in **3.10–3.35 s** (median 3.20 s, 3 cold runs, desktop 1366×768, software GPU). Controls on the right in Arabic, on the left in English. |
| 2 | Map-service loader | **Works**, with data issues the product loader must handle | 12 requests, **16.0 s** live (≈2.4–2.9 s per layer), 1.4 s to process offline. Counts 12 / 23 / 13 / 439 = service counts. 7 / 7 point checks pass. **Eastern Province polygon is invalid** (self-intersection near Dammam) and is repaired by make-valid. District codes are **not unique** (6 codes repeat). |
| 3 | PostGIS timings | **Blocked: Docker not running** | `docker info` → `open //./pipe/dockerDesktopLinuxEngine: The system cannot find the file specified.` Not started, nothing installed. Inputs are ready. |
| 4 | HTTPS for phones on the LAN | **Notes done** (not tested on a phone) | Recommend: ask IT for a CA phones already trust; otherwise **Caddy reverse proxy with `tls internal`** + root certificate installed once per phone. |

---

## 1. Map page (`spikes/map/`)

### What was built
`spikes/map/index.html`: ArcGIS Maps SDK for JavaScript **4.34** from Esri's CDN (the last 4.x; `4.35+` don't exist, 5.0 is the current major and is ESM-only, see "Points for the Lead"). Arabic RTL by default (`<html lang="ar" dir="rtl">`), `?lang=en` for English. Strings sit in a small `ar`/`en` object (spike only).
- **Base map:** the SDK's `'hybrid'` basemap id (World Imagery + reference labels), **no API key, no `esriConfig.apiKey`**. `?basemap=tiles` builds the D-059 fallback from the public `World_Imagery` + `Reference/World_Boundaries_and_Places` + `Reference/World_Transportation` tile services.
- **Boundaries live from the BO's service (D-061)**, toggleable in a LayerList, two variants:
  - A (default) `MapImageLayer` with sublayers 2, 1, 0, 14: the server draws lines and labels.
  - B (`?boundaries=feature`) one `FeatureLayer` per layer in a `GroupLayer`: the client draws with our symbols; labels use Arcade `DomainName()` (subtype-aware), English falls back to Arabic (D-064).
- **Assets:** 10,000 random points inside the Eastern Province (seeded, made by the loader, `points.json`, 384 KB) in a client-side `FeatureLayer` (`source: graphics`) with `featureReduction: cluster`. Status uses colour **and** shape (circle / triangle / x). Cluster counts use Arabic-Indic digits in Arabic (Arcade digit mapping, because Arcade has no locale-digit option).
- `spikes/map/run_map_spike.py` serves the folder on 127.0.0.1, opens each scenario in a **new browser context (empty cache)**, waits for the layer view and the whole view to be idle, logs every response, and saves screenshots and `out/metrics.json`.

### Keyless base map (D-059): works
| Measure | Result (every scenario) |
|---|---|
| URLs containing `token=` | 0 |
| HTTP errors (≥ 400) / failed requests / console errors | 0 / 0 / 0 |
| Requests to key-only endpoints (`basemapstyles`, `ibasemaps-api`) | 0 |
| Basemap title reported by the SDK | `صور ذات تسميات` (ar) / `Imagery with Labels` (en) |
| Imagery tiles (200) at zoom 6, desktop | 48 (`server.arcgisonline.com`, `services.arcgisonline.com`); reference layer is vector tiles from `basemaps.arcgis.com` |
| Fallback `?basemap=tiles` | Works: 48 imagery + 96 reference raster tiles, 0 errors |

Hosts contacted: `js.arcgis.com` (SDK, ~160 files), `cdn.arcgis.com`, `static.arcgis.com` (fonts), `basemaps.arcgis.com`, `server/services.arcgisonline.com` (tiles), `geoservices1.syadtech.com` (boundaries), and the local server (`points.json`). No asset data leaves the machine.

### Time to first render (D-051 target: map ≤ 3 s with 10,000 assets)
Times are from page start (`performance.now()`), Arabic, desktop 1366×768, each run in a fresh context.

| Run (variant A boundaries) | SDK loaded | View ready | Layer view created | **Clusters drawn** | **View idle** (tiles + boundaries + clusters) |
|---|---|---|---|---|---|
| 1 | 256 ms | 624 ms | 1,363 ms | **2,880 ms** | **3,103 ms** |
| 2 | 253 ms | 1,017 ms | 1,278 ms | **2,452 ms** | **3,352 ms** |
| 3 | 258 ms | 517 ms | 1,307 ms | **2,587 ms** | **3,199 ms** |
| **Median** | | | | **2,587 ms** | **3,199 ms** |

| Other scenarios (one run each) | Clusters drawn | View idle |
|---|---|---|
| English desktop | 2,527 ms | 3,394 ms |
| Arabic phone 375×812 | 1,830 ms | 1,831 ms |
| Arabic, zoomed to Dammam (z12) | 2,409 ms | 3,410 ms |
| Arabic, `?basemap=tiles` fallback | 2,083 ms | 3,029 ms |
| Variant B boundaries, z6 / z9 / Dammam z12 ar / Dammam z12 en | 1,931 / 2,455 / 2,119 / 2,185 ms | 2,723 / 2,859 / 3,108 / 2,882 ms |

Notes:
- An earlier first-ever run (cold DNS and TLS to the CDN) took 5,266 ms to view idle; later fresh-context runs were 3.0–3.4 s. Browser cache was empty in every run, so a returning user (SDK and tiles cached) will be faster. This was not measured.
- Rendering used **SwiftShader (software WebGL)**. A real GPU should be faster. This was not measured; QA should time it on a normal office PC in Phase 05.
- The ~1.2–1.5 s between "layer view created" and "clusters drawn" is cluster computation and drawing of 10k points. Loading 10k points as JSON took about 40 ms (`pointsFetched` − `sdkLoaded`).
- **Reading:** clusters appear within 3 s in all runs; the fully settled view (last imagery tile) sits at about 3.0–3.4 s in this headless set-up. I suggest the Lead fixes the D-051 test condition as "clusters visible ≤ 3 s on a normal office PC with a warm SDK cache", measured by QA.

### RTL map controls: checked
| Scenario | Position | Zoom control (measured) |
|---|---|---|
| Arabic, `top-leading` | top-start | **right**, 15 px from the right edge |
| English, `top-leading` | top-start | **left**, 15 px from the left edge |
| Arabic phone 375 px, `top-leading` | top-start | **right** |
| Arabic, SDK default `top-left` (`?ui=default`) | — | **left**, the SDK does **not** mirror `top-left` in RTL |

So the product must place widgets with `top-leading` / `bottom-leading` (never `top-left`). The map itself is not mirrored. The SDK's own widget text (LayerList, Legend, basemap title) is in Arabic when `esriConfig.locale = 'ar'`.

### Boundary layers: findings
- The service sets **scale ranges**: Province only when zoomed out (scale > 1:634,737), Municipality 1:2,750,000–1:750,000, Sub-municipality 1:750,000–1:250,000, District below 1:250,000 (about zoom 11+). Only one level shows at a time.
- **Variant A (MapImageLayer)** costs 1–2 export requests per view, but the server **labels districts with the raw domain code** (e.g. "237", "101") and draws grey 2-px lines that are hard to see on imagery (`TASK-005-map-ar-dammam-z12.png`). Labels are the same in Arabic and English.
- **Variant B (FeatureLayer)** shows the **Arabic names** in Arabic and English names with Arabic fallback in English, with our own line colours (`TASK-005-map-ar-feature-dammam-z12.png`, `…-en-…`). Cost: 17–35 query requests to the service per page view (PBF), similar total time.
- **Font bug found and fixed:** with the label font `Noto Sans`, some Arabic labels showed as garbled glyphs (`…-notosans-bug.png`). Root cause: the glyphs Esri's font service has for `Noto Sans` don't cover all Arabic forms. Using `Arial Unicode MS` fixed every label (verified by screenshot).
- The Esri hybrid reference labels (cities, roads) are **English-only** even in the Arabic interface. Arabic base-map labels need the basemap styles service, which needs a key (excluded by D-059). Our boundary labels (variant B) give Arabic district names on top.
- Clusters whose main status is "out of service" use the `x` marker, which has no fill, so the cluster is a thin cross (`TASK-005-map-ar-feature-z9.png`). The Designer should pick a filled shape (square or diamond).

### Screenshots
| File | Shows |
|---|---|
| `TASK-005-map-ar-desktop.png` | Arabic, z6, clusters with Arabic-Indic counts, controls right |
| `TASK-005-map-en-desktop.png` | English, controls left, Western digits |
| `TASK-005-map-ar-phone.png` | Arabic 375 px |
| `TASK-005-map-ar-default-ui.png` | SDK default `top-left` stays left in RTL (the wrong case) |
| `TASK-005-map-ar-dammam-z12.png` | Variant A: server labels show codes |
| `TASK-005-map-ar-feature-z6.png`, `…-feature-z9.png` | Variant B: province / municipality lines and Arabic names |
| `TASK-005-map-ar-feature-dammam-z12.png`, `TASK-005-map-en-feature-dammam-z12.png` | Variant B: district names, Arabic and English with fallback |
| `TASK-005-map-*-feature-dammam-z12-notosans-bug.png` | The garbled Arabic labels with `Noto Sans` |
| `TASK-005-map-ar-tiles-fallback.png` | D-059 fallback tile layers |

### Recommendation (check 1)
1. Keep the ArcGIS JS SDK with the keyless `'hybrid'` basemap; keep the tile-layer fallback in config only.
2. Show boundaries as **FeatureLayers (variant B)** with `DomainName()` labels, our own outline colours and the `Arial Unicode MS` label font. It is still "live from the service" (D-061) and is the only variant that shows names, not codes.
3. Load all assets in one JSON response into a client-side clustered `FeatureLayer` (10k points ≈ 384 KB raw, gzip will be far smaller); no tile server or feature service needed.
4. Place all map widgets with `*-leading` positions.
5. Choose the SDK version in Phase 03 (see "Points for the Lead").

---

## 2. Map-service loader (`spikes/loader/`)

### What was built
`loader.py` queries each layer's metadata, its count (`returnCountOnly`), and its features (`where=1=1&outFields=*&outSR=4326&f=geojson`, paged with `resultOffset` if `exceededTransferLimit`). `domains.py` translates coded values, **subtype-aware**, and returns `(name_ar, name_en, en_fallback)` with English → Arabic fallback (D-064); it has 9 unit tests (`test_domains.py`, written first and seen failing). Geometries are checked with Shapely (`is_valid`, `explain_validity`), repaired with `make_valid`, and normalised to MultiPolygon. Output: `out/boundaries.geojson`, `out/summary.json`, plus the 10k random points for the map. `--offline` re-runs from the cached raw responses without touching the service.

### Numbers (live run, 2026-12-10)
| Layer | Features (service count) | Pages | Bytes (GeoJSON) | Data request | Vertices | Invalid geometries | Arabic name missing | English → Arabic fallback | Code issues |
|---|---|---|---|---|---|---|---|---|---|
| 14 Province | 12 (12) | 1 | 2,558,402 | 2.39 s | 64,010 | **5** (ring self-intersection) | 0 | 11 of 12 | — |
| 0 Municipality | 23 (23) | 1 | 2,222,562 | 2.45 s | 55,475 | **1** (too few points, code 10515) | 0 | 21 of 23 | — |
| 1 Sub-municipality | 13 (13) | 1 | 1,879,783 | 2.58 s | 47,172 | 0 | 0 | 13 of 13 | — |
| 2 District | 439 (439) | 1 | 2,890,465 | 2.85 s | 68,873 | 0 | **4** (null code) | 182 of 439 | **6 codes repeat**: 37, 83, 94, 258, 413, 446 |

Total: 12 requests, 16.0 s live (network-bound); offline re-processing (parse, validate, repair, point checks, 10k random points) 1.4 s. All coordinates in EPSG:4326, bounding boxes inside 34.6–55.7° E, 16.4–32.2° N.

### Eastern Province and point checks
- Province code **105**: Arabic `أمانة المنطقة الشرقية`, English `Eastren Province` (typo in the service's domain), 72 polygon parts, bbox 44.98–55.67° E, 18.86–29.13° N.
- **The Eastern Province polygon is invalid as served:** ring self-intersection at 50.2143° E, 26.3739° N (Dammam/Al Khobar coast). After `make_valid` it is valid and all checks below pass.

| Point (lng, lat) | Expected | Inside Eastern Province | District found |
|---|---|---|---|
| Dammam 50.0888, 26.4207 | inside | **inside** | الأتصالات / Al Etsalat |
| Al Khobar 50.2083, 26.2794 | inside | **inside** | الخبر الجنوبية / Al Khobar Al Jnubyah |
| Dhahran (KFUPM) 50.1450, 26.3070 | inside | **inside** | جامعة الملك فهد للبترول والمعادن / KFUPM |
| Riyadh 46.6753, 24.7136 | outside | **outside** (in Riyadh province) | — |
| Jeddah 39.1925, 21.4858 | outside | **outside** (in Makkah province) | — |
| Manama 50.5860, 26.2285 | outside | **outside** (no province) | — |
| Arabian Gulf 50.4000, 26.4500 | outside | **outside** | — |

7 of 7 pass.

### Data findings the product loader must handle
1. **Invalid polygons** (5 provinces including 105, 1 municipality). In PostGIS, store `ST_MakeValid(geom)` (then `ST_CollectionExtract(…, 3)` → MultiPolygon) and assert `ST_IsValid` after loading; `ST_Covers` on the raw polygon may error or give wrong answers.
2. **District codes are not unique** across municipalities (same domain code reused, e.g. 83 in municipalities 10514 and 10504), and 4 districts have no code or name. The `boundary` key cannot be `(type, code)`. Options: `(type, municipality_code, code)` with the service `OBJECTID` for the 4 unnamed ones, or the service `OBJECTID` alone (simple, but it may change if the service owner reloads the data, which would break users' district assignments). **Question for the Lead / BO** (Q row added).
3. **Sub-municipality names live in subtype domains** (one domain per municipality; `typeIdField` is `Municipality_Name` while the attribute is `MUNICIPALITY_NAME`). A field-level-only lookup returns no names. Covered by the unit tests.
4. **English names come from a separate field** (`*_ENGNAME`) with its own domain; the English domains are sparse (province 4 values, municipality 3, sub-municipality 5, district 276). 263 districts have an English code (as in Q-051), but 6 of those codes are not in the English domain, so only 257 resolve to a name; the other 182 fall back to Arabic. All 13 sub-municipalities have an empty English field, so all 13 fall back.
5. 26 districts have no sub-municipality parent; the parent falls back to the municipality.
6. **Al-Baha (code 112, `أمانة منطقة الباحة`) is in the domain but has no feature**, which confirms D-063.
7. **Coverage:** districts cover about **0.3 %** of the Eastern Province's area and municipalities about **14 %** (planar ratio in degrees, approximate). Only 32 of the 10,000 uniform random points fall in any district. A geofenced user can therefore only work in the urban districts, and a district filter only finds assets in those areas. This matches the data but the BO should know.
8. The service's own label for districts shows the code (see check 1).

### Recommendation (check 2)
Keep the loader design from the `geo-postgis` skill (one query per layer, 4326, ≤ 2,000 per page), and add: subtype-aware domain lookup, `ST_MakeValid` + validity assertion, a composite boundary key (pending the question above), and a count check against `returnCountOnly`. Load time is about 16 s, fine for an install-time / admin command. Report the service's name problems (`Eastren`, missing English names, null district names) to the BO for correction in the service (D-064).

---

## 3. PostGIS (`spikes/postgis/`)

**Blocked: Docker not running.** `docker info` failed (`//./pipe/dockerDesktopLinuxEngine` not found). As the brief says, Docker Desktop was not started or configured and nothing was installed. No PostGIS numbers exist; none are estimated here.

Ready for a later run: `spikes/loader/out/boundaries.geojson` (487 boundaries, valid, 4326) and `spikes/map/points.json` (10,000 points).

### Recommendation (check 3)
Either the BO/Lead starts Docker Desktop and I run this check (about 30 minutes: container, load, time `ST_Covers` for province and district and the `ST_DWithin` geography query with GiST indexes), or the Lead accepts the risk. For context only (not a PostGIS measurement): the data is small (487 polygons, about 235k vertices in total, 10k points), and the 72-part province polygon is the largest single geometry. I suggest storing a subdivided copy (`ST_Subdivide`) if the province `ST_Covers` check is slow.

---

## 4. HTTPS for phones on the LAN (`spikes/https/README.md`)

Notes only; nothing installed. Full comparison and exact steps are in `spikes/https/README.md`.

| Option | Phones need | Renewal | Extra parts |
|---|---|---|---|
| A. Caddy reverse proxy, `tls internal` | Install Caddy's root certificate once | Automatic | Caddy |
| B. mkcert + app server's own TLS | Install mkcert's root once | Manual every 825 days | none at runtime |
| C. IT's enterprise CA or a public certificate for an internal name | Nothing (if managed phones / public cert) | IT / automatic | depends |

### Recommendation (check 4)
Ask the BO's IT one question first: do phones already trust an internal CA, or can IT add an internal DNS name under a company domain? If yes, **C**. If not, **A (Caddy `tls internal`)**: fixed LAN IP (+ internal DNS name), firewall allows 443, one `Caddyfile`, export `root.crt`, install it once on each iPhone (install profile **and** turn on full trust in Certificate Trust Settings) and Android phone (Install a certificate → CA certificate). Not tested on a real phone; QA must verify the padlock and the GPS prompt in Phase 05.

---

## Points for the Lead

1. **SDK version.** 4.34 is the last 4.x release on the CDN. 5.0 is the current major (ESM-only: no AMD `require`, loads via `$arcgis.import` or npm `@arcgis/core`). The spike used 4.34 as the brief said. For a product starting now, 5.x via npm is likely the longer-lived choice; I didn't test 5.x.
2. **Offline/self-hosted SDK.** The product loads the SDK from `js.arcgis.com`. Basemap tiles need the internet anyway (D-033), so this adds no new dependency, but bundling the SDK through npm avoids the CDN.
3. **D-033 note** still mentions an API key; D-059 overrides it and the spike confirms no key is needed. The D-033 row could get a cross-reference.
4. **Git:** commit `7a5a8a5` captured my in-progress spike files, including ~19 MB of generated boundary data (`spikes/loader/out/raw/`, `out/boundaries.geojson`) and a stray log (`spikes/map/out_run.log`, since deleted). I added `spikes/loader/.gitignore` for the generated files; untracking them (`git rm --cached`) is the Lead's call.
5. **Python packages:** `shapely` 2.2.0 (with `numpy`) was added to the project `.venv` for the loader spike. Nothing else was installed.
