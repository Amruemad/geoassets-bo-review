# GeoAssets — Defect log (Phase 05, TASK-017)

Owner: QA Engineer. Status values: OPEN, FIXED (Developer), VERIFIED (QA), CLOSED, REJECTED. Severity: Critical (data loss, security, or a core flow blocked), Major (a required behaviour is wrong with a workaround), Minor (cosmetic, intermittent, or no user impact seen).

Defects go to the Developer through the Lead (team board entry TB-042). DEF-003 is a data fault in the BO's map service and goes to the BA and the BO.

| ID | Severity | Status | Owner | Summary | Evidence |
|---|---|---|---|---|---|
| DEF-001 | Minor | CLOSED (Lead decision 2026-12-13: basemap error gone in all runs; remaining page error split to DEF-004) | Developer | Esri basemap "Imagery with Labels" (hybrid) error on the map page. The basemap message is gone, but smoke_010 still fails "no console errors on any page" in 3 of 3 runs with an uncaught page error on /map | `evidence/p05/logs/smoke_010_retest_1..3.log`, `smoke_012_retest_1,2,4.log`, `diag_pageerror_010.log` |
| DEF-002 | Minor | CLOSED (QA verified 2026-12-13) | Developer | Boundary layer switches stay disabled after the map loads, in some runs | `evidence/p05/logs/probe_network_17_run1.log`, `probe_network_17_run2.log`; retest `evidence/p05/logs/probe_network_retest_1..5.log`, `retest-17.json` |
| DEF-003 | Minor | OPEN | BA and BO (map service) | English name of the Eastern Province is "Eastren Province"; also "KhobarMunicipality" (no space) and "Damam Municipality" in the municipality names (TASK-026 review) | `MapServer/14?f=json` on the BO map service (codedValues, code 105) |
| DEF-004 | Minor | VERIFIED (Lead rerun 2026-12-13) | Developer (fixed by Lead) | Uncaught page error `_s` on /map after a theme or language switch: the asset layer is replaced before its layer view exists and `whenLayerView` rejects with no handler | `evidence/p05/logs/def004_fix_run_1..3.log`, `smoke_012_def004.log` |
| DEF-005 | Major | VERIFIED (Lead fix 2026-12-12) | Lead | BO retest of 1.1.0: a click on an asset's marker on the map does not open the popup (the list does). The view's hit test returns nothing for the client-side clustered asset layer, so the click is now also matched on screen to the markers within 30 px (one marker opens its popup, a spread cluster zooms in); the layer returns all fields. New smoke_012 check clicks the marker itself | `tools/qa/smoke_012.py` (196/0) |
| DEF-006 (#107) | Minor | VERIFIED (Lead fix 2026-12-15, TASK-031) | Lead | BO retest of 1.2.0: on the asset details page the large photo preview is cropped (a portrait photo cut off at the top and side). The preview used `object-fit: cover` in a 4:3 box; now `contain`, centred, thumbnails unchanged | `app/web/test/release-121-defects.test.ts`; `tools/qa/release_121_shots.py` (40/0); `evidence/p04/task-031/def006_*.png` |
| DEF-007 (#108) | Major | VERIFIED (Lead fix 2026-12-15, TASK-031) | Lead | BO retest of 1.2.0: in the map popup the View details button is squeezed and cut ("w det…") and the popup scrolls sideways. `flex: none` on the other buttons and `min-width: 0` on View details; the buttons now keep their label width and wrap. Also the close button stuck 8 px out of the phone sheet card | same test file; `release_121_shots.py`; `evidence/p04/task-031/def007_*.png` |
| DEF-008 (#109) | Major | VERIFIED (Lead fix 2026-12-15, TASK-031) | Lead | BO retest of 1.2.0: after moving between pages the map shows only its background and the clusters, no base map. Root cause: the view was made before the base map was on the map (DEF-001 change), so it took the asset layer's projection (WGS 84) when the assets came first. The view is now made after the base map loads | `app/web/test/asset-map-basemap.test.tsx`; `tools/qa/probe_def008_blank_map.py` (before 11/20 blank, after 0/20) |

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
- **Fix (Developer, HO-019b):** the map now loads the hybrid base map itself (`Basemap.fromId('hybrid').load()`), retries once after 2 s, and if it still fails the map keeps working with no base map and shows the toast `msg.basemap_unavailable`. Esri's own console line "Failed to load basemap" is not repeated, because the map handles it (`esriConfig.log.interceptors`, matching only that message). Root cause: the base map load rejection was not caught anywhere, and there was no retry for a short outage of the Esri host.
- **Tests:** `app/web/test/map-resilience.test.ts` ("loadWithRetry (DEF-001, DEF-002)" and "isBasemapLoadLog (DEF-001)"); `app/web/test/map-page.test.tsx` "base map failure (DEF-001) shows a short notice and the map page stays usable".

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
- **Fix (Developer, HO-019b):** root cause confirmed: one failed `load()` set `boundariesOk = false`, the switches were `disabled` on that flag, and nothing retried. Now a boundary layer load is retried once after about 2 s with a fresh layer; if it fails again the notice `msg.boundaries_unavailable` shows, the switches stay enabled, and switching one on tries the load again. The notice shows only while a layer is unavailable (it goes away when a retry works or when the failed layer's switch is turned off).
- **Tests:** `app/web/test/map-resilience.test.ts` "createBoundaryLoader (DEF-002, OBS-03)" (retry once after 2 s, unavailable after two failures, retry on the next switch-on, notice cleared); `app/web/test/map-page.test.tsx` "when the service cannot be reached it says so and keeps the switches enabled, so a switch can try again (DEF-002)". Browser check with the BO host blocked then unblocked: notice after 2.7 s, switch enabled, notice gone after a later successful switch-on.
- **Also (OBS-03 / Q-075):** the four service layers are now created only on the first switch-on, so no request goes to the BO service while all switches are off (browser check: 0 requests in 6 s with switches off). TC-185 can be retested as written.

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

---

## Retest 2026-12-13 (TASK-019, QA Engineer)

Build: `app/` with the HO-019b fixes, dev servers on API port 3100 and web port 5173 (both started and stopped by QA). Test data: QA18 assets created by `tools/qa/retest_17.py` and soft-deleted again; SMK-012 assets created by this session's smoke_012 runs soft-deleted (23 assets). Nothing committed.

### DEF-002 (boundary switches): CLOSED

| Run | Check | Result |
|---|---|---|
| probe_network_17.py, runs 1 to 5 (scenario A, TC-198 precondition) | District switch enabled after the map loads | 5 of 5 enabled |
| probe_network_17.py, runs 1 to 5 (scenario B, BO host blocked, switch turned on) | Switch stays enabled; `msg.boundaries_unavailable` shown after the retry | 5 of 5 (11 of 11 checks each run, 0 failed) |
| retest_17.py (TC-203) | Same as scenario B, English 1366, with blocked-host request count | PASS (2 blocked requests, notice shown, switch enabled) |

Note: the first batch of 5 runs had an out-of-date scenario B check (it expected a disabled switch and no switch-on). That check was updated to D-088 (the request happens on the first switch-on) and the 5 runs were repeated. Scenario A results of the first batch were 5 of 5 enabled as well.

### DEF-001 (basemap console error): REOPENED

| Run | Script | Result | Evidence |
|---|---|---|---|
| 1 | smoke_010.py | 135 passed, 1 failed: "no console errors on any page" | `logs/smoke_010_retest_1.log` |
| 2 | smoke_010.py | 135 passed, 1 failed (same check) | `logs/smoke_010_retest_2.log` |
| 3 | smoke_010.py | 135 passed, 1 failed (same check) | `logs/smoke_010_retest_3.log` |
| 1 | smoke_012.py | 142 passed, 0 failed; 0 console errors | `logs/smoke_012_retest_1.log` |
| 2 | smoke_012.py | 142 passed, 0 failed; 0 console errors | `logs/smoke_012_retest_2.log` |
| 3 | smoke_012.py | Stopped before the end: a screenshot could not be written (`OSError: [Errno 22]` on `evidence/p04/task-012/06-map-sheet-list-ar-375-light.png`). Not a result; file-system error in the harness | `logs/smoke_012_retest_3.log` |
| 4 | smoke_012.py | 141 passed, 0 failed; 0 console errors | `logs/smoke_012_retest_4.log` |

What changed: the Esri message "Failed to load basemap" no longer appears in any run. What remains: smoke_010 fails in 3 of 3 runs on an uncaught page error with the message `_s` and no stack. `tools/qa/diag_pageerror_010.py` (a copy of smoke_010 that prints the page URL) shows that it is raised on **/map**, right after the account-menu theme switch to Dark and to System, and at the language switch (`PAGEERR-AT http://localhost:5173/map`, three times per run). The same three actions in a separate check (AR, 1366, 3 runs, `scratchpad` only) raised no error, so the trigger depends on the session state that smoke_010 has built up before the map steps. This is a different symptom from the one logged on 2026-12-12; the Lead can decide whether it becomes a new defect (DEF-004). Impact seen: none; the map and the switches keep working in every run.

Steps to reproduce for the Developer:
1. Run `.venv/Scripts/python.exe tools/qa/diag_pageerror_010.py` (dev servers up, `app/.env` with the smoke admin).
2. Read the lines `PAGEERR-AT ... /map`. Each one follows a `theme:` or `language:` check of the switches check.
3. Expected: no uncaught page error. Actual: one per theme or language switch on the map page.

### Other observations of this retest (for the Lead)

- The TC-203 expected note said "switch disabled" (written before D-088). The TC is updated in `test-cases.md` (rev D-088): the switch stays enabled and the notice shows. TC-445 (P2) is updated the same way.
- TC-185 was run with all four switches off (0 BO-host requests) and with one switch turned on (BO host requested, see TC-203). Two script faults were fixed in `tools/qa/retest_17.py` (not app code): the login helper returned before the redirect to /map, so the first runs timed out on the map; and the cleanup searched with a parameter the API does not read, so leftovers from earlier runs caused 409 on setup. The canvas locator is now `[data-test="map"] canvas` (the element smoke_012 uses). The servers were up for every run.
- TC-447: after two taps the latitude and longitude show `26.420000,50.172397` and then `26.456890,50.090000`. The value `50.090000` has no decimals beyond the first two. Not a defect by itself; the Developer may confirm this value is what the tap produced.
- DEF-003 (BO map service, "Eastren Province") is unchanged and stays OPEN with the BO.

## Lead decision and DEF-004 fix (2026-12-13)

- **DEF-001 CLOSED.** Its symptom (Esri "Failed to load basemap") is gone in every retest run. The remaining page error has a different cause, so it is logged as **DEF-004**.
- **DEF-004 cause:** in `app/web/src/map/AssetMap.tsx` a theme or language change rebuilds the asset layer; the promise `view.whenLayerView(oldLayer)` then rejects and had no `catch`. Every other map promise in the file already had one.
- **Fix (Lead, 2 lines):** the chain now ends with `.catch(() => undefined)`; the inner wait is returned so it is covered too. Typecheck clean; web unit tests 392/392.
- **Verification:** `diag_pageerror_010.py` ×3 → 136 passed, 0 failed, 0 page errors each (was 135/1 in 3 of 3 before); `smoke_012.py` ×1 → 142 passed, 0 console errors.

## BO retest of 1.2.0: DEF-006, DEF-007, DEF-008 (2026-12-15, TASK-031)

Found by the BO, fixed and verified by the Lead. Causes, tests and evidence are in `docs/tasks/TASK-031-release-121-defects-ksa-data.md` (Review notes).
- **DEF-006** photo preview cropped — `assets.css` `.hero img` now `object-fit: contain`.
- **DEF-007** popup buttons — `map-page.css` `.mp-acts` wraps, no button shrinks below its label; phone sheet close button kept inside the card.
- **DEF-008** blank base map after in-app navigation — `AssetMap.tsx` makes the view only after the base map has loaded (or failed twice, DEF-001), so the view always takes the base map's projection and zoom levels.
- Regression: `release-121-defects.test.ts` (7 tests) and `asset-map-basemap.test.tsx` (3 tests) fail on the old code and pass now; browser checks on the Docker stack: `release_121_shots.py` 40/0, `probe_def008_blank_map.py` 0 of 20 blank.
