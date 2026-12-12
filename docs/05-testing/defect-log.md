# GeoAssets — Defect log (Phase 05, TASK-017)

Owner: QA Engineer. Status values: OPEN, FIXED (Developer), VERIFIED (QA), CLOSED, REJECTED. Severity: Critical (data loss, security, or a core flow blocked), Major (a required behaviour is wrong with a workaround), Minor (cosmetic, intermittent, or no user impact seen).

Defects go to the Developer through the Lead (team board entry TB-042). DEF-003 is a data fault in the BO's map service and goes to the BA and the BO.

| ID | Severity | Status | Owner | Summary | Evidence |
|---|---|---|---|---|---|
| DEF-001 | Minor | OPEN (intermittent) | Developer | Esri basemap "Imagery with Labels" (hybrid) fails to load and logs a console error on the map page | `evidence/p05/logs/smoke_010.log`, `smoke_012.log`, `console-probe.json` |
| DEF-002 | Minor | OPEN (intermittent) | Developer | Boundary layer switches stay disabled after the map loads, in some runs | `evidence/p05/logs/probe_network_17_run1.log`, `probe_network_17_run2.log` |
| DEF-003 | Minor | OPEN | BA and BO (map service) | English name of the Eastern Province is "Eastren Province" | `MapServer/14?f=json` on the BO map service (codedValues, code 105) |

## DEF-001 — Esri basemap console error on the map

- **Severity:** Minor (intermittent; no visible failure seen in the map)
- **Area:** Map (EP-04), console; affects smoke check "no console errors on any page"
- **Preconditions:** Logged in as admin. Desktop 1366 × 768, English (also seen in AR).
- **Steps:**
  1. Open the app and log in.
  2. Open the Map page and wait for the satellite (Imagery with Labels) base map to draw.
  3. Read the browser console.
- **Expected:** No console error on any page. The base map loads.
- **Actual:** `[esri.Basemap] Failed to load basemap (title: 'Imagery with Labels', id: 'hybrid')`. Seen in smoke_010 (the check "no console errors on any page" failed: 1 fail out of 136) and in smoke_012 (1 console error). Not reproduced in smoke_014a (0 errors) or in 6 map loads of `probe_console_17.py` (AR 375 and EN 1366, 3 repeats each).
- **Notes:** The basemap is served by Esri hosts (`basemaps.arcgis.com`, `server.arcgisonline.com`), outside the app. Please check whether the app should retry the hybrid basemap or fall back to the imagery basemap, and whether the console message is expected. The map still rendered in every run.
- **Retest:** Run `tools/qa/smoke_010.py` and `smoke_012.py` three times; console count must be 0 or the message must be explained.

## DEF-002 — Boundary layer switches disabled after the map loads

- **Severity:** Minor (intermittent; the switches worked in the last runs; no data affected)
- **Area:** Map, boundary layers (TC-198, TC-185 area; US-041 / D-066)
- **Preconditions:** Logged in as admin, Chromium, desktop 1366 × 768, English. Network to the BO map service available.
- **Steps:**
  1. Open the Map page.
  2. Wait up to 30 s for the boundary layers to load.
  3. Click the District layer switch (`[data-test="layer-district"]`).
- **Expected:** The switch is enabled once the layer metadata has loaded, and the district outline draws when it is switched on (TC-198).
- **Actual:** In two runs of `tools/qa/probe_network_17.py` (logs `probe_network_17_run1.log` and `run2.log`) the switch stayed `disabled` for the whole wait, and the click timed out. In the same runs the map and the list worked. The final run (`probe_network_17.log`, 11 checks) passed.
- **Likely cause (from reading the code path, not confirmed):** the map sets `boundariesOk = false` when any of the four boundary `load()` calls rejects, and does not retry until the page reloads. A slow or failed response from the BO map service would then leave the switches disabled.
- **Expected handling:** A failed boundary load should show `msg.boundaries_unavailable` (as in scenario B, where the service is blocked) and should retry, or allow a retry without a reload.
- **Retest:** Run `probe_network_17.py` five times and count disabled switches; also block the BO host for one load and then unblock it and reload the map.

## DEF-003 — English name of the Eastern Province reads "Eastren Province"

- **Severity:** Minor (wrong spelling in the English UI; the Arabic name is correct)
- **Owner:** BA and BO (the fix is in the BO's map service, per D-064). Not a code change.
- **Area:** Boundary data (D-062, D-064), province name in English screens and the API `name_en` field
- **Steps:**
  1. Open the BO map service province layer metadata: `MapServer/14?f=json` on `geoservices1.syadtech.com`.
  2. Read the `codedValues` of the name field; code 105 is `Eastren Province`.
  3. In the app, log in with English as the UI language and open a province label or the filter (or read the boundaries API `name_en` for the Eastern Province).
- **Expected:** "Eastern Province" in English.
- **Actual:** "Eastren Province" (typo in the service's coded-value domain). The app shows the service value in English.
- **Fix suggested:** correct the coded-value name in the service domain. The app needs no change. After the change, the boundary refresh (`POST /api/boundaries/refresh`, admin) reloads the names.
- **Retest:** `MapServer/14?f=json` shows "Eastern Province" for code 105, and the app shows it after a refresh.

## Observations (not defects, for the Lead)

These are recorded in `test-results.md` §7: OBS-01 (anonymous PATCH answers 405 instead of 401, TC-386), OBS-03 (the map reads the BO map-service metadata even with the boundary switches off; decision needed, see Q-075 in `open-questions.md`), and OBS-04 (the list total is 10,087 because earlier smoke assets remain).
