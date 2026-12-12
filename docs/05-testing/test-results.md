# GeoAssets — Test results (Phase 05, TASK-017)

| Field | Value |
|---|---|
| Phase | 05 Testing & QA |
| Author | QA Engineer (TASK-017) |
| Status | Retest 2026-12-13 (TASK-019) SUBMITTED for Lead review (HO-019c, section 9). Figures below are after the retest. |
| Date | 2026-12-12 |
| Build under test | `app/` as committed on `main` (last commit before this run: `3f56422`); dev servers: API on port 3100 (`PORT=3100`, the port 3000 is held by another process), web on 5173 with `API_TARGET=http://127.0.0.1:3100`; PostgreSQL 16 + PostGIS 3.4 in Docker (dev database `geoassets`, test database `geoassets_test`) |
| Test plan | `docs/05-testing/test-plan.md`; cases `docs/05-testing/test-cases.md` (TC-001…TC-470) |
| Defects | `docs/05-testing/defect-log.md` (DEF-001 to DEF-003) and observations in §7 |
| Evidence | `docs/05-testing/evidence/p05/` (JSON, logs, screenshots); smoke screenshots of earlier tasks in `evidence/p04/` |

## 1. Summary

**Latest totals (§11, 518 cases): PASS 319 · PARTIAL 112 · FAIL 0 · BLOCKED 2 · NOT RUN 85.** All 470 test cases have a status. **PASS 266 · PARTIAL 103 · FAIL 0 · BLOCKED 15 · NOT RUN 86** (after the retest of 2026-12-13, section 9; the first pass of 2026-12-12 had PASS 262, PARTIAL 102, NOT RUN 91).
PARTIAL means some of the expected result was checked and the rest is named in the evidence column. NOT RUN means no evidence in this pass, with the reason.

### 1.1 By priority

| Priority | TCs | PASS | PARTIAL | FAIL | BLOCKED | NOT RUN |
|---|---:|---:|---:|---:|---:|---:|
| P1 | 278 | 220 | 48 | 0 | 9 | 1 |
| P2 | 177 | 43 | 51 | 0 | 5 | 78 |
| P3 | 15 | 3 | 4 | 0 | 1 | 7 |
| **All** | 470 | 266 | 103 | 0 | 15 | 86 |

### 1.2 By epic (section headers of `test-cases.md`)

| Epic / section | TCs | PASS | PARTIAL | FAIL | BLOCKED | NOT RUN |
|---|---:|---:|---:|---:|---:|---:|
| EP-01 · Authentication and users | 55 | 35 | 11 | 0 | 0 | 9 |
| EP-02 · Asset registration and editing | 83 | 44 | 26 | 0 | 3 | 10 |
| EP-03 · Asset list, search, filter and details | 42 | 19 | 11 | 0 | 0 | 12 |
| EP-04 · Interactive map | 24 | 8 | 4 | 0 | 1 | 11 |
| EP-05 · Categories | 23 | 14 | 7 | 0 | 0 | 2 |
| EP-06 · Dashboard | 7 | 4 | 2 | 0 | 0 | 1 |
| EP-07 · CSV import and Excel template | 52 | 39 | 8 | 0 | 2 | 3 |
| EP-08 · Geofencing | 36 | 25 | 4 | 0 | 0 | 7 |
| EP-09 · Asset history and deleted assets | 24 | 15 | 5 | 0 | 0 | 4 |
| EP-10 · Language and layout | 15 | 5 | 5 | 0 | 0 | 5 |
| EP-11 · Operations | 5 | 0 | 0 | 0 | 4 | 1 |
| Permission matrix through the API (all routes of `architecture.md` §6) **[ARCH]** | 36 | 36 | 0 | 0 | 0 | 0 |
| Cross-cutting cases (NFRs, security, operations) | 19 | 7 | 3 | 0 | 4 | 5 |
| Added after the Phase 02 designs (HO-019, TASK-004 cross-review) | 49 | 15 | 17 | 0 | 1 | 16 |

### 1.3 P1 gate

P1 cases: 278 (the 36 permission-matrix rows TC-367 to TC-402 carry no priority column and are counted as P1). PASS: 220. Not PASS: 58, of which NOT RUN: 1 (TC-359, reason in section 9). The checklist item "All P1 TCs executed or blocked with reason" is met after the retest: every P1 case not PASS has a status and a stated reason (PARTIAL and BLOCKED: section 1.3 table and section 8).

| TC | AC | Status | Reason or evidence |
|---|---|---|---|
| TC-008 | AC6 | PARTIAL | AUTO-SRV auth.test AC6 (absolute limit, API); login screen at expiry not run in UI |
| TC-013 | AC2 | PARTIAL | MX logout, then the old cookie gets 401 on the server; browser Back not run |
| TC-018 | AC4 | PARTIAL | SMK10 Viewer and Data Entry get the no-permission page on the write screens; network log of writes not captured |
| TC-021 | AC6 | PARTIAL | SMK11 Viewer details actions; SMK10 Add hidden on list; map and history screens not checked for hidden controls |
| TC-039 | AC1 | PARTIAL | AUTO-SRV users.test AC1 (new password works, old refused); login screen not run in UI |
| TC-041 | AC3 | PARTIAL | AUTO-SRV users.test AC3 (reset ends sessions, next call 401); UI login screen not run |
| TC-052 | AC2 | PARTIAL | AUTO-SRV lockout.test AC2 (msg.account_locked, UI language); browser message not run |
| TC-054 | AC4 | PARTIAL | AUTO-SRV lockout.test AC4 (admin reset clears lock); browser login not run |
| TC-056 | AC1 | PARTIAL | AUTO-SRV assets-create AC1 (number, creator, date, history entry); SMK11 details panel; full UI field list not run |
| TC-063 | AC8 | PARTIAL | FL F1: HTML name shows as literal text in list and details, no img created, no dialog; form, popup and map places not run |
| TC-067 | AC1 | PARTIAL | SMK12 Arabic-Indic digits accepted in coordinates; preview card values not checked |
| TC-069 | AC3 | PARTIAL | FL F4 GPS fix fills 26.420700 / 50.088800; pan-to-pin not run |
| TC-075 | AC1 | PARTIAL | AUTO-SRV boundaries-checks (Dammam inside, province edge inside); the six named points not all run |
| TC-081 | AC7 | PARTIAL | AUTO-SRV assets-edit AC7 and US-011 AC7 (refused move writes nothing, asset stays at P); browser not run |
| TC-082 | AC1 | PARTIAL | AUTO-SRV assets-create AC1 (msg.photo_required); browser not run |
| TC-083 | AC2 | PARTIAL | AUTO-SRV assets-create AC2 (1 and 3 photos saved); details in browser not run |
| TC-084 | AC3 | PARTIAL | AUTO-SRV assets-create AC3 (4th photo refused, msg.photo_max, nothing created); hidden Add-photo control not run |
| TC-085 | AC4 | PARTIAL | AUTO-SRV assets-create AC4 (10,485,760 bytes accepted, 10,485,761 refused); browser not run |
| TC-089 | AC8 | BLOCKED | Camera and gallery choice needs the BO's iPhone and Android phones (ENV-6); not available on the test machine |
| TC-100 | AC8 | PARTIAL | AUTO-SRV assets-create AC8 (five nearest, nearest first); dialog list order in browser not run |
| TC-108 | AC1 | PARTIAL | AUTO-SRV assets-edit AC1 (who, when, version, old and new value); details page in browser not run |
| TC-111 | AC4 | PARTIAL | AUTO-SRV assets-edit AC4 (move next to another asset warns; Save anyway recorded); browser not run |
| TC-113 | AC6 | PARTIAL | AUTO-SRV assets-edit AC6 (msg.photo_required); browser not run |
| TC-114 | AC7 | PARTIAL | AUTO-SRV assets-edit AC7 (imported asset without photo needs one); browser not run |
| TC-122 | AC3 | PARTIAL | FL F7: deleted asset gone from list, search and map data; SMK11 deleted list; dashboard and category counts not run |
| TC-133 | AC1 | BLOCKED | Real iPhone and Android over the office HTTPS address (ENV-6) not available; HTTPS deployment not run |
| TC-136 | AC4 | BLOCKED | Camera and GPS permission prompts need real phones at the HTTPS address (ENV-6) |
| TC-175 | AC1 | PARTIAL | SMK11 details panel: Hijri under the date, admin actions; all listed fields not compared |
| TC-192 | AC1 | PARTIAL | SMK12 results count and search narrows the list; the 12-asset data set was not built |
| TC-198 | AC2 | PARTIAL | NET: the district layer loads from the BO map service (MapServer/2); outline labels in the UI language not checked. Names affected by DEF-002 |
| TC-209 | AC1 | PARTIAL | SMK10 new category listed with 25 m; asset form drop-down and filter not checked |
| TC-214 | AC6 | PARTIAL | AUTO-SRV categories AC6 (markup stored as literal text); browser not run |
| TC-239 | AC5 | BLOCKED | Excel 2016 (ENV-7) is not installed on the test machine; BO's build needed |
| TC-244 | AC3 | PARTIAL | AUTO-SRV imports-rows AC3 (Windows-1256 read); file saved from Excel 2016 BLOCKED (ENV-7) |
| TC-252 | AC9 | PARTIAL | AUTO-SRV imports-rows AC9 (HTML in an imported name is literal); FL F1 (same rule on a manual asset); import report in browser not run |
| TC-299 | AC4 | PARTIAL | SMK14A geofence message names the district in Arabic and English; "no Save anyway" option not checked |
| TC-309 | AC3 | PARTIAL | AUTO-SRV assets-edit AC3 (move out: 403, asset stays); SMK12 editing outside shows no form; browser move not run |
| TC-315 | AC5 (D-036, photos) | PARTIAL | AUTO-SRV assets-edit AC5 (edit outside refused); photo-only change on an outside asset not run |
| TC-331 | AC1 | PARTIAL | AUTO-SRV assets-access (newest first, user, action, changes); SMK11 history before and after block; Hijri in history not compared |
| TC-333 | AC3 | PARTIAL | AUTO-SRV assets-access (HTML name kept as literal text in history, API); browser not run |
| TC-351 | AC5 | PARTIAL | AUTO-WEB i18n.test (keys match in both files); browser scan for raw keys not run |
| TC-358 | AC1 | PARTIAL | SMK11 Hijri date shown under the Gregorian date; exact Arabic and English strings not compared (TASK-003 intl check passed earlier) |
| TC-359 | AC2 | NOT RUN | Browser time zone UTC (P1): the Riyadh day differs from the UTC day only between 21:00 and 24:00 UTC (00:00 to 03:00 Riyadh). The retest ran at about 13:20 UTC, outside the window. Run it in that window |
| TC-362 | AC1 | BLOCKED | Nightly backup (MAN) needs the backup container on the host with a schedule; not run on the test machine |
| TC-364 | AC3 | BLOCKED | Restore test (MAN) needs the backup host and a restore target |
| TC-403 | NFR-007 (cookie) | PARTIAL | AUTO-SRV auth.test NFR-007 (HttpOnly, SameSite=Lax, Secure only over HTTPS); HTTPS deployment (Caddy) not run |
| TC-408 | NFR-004 | BLOCKED | Chrome and Edge, two latest major versions (ENV-5): only Chromium is installed on the test machine; NET and SMK runs used Chromium |
| TC-409 | NFR-004, NFR-003 | BLOCKED | iPhone with Safari (ENV-6) not available |
| TC-410 | NFR-004, NFR-003 | BLOCKED | Android phone with Chrome (ENV-6) not available |
| TC-419 | NFR-013, D-066 (7) | PARTIAL | BND: 12 provinces (13 expected, Al-Baha deferred by D-087), 23 municipalities, 13 sub-municipalities, 433 districts of 439 in the service (6 features skipped by the loader rule; 4 have no district name); AUTO-SRV boundaries-loader. English name of the Eastern Province reads "Eastren Province" (DEF-003) |
| TC-427 | AC5 | PARTIAL | SMK10 System follows the device (light device); dark device case not run |
| TC-428 | AC6 | PARTIAL | Retest 2026-12-13: choosing Dark sends no `/api/` request and device B keeps its own setting; asset_history row count not read (no HAR) |
| TC-446 | US-010 AC1, D-079 | PARTIAL | SMK12 panning fills the coordinates (pin fixed); pin-centre drift not measured |
| TC-447 | US-010 AC2, D-079 | PARTIAL | Retest 2026-12-13: two taps change the latitude and longitude to the tapped points; recentring and the metre offset not measured |
| TC-449 | US-010 AC3, AC5, D-079 | PARTIAL | SMK12 latitude 95 refused; FL F5 Riyadh refused at save; map pan to a typed point not run |
| TC-453 | US-014, US-039 AC3, D-079 | PARTIAL | AUTO-SRV assets-edit AC3/AC6 (geofenced move refused, asset stays); SMK12 outside asset has no form; second move in browser not run |
| TC-463 | US-003, D-070 | PARTIAL | MX PATCH answers 405 for logged-in roles; AUTO-SRV permissions.test (405 without a session); Allow header not recorded |
| TC-465 | US-038 AC10, D-070 | PARTIAL | AUTO-SRV assets-create AC10 (geofenced user, no districts loaded: 503; others save); location-card message not run |

## 2. What was run

| # | Run | Result | Evidence |
|---|---|---|---|
| R1 | `npm test` (app, all workspaces) | 929 of 929 pass: shared 15, server 534 (31 files), web 380 (32 files); the first line of the log shows 15 in shared (3 files) | `logs/npm-test.log` |
| R2 | `db:reset:test` with NODE_ENV=test (CLI guard) | geoassets_test reset (CLI guard; output in the log) | `logs/db-reset-test.log` |
| R3 | `tools/qa/smoke_010.py` (users, categories, login, roles, theme, language; AR 375 and EN 1366, light and dark) | 135 pass, 1 fail: "no console errors on any page" (DEF-001) | `logs/smoke_010.log` |
| R4 | `tools/qa/smoke_011.py` (list, details, history, deleted, restore, roles) | 98 pass, 0 fail | `logs/smoke_011.log` |
| R5 | `tools/qa/smoke_012.py` (map, add and edit form, picker, nearby, province, conflict) | 141 pass, 0 fail; one console message from the Esri basemap (DEF-001) | `logs/smoke_012.log` |
| R6 | `tools/qa/smoke_014a.py` (dashboard, import, details map, geofence messages, cluster ring) | 105 pass, 0 fail, 0 console errors | `logs/smoke_014a.log` |
| R7 | `tools/qa/api_permissions.py` (every route of architecture §6, 4 identities, Origin check, logout) | 184 of 185 checks pass. The one failure is the anonymous PATCH expectation (405, not 401): OBS-01 | `api-permission-matrix.json`, `logs/api_permissions.log` |
| R8 | `tools/qa/api_routes_17.py` (removed routes, history 405, theme routes, /auth/me fields) | 48 of 48 checks pass | `api-routes-17.json` |
| R9 | `tools/qa/api_nearby.py` (9.86, 9.97, 10.08 m, Tree at 0.89 m, confirm, edit self, radius 25 m, province) | 22 of 22 pass | `api-nearby.json` |
| R10 | `tools/qa/api_nearby_radius_17.py` (1 m and 100 m radius) | 7 of 7 pass | `api-nearby-radius.json` |
| R11 | `tools/qa/flows_17.py` (literal text, nearby dialog, save failure, GPS accuracy, Riyadh GPS, 360 px phone, delete effect) | 23 of 23 pass | `flows-17.json`, `TC-*.png` |
| R12 | `tools/qa/probe_network_17.py` (hosts, Referer, URL content, console, map service blocked) | 11 of 11 pass | `network-probe.json` |
| R13 | `tools/qa/perf_nfr006.py` (NFR-006 on 10,087 assets) | list, search, map and dashboard all within target (§3) | `perf-nfr006.json` |
| R14 | `tools/qa/probe_console_17.py` (console errors on map and list, 3 repeats, AR 375 and EN 1366) | no console error except the expected 401 before login (DEF-001 not reproduced) | `console-probe.json` |
| R15 | `tools/qa/diag_*.py` (diagnostics for R11, R12 and the map layer switches) | diagnostic output only; no pass or fail counted | logs |
| R16 | Boundary status API (`GET /api/boundaries/status`, `/api/boundaries?layer=`) and the BO map service metadata | 12 provinces, 23 municipalities, 13 sub-municipalities, 433 districts; the service has 12 provinces and 439 districts | §6 (DEF-003, BND notes) |

Seed data: `npm run seed:10k` added 10,000 `SEED10K-*` assets (log `evidence/p05/logs/seed-10k.log`: 10000 of 10000 inside the Eastern Province, 394 districts used). The list total at the time of the performance run was 10,087 (10,000 seeded plus 87 assets from earlier smoke runs). The seed is still in the dev database; `npm run seed:10k:remove` is run at the end of TASK-017 (see §5).

## 3. NFR-006 timings (10,087 assets, medians of 5 runs)

Machine: Windows-10-10.0.26300-SP0, 20 logical CPUs, Chromium 159.0.8154.6, headless, 1366 × 768, English. This is the test machine (a developer PC); the reference office PC is still open (Q-058), so the timings are indicative. Each case had one warm-up run that is not counted.

| Case | Target | Median | Runs (s) | Result |
|---|---:|---:|---|---|
| Asset list, first row visible (`/assets`) | ≤ 2.0 s | 0.208 s | 0.214, 0.205, 0.208, 0.222, 0.203 | PASS |
| Search, matching row shown after typing | ≤ 2.0 s | 0.348 s | 0.341, 0.839, 0.339, 0.836, 0.348 | PASS |
| Map, canvas visible after `/api/assets/map` answered | ≤ 3.0 s | 1.189 s | 1.357, 1.218, 1.092, 1.189, 1.149 | PASS |
| Dashboard, total shown | ≤ 2.0 s | 0.212 s | 0.212, 0.204, 0.214, 0.218, 0.21 | PASS |

The map timing includes the Esri base map and the 10,087 points (the cluster numbers add up to 10,087 in `TC-perf-map-10k-en-1366.png`). The search timing measures the typed text to the matching row. Phone timings (TC-414) are blocked (ENV-6).

## 4. Permission matrix (TC-367…TC-402)

Through the API for admin, Data Entry, Viewer and anonymous: 184 checks pass and 1 is OBS-01 (anonymous PATCH answers 405, not 401; TC-386 says to record it). Every write was sent with an empty or invalid body or with id 999999, and the admin-visible state (users, categories, deleted assets, list and map totals) was identical before and after each write. The Origin check (D-083) refused a foreign Origin for every role. The 36 routes of architecture §6 are covered; `POST /api/boundaries/refresh` was not called as admin because it rewrites the boundary table from the BO's map service (its refusal for other roles is checked).

## 5. Environment notes and cleanup

- Test accounts: `admin` is the SMOKE account in `app/.env` (never printed); `smoke_de` and `smoke_viewer` (Data Entry and Viewer, same password) were created by smoke_010.
- Data created by QA in the dev database, all named `QA17…`, `SMK…`, `SEED10K-…` or `DIAG…`: soft-deleted again by the scripts where the script created them. Two QA categories (`QA17 Nearby …`, `QA17 r1/r100 …`) remain because a category with a soft-deleted asset cannot be deleted (AC3 of US-031). The SEED10K assets are removed at the end (see HO-017).
- Live services used: the BO's map service (`geoservices1.syadtech.com`) and Esri basemaps over the internet, which were reachable from this machine.
- Not available here: real phones (ENV-6), Excel 2016 (ENV-7), Chrome and Edge stable (ENV-5), the performance reference PC (ENV-8, Q-058), the backup host, HTTPS with Caddy.

## 6. Boundary data observations (BND)

- The BO service has 12 provinces (codes 101–111 and 113; code 112, Al-Baha, is absent). The app loads 12. D-063 asked for Al-Baha from Natural Earth, and D-087 deferred it to TASK-014 as a cut-line candidate. TC-200 is BLOCKED by that decision, not failed.
- The English name of the Eastern Province comes from the service's coded-value domain and reads **"Eastren Province"** (DEF-003). The app shows it in English screens and the API returns it as `name_en`.
- Districts: the service has 439 features; the app stores 433. The loader skips features it cannot use; the reason for the six skipped features (and four with no `DISTRICT_NAME`) was not traced in this pass, so TC-419 is PARTIAL.

## 7. Observations for the Lead (not counted as defects)

| ID | Observation | Proposed handling |
|---|---|---|
| OBS-01 | Anonymous `PATCH /api/assets/:id` answers 405 (`msg.method_not_allowed`), not 401. TC-386 expects 401 and says "record if 405". Logged-in roles get 405 as expected. | Lead to decide whether the method check should come after the session check. Recorded, not a defect. |
| OBS-02 | In the first network-probe run (logged as DEF-002) the district switch stayed disabled (`boundariesOk` false) for the whole 30 s wait, after the map and the layers had loaded. Four later runs and the diagnostic runs showed it enabled. The failing run is in `logs/probe_network_17_run1.log` and `run2.log`. | Logged as DEF-002 (Minor, intermittent). Developer to check whether a failed boundary layer load leaves the switches disabled until a reload (no retry). |
| OBS-03 | The map requests the four BO map-service layers when it opens, even with all switches off. TC-185 (boundary layers off) expects only Esri hosts. TC-198 and TC-406 allow the BO host. | Decision needed: see question Q-075 in `docs/questions/open-questions.md`. |
| OBS-04 | Test data: the list total is 10,087 (not 10,000) because 87 assets from earlier smoke runs remain. | None; the performance figures include them. |


## 8. Per-case status

| TC | AC | Pri | Role | Status | Evidence or reason |
|---|---|---|---|---|---|
| TC-001 | AC1 | P1 | data_entry | PASS | SMK10 role menus: Data Entry (smoke_de) shows allowed items only |
| TC-002 | AC1 | P1 | viewer | PASS | SMK10 Viewer menu shows allowed items only |
| TC-003 | AC1 | P1 | admin | PASS | SMK10 admin sees all menu items (desktop) or More (phone) |
| TC-004 | AC2 | P1 | data_entry | PASS | SMK10 wrong password message; AUTO-SRV auth.test AC2 (no cookie) |
| TC-005 | AC3 | P1 | — | PASS | AUTO-SRV auth.test AC3 (unknown user, same status and body) |
| TC-006 | AC4 | P1 | data_entry | PASS | AUTO-SRV auth.test AC4 (deactivated user, msg.login_failed, no session) |
| TC-007 | AC5 | P2 | viewer | PASS | SMK10 logged out: after login the user lands on the page asked for |
| TC-008 | AC6 | P1 | data_entry | PARTIAL | AUTO-SRV auth.test AC6 (absolute limit, API); login screen at expiry not run in UI |
| TC-009 | AC6b | P1 | data_entry | PASS | AUTO-SRV auth.test AC6b (idle 59 min 200, 61 min 401; configured limit) |
| TC-010 | AC6b | P2 | data_entry | NOT RUN | Idle timeout with an open Add form (P2) not run |
| TC-011 | AC7 | P2 | — | PASS | SMK10 login screen AR/EN, light/dark: dir, lang, switches, wrong-password message |
| TC-012 | AC1 | P1 | viewer | PASS | SMK10 logout returns to login (all role views) |
| TC-013 | AC2 | P1 | viewer | PARTIAL | MX logout, then the old cookie gets 401 on the server; browser Back not run |
| TC-014 | AC3 | P2 | all | NOT RUN | Log out reachable within 2 taps at 360 px (P2) not measured |
| TC-015 | AC1 | P1 | viewer | PASS | MX POST /api/assets as Viewer: 403, admin-visible state unchanged |
| TC-016 | AC2 | P1 | data_entry | PASS | MX DELETE /api/assets/:id as Data Entry and Viewer: 403, state unchanged; AUTO-SRV assets-access |
| TC-017 | AC3 | P1 | data_entry, viewer | PASS | MX every write route refuses the Viewer with 403 msg.forbidden |
| TC-018 | AC4 | P1 | viewer | PARTIAL | SMK10 Viewer and Data Entry get the no-permission page on the write screens; network log of writes not captured |
| TC-019 | AC4 | P1 | data_entry | PASS | SMK10 Data Entry gets the no-permission page on users, dashboard and deleted assets |
| TC-020 | AC5 | P1 | logged out | PASS | MX anonymous request to every protected route: 401 msg.unauthorized |
| TC-021 | AC6 | P1 | viewer | PARTIAL | SMK11 Viewer details actions; SMK10 Add hidden on list; map and history screens not checked for hidden controls |
| TC-022 | AC7 | P1 | data_entry | PASS | AUTO-SRV permissions.test US-003 AC7 (role read on every request after a change) |
| TC-023 | AC8 | P2 | viewer | PASS | AUTO-SRV permissions.test (403 message translated) and messages.test (keys in both languages) |
| TC-024 | AC9 | P2 | viewer | NOT RUN | No-permission page way back (P2) not run |
| TC-025 | AC1 | P1 | admin | PASS | SMK10 users list rows; AUTO-SRV users.test AC1 (created, Data Entry, active, geofencing off) |
| TC-026 | AC2 | P1 | admin | PASS | AUTO-SRV users.test AC2 (username differing in case: msg.username_taken, 422) |
| TC-027 | AC3 | P2 | admin | NOT RUN | Username rules (P2) not automated and not run in UI |
| TC-028 | AC4 | P2 | admin | PARTIAL | SMK10 weak password refused in the reset dialog; create-form password rule not run |
| TC-029 | AC5 | P2 | admin | PARTIAL | AUTO-SRV users.test AC5 (role required, API); form message not run |
| TC-030 | AC6 | P2 | admin | PASS | SMK10 geofence section only for Data Entry; AUTO-SRV users.test AC4 (admin or Viewer with geofencing: 422) |
| TC-031 | AC7 | P1 | admin | PASS | SMK10 users: name with HTML shown as literal text |
| TC-032 | AC8 | P1 | data_entry, viewer | PASS | SMK10 Data Entry: no Users item, /users no-permission; MX users-list 403 for Data Entry and Viewer, 401 anonymous |
| TC-033 | AC9 | P2 | admin | NOT RUN | Usernames LTR isolation in Arabic (P2) not run |
| TC-034 | AC1 | P1 | admin | PASS | AUTO-SRV permissions.test US-003 AC7 and users.test AC1 (role change, next call 403) |
| TC-035 | AC2 | P1 | admin | PASS | AUTO-SRV users.test AC2 (geofencing off and districts cleared on role change) |
| TC-036 | AC3 | P1 | admin | PASS | AUTO-SRV users.test AC3 (last active admin cannot be demoted; allowed with a second admin) |
| TC-037 | AC4 | P1 | data_entry, viewer | PASS | MX users-update 403 for Data Entry and Viewer, 401 anonymous; AUTO-SRV permissions.test |
| TC-038 | AC5 | P2 | admin | NOT RUN | Role-change screen AC-UI (P2) not run |
| TC-039 | AC1 | P1 | admin | PARTIAL | AUTO-SRV users.test AC1 (new password works, old refused); login screen not run in UI |
| TC-040 | AC2 | P2 | admin | PARTIAL | AUTO-SRV users.test AC2 (6-character password refused, old still works); UI not run |
| TC-041 | AC3 | P1 | admin | PARTIAL | AUTO-SRV users.test AC3 (reset ends sessions, next call 401); UI login screen not run |
| TC-042 | AC4 | P1 | data_entry, viewer | PASS | MX users-password 403 for Data Entry and Viewer; AUTO-SRV permissions.test US-006 AC4 |
| TC-043 | AC5 | P2 | admin | NOT RUN | Password reset AC-UI (P2) not run |
| TC-044 | AC1 | P1 | admin | PASS | SMK10 user deactivated (flow); AUTO-SRV users.test AC1/AC2 (login blocked) |
| TC-045 | AC2 | P1 | admin | PASS | AUTO-SRV users.test AC2 (open session ends, next request 401) |
| TC-046 | AC3 | P1 | admin | PASS | SMK10 user reactivated (flow); AUTO-SRV users.test AC3 |
| TC-047 | AC4 | P1 | admin | PASS | SMK10 last active admin has the role lock and no Deactivate; AUTO-SRV users.test AC4 |
| TC-048 | AC5 | P2 | admin | NOT RUN | Last edited by shows full name (P2) not run |
| TC-049 | AC6 | P1 | data_entry, viewer | PASS | MX users-update 403 for Data Entry and Viewer, 401 anonymous; active flag unchanged |
| TC-050 | AC7 | P2 | admin | NOT RUN | Deactivate AC-UI (P2) not run |
| TC-051 | AC1 | P1 | data_entry | PASS | AUTO-SRV lockout.test AC1 (counter resets after success) |
| TC-052 | AC2 | P1 | data_entry | PARTIAL | AUTO-SRV lockout.test AC2 (msg.account_locked, UI language); browser message not run |
| TC-053 | AC3 | P1 | data_entry | PASS | AUTO-SRV lockout.test AC3 (still locked at 14 min, open after 15 min 01 s) |
| TC-054 | AC4 | P1 | admin | PARTIAL | AUTO-SRV lockout.test AC4 (admin reset clears lock); browser login not run |
| TC-055 | AC5 | P1 | — | PASS | AUTO-SRV lockout.test AC5 (unknown name locked with the same status and body) |
| TC-056 | AC1 | P1 | data_entry | PARTIAL | AUTO-SRV assets-create AC1 (number, creator, date, history entry); SMK11 details panel; full UI field list not run |
| TC-057 | AC2 | P1 | data_entry, admin | PASS | AUTO-SRV assets-create AC2 (two saves at the same moment get two numbers); asset-number.test |
| TC-058 | AC3 | P1 | data_entry | PASS | AUTO-SRV assets-create AC1 and AC3 (server number, registered_at, creator, not deleted) |
| TC-059 | AC4 | P2 | data_entry | PARTIAL | AUTO-SRV assets-create AC4 (150 saved, 151 refused); SMK12 name counter, no maxlength; live block at 151 not run |
| TC-060 | AC5 | P2 | data_entry | PASS | SMK12 no status preselected and required-field summary; AUTO-SRV assets-create AC5 |
| TC-061 | AC6 | P2 | data_entry | PARTIAL | AUTO-SRV assets-create AC6 (1000 saved, 1001 refused); UI counter not run |
| TC-062 | AC7 | P2 | data_entry | NOT RUN | Name stored exactly and LTR isolation in Arabic UI (P2) not run |
| TC-063 | AC8 | P1 | data_entry | PARTIAL | FL F1: HTML name shows as literal text in list and details, no img created, no dialog; form, popup and map places not run |
| TC-064 | AC9 | P2 | data_entry | NOT RUN | No categories state (P2) not run |
| TC-065 | AC10 | P1 | viewer | PASS | SMK10/SMK11 Viewer has no Add; MX POST /api/assets 403 for Viewer, 401 anonymous |
| TC-066 | AC11 | P2 | data_entry | PARTIAL | SMK12 form: no horizontal scroll in four views; full RTL checklist not complete |
| TC-067 | AC1 | P1 | data_entry | PARTIAL | SMK12 Arabic-Indic digits accepted in coordinates; preview card values not checked |
| TC-068 | AC2 | P2 | data_entry | PARTIAL | SMK12 panning fills the coordinates; tap-to-recentre not run |
| TC-069 | AC3 | P1 | data_entry | PARTIAL | FL F4 GPS fix fills 26.420700 / 50.088800; pan-to-pin not run |
| TC-070 | AC4 | P2 | data_entry | PASS | AUTO-SRV assets-create AC4 (rounds to 6 decimals, half up) |
| TC-071 | AC5 | P2 | data_entry | PASS | AUTO-SRV assets-create AC5 (invalid latitude or longitude); SMK12 latitude 95 refused |
| TC-072 | AC6 | P2 | data_entry | PASS | AUTO-SRV assets-create AC6 (msg.location_required) |
| TC-073 | AC7 | P2 | data_entry | NOT RUN | inputmode and tap-area check of coordinate fields (P2) not run |
| TC-074 | AC8 | P2 | data_entry | PARTIAL | SMK12 map not mirrored and tool stack on the start side; pin position and both themes not measured |
| TC-075 | AC1 | P1 | data_entry | PARTIAL | AUTO-SRV boundaries-checks (Dammam inside, province edge inside); the six named points not all run |
| TC-076 | AC2 | P1 | data_entry | PASS | NB Riyadh, Bahrain and swapped lat/lng: 422 msg.outside_province, nothing saved |
| TC-077 | AC3 | P1 | data_entry | PASS | SMK12 Riyadh refused with the message; NB 422 msg.outside_province |
| TC-078 | AC4 | P1 | data_entry | PASS | AUTO-SRV boundaries-checks (ST_Covers on the province edge is inside; Manama outside) |
| TC-079 | AC5 | P1 | admin | PASS | NB Bahrain refused (422); AUTO-SRV boundaries-checks (Manama refused) |
| TC-080 | AC6 | P1 | admin | PASS | NB Bahrain and swapped point refused (422, API) |
| TC-081 | AC7 | P1 | data_entry | PARTIAL | AUTO-SRV assets-edit AC7 and US-011 AC7 (refused move writes nothing, asset stays at P); browser not run |
| TC-082 | AC1 | P1 | data_entry | PARTIAL | AUTO-SRV assets-create AC1 (msg.photo_required); browser not run |
| TC-083 | AC2 | P1 | data_entry | PARTIAL | AUTO-SRV assets-create AC2 (1 and 3 photos saved); details in browser not run |
| TC-084 | AC3 | P1 | data_entry | PARTIAL | AUTO-SRV assets-create AC3 (4th photo refused, msg.photo_max, nothing created); hidden Add-photo control not run |
| TC-085 | AC4 | P1 | data_entry | PARTIAL | AUTO-SRV assets-create AC4 (10,485,760 bytes accepted, 10,485,761 refused); browser not run |
| TC-086 | AC5 | P1 | data_entry | PASS | AUTO-SRV assets-create AC5 (gif, heic and fake jpg refused; png accepted) |
| TC-087 | AC6 | P2 | data_entry | PARTIAL | AUTO-SRV assets-create AC6 (stored JPEG smaller, at most 1600 px); Edge and Safari viewing BLOCKED (see TC-408, TC-409) |
| TC-088 | AC7 | P2 | data_entry | PARTIAL | AUTO-SRV assets-edit AC3 (photo removal recorded); thumbnail check in browser not run |
| TC-089 | AC8 | P1 | data_entry | BLOCKED | Camera and gallery choice needs the BO's iPhone and Android phones (ENV-6); not available on the test machine |
| TC-090 | AC9 | P1 | viewer | PASS | RT photo sub-routes 404 for every role; MX POST and PUT assets refused for Viewer, 401 anonymous |
| TC-091 | AC10 | P2 | data_entry | NOT RUN | Photo slot AC-UI checklist (P2) not run |
| TC-092 | AC1 | P1 | data_entry | PASS | FL F2 nearby dialog lists "QA17 base" with its distance; NB 409 with the list; SMK12 Save anyway first, Cancel focused |
| TC-093 | AC2 | P1 | data_entry | PASS | NB 9.86 m and 9.97 m: 409 msg.nearby_warning, P listed with distance |
| TC-094 | AC2 | P1 | data_entry | PASS | NB 10.08 m saved, no warning; AUTO-SRV assets-create AC2 |
| TC-095 | AC3 | P1 | data_entry | PASS | AUTO-SRV assets-create AC3 (11.97 m saves, no warning); NB 10.08 m saved |
| TC-096 | AC4 | P1 | data_entry | PASS | NB 0.89 m in another category (Trees) saved, no warning; AUTO-SRV assets-create AC4 |
| TC-097 | AC5 | P1 | admin, data_entry | PASS | AUTO-SRV assets-create AC5 (soft-deleted neighbour ignored) |
| TC-098 | AC6 | P1 | data_entry | PASS | FL F2 Cancel keeps name and coordinates; nothing saved |
| TC-099 | AC7 | P1 | data_entry | PASS | FL F2 Save anyway saves once and opens the details; NB history records the confirmed nearby asset |
| TC-100 | AC8 | P1 | data_entry | PARTIAL | AUTO-SRV assets-create AC8 (five nearest, nearest first); dialog list order in browser not run |
| TC-101 | AC9 | P1 | data_entry | PASS | NB 24.93 m warns and 25.04 m (south) saves with a 25 m radius; AUTO-SRV assets-create AC9 |
| TC-102 | AC10 | P1 | data_entry | PASS | NBR 1 m radius: 0.89 m warns, 1.11 m saves with no warning |
| TC-103 | AC10 | P1 | data_entry | PASS | NBR 100 m radius: 99.94 m warns, 100.05 m saves with no warning |
| TC-104 | AC11 | P1 | data_entry | PASS | NB 409 with the list and nothing saved; AUTO-SRV assets-create AC11 |
| TC-105 | AC12 | P1 | data_entry, de2 | PASS | AUTO-SRV assets-create: field errors, province, photo and geofence checks all come before the nearby warning |
| TC-106 | AC13 | P2 | data_entry | NOT RUN | Arabic digits in the dialog and 360 px button layout (P2) not run |
| TC-107 | AC2 (D-053) | P1 | — | PASS | AUTO-SRV assets-create "includes an asset exactly at the radius (ST_DWithin inclusive)" |
| TC-108 | AC1 | P1 | data_entry | PARTIAL | AUTO-SRV assets-edit AC1 (who, when, version, old and new value); details page in browser not run |
| TC-109 | AC2 | P1 | data_entry | PASS | AUTO-SRV assets-create AC3 and assets-edit AC2 (asset_no, creator and dates ignored) |
| TC-110 | AC3 | P1 | data_entry | PASS | AUTO-SRV assets-edit AC3; NB edit of P without moving: 200, no warning about itself |
| TC-111 | AC4 | P1 | data_entry | PARTIAL | AUTO-SRV assets-edit AC4 (move next to another asset warns; Save anyway recorded); browser not run |
| TC-112 | AC5 | P1 | data_entry | PASS | AUTO-SRV assets-edit AC5 (category change warns, status-only change does not) |
| TC-113 | AC6 | P1 | data_entry | PARTIAL | AUTO-SRV assets-edit AC6 (msg.photo_required); browser not run |
| TC-114 | AC7 | P1 | data_entry | PARTIAL | AUTO-SRV assets-edit AC7 (imported asset without photo needs one); browser not run |
| TC-115 | AC8 | P1 | data_entry, admin | PASS | AUTO-SRV assets-edit AC8 (msg.edit_conflict, nothing changed); SMK12 conflict banner, Reload shows the other change |
| TC-116 | AC9 | P1 | data_entry, admin | PASS | AUTO-SRV assets-edit AC9 (soft-deleted asset 404, also for admin) |
| TC-117 | AC10 | P2 | data_entry | PARTIAL | AUTO-SRV assets-edit AC10 (same field rules on edit); browser not run |
| TC-118 | AC11 | P1 | viewer | PASS | SMK11 Viewer sees no Edit on details; MX PUT 403 for Viewer; PATCH 405 for logged-in roles (anonymous PATCH gives 405, see OBS-01) |
| TC-119 | AC12 | P2 | data_entry | NOT RUN | Edit screen AC-UI checklist (P2) not run |
| TC-120 | AC1 | P2 | admin | PARTIAL | SMK11 delete dialog opens with Cancel focused; dialog text (number and name) not compared |
| TC-121 | AC2 | P2 | admin | PASS | SMK11 delete dialog closes on Cancel, nothing changes |
| TC-122 | AC3 | P1 | admin | PARTIAL | FL F7: deleted asset gone from list, search and map data; SMK11 deleted list; dashboard and category counts not run |
| TC-123 | AC4 | P1 | admin | PASS | AUTO-SRV assets-access US-015 AC3/AC4 (record, photos and history kept) |
| TC-124 | AC5 | P1 | all | PASS | AUTO-SRV assets-access US-015 AC5 (non-admin 404 for asset and photos; admin sees them) |
| TC-125 | AC6 | P1 | data_entry, viewer | PASS | SMK11 Data Entry and Viewer see no Delete; MX DELETE 403 for Data Entry and Viewer |
| TC-126 | AC7 | P2 | admin | NOT RUN | Delete flow AC-UI checklist (P2) not run |
| TC-127 | AC1 | P1 | data_entry | PASS | FL F4 8 m fix: fields 26.420700 / 50.088800, accuracy shows 8 m |
| TC-128 | AC2 | P2 | data_entry | NOT RUN | Location denied message (P2) not run |
| TC-129 | AC3 | P2 | data_entry | NOT RUN | Location timeout at 15 s (P2) not run |
| TC-130 | AC4 | P1 | data_entry | PASS | FL F5 Riyadh fix: msg.outside_province at save, nothing saved |
| TC-131 | AC5 | P2 | data_entry | NOT RUN | Location AC-UI checklist (P2) not run |
| TC-132 | AC1 | P1 | data_entry | PASS | FL F6 360 px Arabic phone: picker, GPS, save once, no horizontal scroll at each step; details open |
| TC-133 | AC1 | P1 | data_entry | BLOCKED | Real iPhone and Android over the office HTTPS address (ENV-6) not available; HTTPS deployment not run |
| TC-134 | AC2 | P1 | data_entry | PASS | Retest 2026-12-13, AR 360 x 740, nearby dialog: Save anyway and Cancel inside the viewport, no horizontal scroll (`evidence/p05/TC-134-ar-360-nearby.png`, `retest-17.json`) |
| TC-135 | AC3 | P1 | data_entry | PASS | FL F3 failed save shows msg.save_failed, entries kept; second save succeeds |
| TC-136 | AC4 | P1 | data_entry | BLOCKED | Camera and GPS permission prompts need real phones at the HTTPS address (ENV-6) |
| TC-137 | AC5 | P1 | data_entry | PASS | FL F3 exactly one asset created after the failed save and the second save |
| TC-138 | AC6 | P2 | data_entry | PARTIAL | FL F6 no horizontal scroll at 360 px; full checklist on every step and dialog not run |
| TC-139 | AC1 | P1 | viewer | PASS | PERF list median 0.208 s (target 2 s) with 10,087 assets; SMK11 total shown with Arabic digits |
| TC-140 | AC2 | P1 | viewer | PASS | AUTO-SRV assets-list AC1/AC2 (deleted not counted); FL F7 |
| TC-141 | AC3 | P2 | viewer | PARTIAL | AUTO-SRV assets-list AC3 (no assets: total 0); empty-state screen not run |
| TC-142 | AC4 | P2 | viewer | NOT RUN | Category and status labels in UI language (P2) not run |
| TC-143 | AC5 | P2 | viewer | PARTIAL | AUTO-SRV assets-list AC5 (import.no_photo); list row not run |
| TC-144 | AC6 | P2 | viewer | NOT RUN | No Created-by or Last-edited column (P2) not run |
| TC-145 | AC7 | P2 | viewer | PARTIAL | SMK11 list: no horizontal overflow; checklist not complete |
| TC-146 | AC1 | P1 | viewer | PASS | AUTO-SRV assets-list AC1 (GA-000123 by number, both digit forms); SMK11 search narrows the list |
| TC-147 | AC2 | P1 | viewer | PASS | AUTO-SRV assets-list AC2 (alef, ta marbuta and ya spelling variants) |
| TC-148 | AC3 | P2 | viewer | PASS | AUTO-SRV assets-list AC3/AC4 (case and tashkeel) |
| TC-149 | AC4 | P2 | viewer | PASS | AUTO-SRV assets-list AC3/AC4 (tashkeel and spelling) |
| TC-150 | AC5 | P2 | viewer | NOT RUN | Search empty state (P2) not run in UI |
| TC-151 | AC6 | P1 | viewer | PASS | AUTO-SRV assets-list AC5/AC6/AC7 (soft-deleted asset not found) |
| TC-152 | AC7 | P2 | viewer | PASS | AUTO-SRV assets-list AC7 (notes not searched) |
| TC-153 | AC8 | P1 | viewer | PASS | AUTO-SRV assets-list AC8 (SQL text is plain text, 200, no 500) |
| TC-154 | AC9 | P2 | viewer | NOT RUN | Search AC-UI checklist (P2) not run |
| TC-155 | AC1 | P1 | viewer | PASS | AUTO-SRV assets-list AC1 (category and status together: 2); SMK11 one chip pressed |
| TC-156 | AC2 | P2 | viewer | PASS | AUTO-SRV assets-list AC2 (two categories OR: 10) |
| TC-157 | AC3 | P2 | viewer | PASS | AUTO-SRV assets-list AC3 (filters and search AND) |
| TC-158 | AC4 | P2 | viewer | PARTIAL | SMK14A drill-down chip pressed on the list; filters kept across navigation not run |
| TC-159 | AC5 | P2 | viewer | NOT RUN | Filter counts in the UI (P2) not run |
| TC-160 | AC6 | P2 | viewer | PARTIAL | SMK11 filter tag shown; active-filter badge on the phone not run |
| TC-161 | AC1 | P1 | viewer | PASS | AUTO-SRV assets-list AC1/AC2 (district: inside, border included) |
| TC-162 | AC2 | P1 | viewer | PASS | AUTO-SRV assets-list AC2 (border point included) |
| TC-163 | AC3 | P1 | viewer | PASS | AUTO-SRV assets-list AC3 (vertex shared by two districts in both) |
| TC-164 | AC4 | P2 | viewer | PASS | AUTO-SRV assets-list AC4 (district and category together) |
| TC-165 | AC5 | P2 | viewer | NOT RUN | Sort order of district names (P2) not run |
| TC-166 | AC5b | P2 | viewer | PARTIAL | AUTO-SRV boundaries-routes (Arabic name when English missing, D-064); filter inside B-NE not run |
| TC-167 | AC6 | P2 | viewer | PASS | AUTO-SRV assets-list AC6 (municipality filter) |
| TC-168 | AC7 | P2 | viewer | NOT RUN | Picker disabled with msg.boundaries_unavailable on the list (P2) not run |
| TC-169 | AC8 | P2 | viewer | NOT RUN | Filter AC-UI checklist (P2) not run |
| TC-170 | AC1 | P3 | viewer | PARTIAL | AUTO-SRV assets-list AC1 (date range, both ends inclusive); UI picker not run [P3] |
| TC-171 | AC2 | P3 | viewer | PARTIAL | AUTO-SRV assets-list AC2 (Riyadh day, not UTC); browser time zones not run [P3] |
| TC-172 | AC3 | P3 | viewer | NOT RUN | Gregorian date picker with Hijri (P3) not run |
| TC-173 | AC4 | P3 | viewer | PARTIAL | AUTO-SRV assets-list AC4 (from after to: msg.date_range_invalid); UI not run [P3] |
| TC-174 | AC5 | P3 | viewer | NOT RUN | Date filter AC-UI checklist (P3) not run |
| TC-175 | AC1 | P1 | viewer | PARTIAL | SMK11 details panel: Hijri under the date, admin actions; all listed fields not compared |
| TC-176 | AC2 | P2 | viewer | NOT RUN | Full-size photo view (P2) not run |
| TC-177 | AC3 | P1 | all | PASS | SMK11 actions by role on details: Viewer none, Data Entry Edit only, admin Edit, Delete, History |
| TC-178 | AC4 | P1 | viewer, data_entry | PASS | SMK11 not-found page in Arabic; MX GET unknown id 404; AUTO-SRV assets-access (deleted non-admin 404) |
| TC-179 | AC4 | P2 | admin | PARTIAL | SMK11 restore dialog Cancel focused; deleted-asset details page not run |
| TC-180 | AC5 | P2 | viewer | NOT RUN | Details AC-UI checklist (P2) not run |
| TC-181 | AC1 | P1 | viewer | PASS | PERF map median 1.19 s (target 3 s); map screenshot shows clusters summing to 10,087 and the satellite base map. See DEF-001 (intermittent console error) |
| TC-182 | AC2 | P2 | viewer | NOT RUN | Clusters split into markers on zoom (P2) not run |
| TC-183 | AC3 | P1 | viewer | PASS | SMK12 legend card has three status shapes; clusters and markers drawn |
| TC-184 | AC4 | P1 | viewer | PASS | AUTO-SRV assets-list (map has no deleted assets); FL F7 (deleted asset absent from map data) |
| TC-185 | AC5 | P1 | viewer | PASS | Retest 2026-12-13 (D-088): with all four switches off, 0 requests to the BO map service in one session (pan, zoom, about 2 s wait); after a switch-on the BO host is requested (TC-203 retest); no asset number or coordinate in any URL; Referer is the app origin (`retest-17.json`, `network-probe-retest-1..5.json`) |
| TC-186 | AC6 | P2 | viewer | PARTIAL | SMK12 tool stack on the start side and tap areas at 375 and 1366; legend overlap at 360 px not run |
| TC-187 | AC1 | P1 | viewer | PASS | Retest 2026-12-13: marker select shows the popup with asset number, name, category, status, one thumbnail and View details (`evidence/p05/TC-187-en-1366-popup.png`) |
| TC-188 | AC2 | P2 | viewer | NOT RUN | Popup details link (P2) not run |
| TC-189 | AC3 | P2 | viewer | NOT RUN | Popup without photo (P2) not run |
| TC-190 | AC4 | P1 | viewer | PASS | Retest 2026-12-13: the literal name `<img src=x onerror=alert(1)>` shows as text in the popup, no injected img, no dialog (`evidence/p05/TC-190-en-1366-literal-popup.png`) |
| TC-191 | AC5 | P2 | viewer | NOT RUN | Popup inside 360 px (P2) not run |
| TC-192 | AC1 | P1 | viewer | PARTIAL | SMK12 results count and search narrows the list; the 12-asset data set was not built |
| TC-193 | AC2 | P2 | viewer | NOT RUN | Single-asset search centres the map (P2) not run |
| TC-194 | AC3 | P2 | viewer | NOT RUN | Map filter sync with list (P2) not run |
| TC-195 | AC4 | P2 | viewer | NOT RUN | Map empty state (P2) not run |
| TC-196 | AC5 | P2 | viewer | NOT RUN | Map search AC-UI checklist (P2) not run |
| TC-197 | AC1 | P2 | viewer | PASS | SMK12 four boundary switches, all off; no legend in the layers panel |
| TC-198 | AC2 | P1 | viewer | PARTIAL | NET: the district layer loads from the BO map service (MapServer/2); outline labels in the UI language not checked. Names affected by DEF-002 |
| TC-199 | AC3 | P2 | viewer | NOT RUN | Only switched-on layers drawn (P2) not run |
| TC-200 | AC4 | P2 | viewer | BLOCKED | 13 provinces incl. Al-Baha: Al-Baha is not loaded (BND: 12 provinces). Deferred by D-087 (cut-line candidate); BO to confirm |
| TC-201 | AC5 | P2 | viewer | NOT RUN | Province label in Arabic when English is missing (P2) not run |
| TC-202 | AC6 | P2 | all | PARTIAL | MX boundaries-refresh 403 for Data Entry and Viewer, 401 anonymous; AUTO-SRV GET on refresh path 405; no edit tool in UI not checked |
| TC-203 | AC7 | P1 | viewer | PASS | Retest 2026-12-13 (D-088): switch turned on with the BO host blocked; the switch stays enabled and msg.boundaries_unavailable shows after the retry; map and list keep working (`evidence/p05/TC-203-en-1366-blocked-switch-on.png`, `TC-203-ar-375-boundaries-blocked.png`, probe x5) |
| TC-204 | AC8 | P2 | viewer | NOT RUN | Map layers AC-UI checklist (P2) not run |
| TC-205 | AC1 | P1 | data_entry | PASS | SMK10 three seed categories listed; AUTO-SRV categories AC1 (10 m, 0 assets) |
| TC-206 | AC2 | P2 | data_entry | PASS | AUTO-SRV categories AC2 (soft-deleted assets not counted) |
| TC-207 | AC3 | P1 | viewer | PASS | SMK10 Viewer menu; MX categories-create 403 and categories-list 200 for Viewer |
| TC-208 | AC4 | P2 | data_entry | PARTIAL | SMK10 categories: no horizontal scroll in four views; checklist not complete |
| TC-209 | AC1 | P1 | data_entry | PARTIAL | SMK10 new category listed with 25 m; asset form drop-down and filter not checked |
| TC-210 | AC2 | P2 | data_entry | PARTIAL | AUTO-SRV categories AC2 (empty name msg.required, 60 and 61 characters); counter in browser not run |
| TC-211 | AC3 | P2 | data_entry | PASS | AUTO-SRV categories AC3 (1 and 100 saved; 0, 101, 2.5 refused) |
| TC-212 | AC4 | P2 | data_entry | PASS | AUTO-SRV categories AC4 (msg.category_exists) |
| TC-213 | AC5 | P2 | data_entry | PASS | SMK10 distance typed with Arabic digits saved as 30; AUTO-SRV categories AC5 |
| TC-214 | AC6 | P1 | data_entry | PARTIAL | AUTO-SRV categories AC6 (markup stored as literal text); browser not run |
| TC-215 | AC7 | P1 | viewer | PASS | MX categories-create 403 for Viewer, 401 anonymous; AUTO-SRV categories AC7 |
| TC-216 | AC8 | P2 | data_entry | PARTIAL | SMK10 category dialog: Esc closes, Save disabled over 60 with the message; checklist not complete |
| TC-217 | AC1 | P1 | data_entry | PASS | NB radius 25 m applied to the category: 24.93 m warns; AUTO-SRV categories AC1/AC3 |
| TC-218 | AC2 | P2 | data_entry | PASS | AUTO-SRV categories AC2 (assets and history unchanged, no re-check) |
| TC-219 | AC3 | P2 | data_entry | PARTIAL | AUTO-SRV categories AC1 (rename keeps id and assets); browser not run |
| TC-220 | AC4 | P2 | data_entry | PASS | AUTO-SRV categories AC4 (same messages on update) |
| TC-221 | AC5 | P1 | viewer | PASS | MX categories-update 403 for Viewer, 401 anonymous; AUTO-SRV categories AC5 |
| TC-222 | AC6 | P2 | data_entry | NOT RUN | Category edit AC-UI checklist (P2) not run |
| TC-223 | AC1 | P3 | data_entry | PARTIAL | AUTO-SRV categories AC1 (unused category deleted); browser dropdown check not run [P3] |
| TC-224 | AC2 | P3 | data_entry | PASS | AUTO-SRV categories AC2 (msg.category_in_use with the count) [P3] |
| TC-225 | AC3 | P3 | data_entry | PASS | AUTO-SRV categories AC3 (soft-deleted assets still count as use) [P3] |
| TC-226 | AC4 | P1 | viewer | PASS | MX categories-delete 403 for Viewer, 401 anonymous; AUTO-SRV categories AC4 |
| TC-227 | AC5 | P3 | data_entry | NOT RUN | Category delete AC-UI checklist (P3) not run |
| TC-228 | AC1 | P1 | admin | PASS | AUTO-SRV dashboard.test (totals per status and category, deleted left out); SMK14A total = good + maintenance + out, equal to the API |
| TC-229 | AC2 | P2 | admin | PARTIAL | AUTO-SRV dashboard.test (recount); browser recount after one more asset not run |
| TC-230 | AC3 | P2 | admin | NOT RUN | Empty dashboard with zeros and no console error (P2) not run |
| TC-231 | AC4 | P1 | admin | PASS | PERF dashboard median 0.21 s (target 2 s) |
| TC-232 | AC5 | P2 | admin | PASS | SMK14A dashboard Arabic-Indic digits only; statuses labelled with text |
| TC-233 | AC6 | P1 | data_entry, viewer | PASS | SMK14A Data Entry and Viewer: no-permission page, no menu item; Viewer API 403; anonymous 401 |
| TC-234 | AC7 | P2 | admin | PARTIAL | SMK14A category rows open the list; status drill-down; absence of the municipality block not checked |
| TC-235 | AC1 | P1 | data_entry | PASS | AUTO-SRV imports-template AC1 (xlsx, header, 3 sample rows, one with a photo name) |
| TC-236 | AC2 | P2 | data_entry | PASS | AUTO-SRV imports-template AC2 (drop-downs; no dynamic-array functions) |
| TC-237 | AC3 | P2 | data_entry | PASS | AUTO-SRV imports-template AC3 (category added today is listed) |
| TC-238 | AC4 | P2 | data_entry | PARTIAL | AUTO-SRV imports-template AC4 (instructions AR and EN); Excel 2016 view BLOCKED (ENV-7) |
| TC-239 | AC5 | P1 | data_entry | BLOCKED | Excel 2016 (ENV-7) is not installed on the test machine; BO's build needed |
| TC-240 | AC6 | P1 | viewer | PASS | SMK14A Viewer template 403 and no-permission page; AUTO-SRV imports-template AC6; MX imports-template 403 Viewer, 401 anonymous |
| TC-241 | AC7 | P2 | data_entry | PARTIAL | SMK14A template downloads as an Excel file (zip header); checklist not complete |
| TC-242 | AC1 | P1 | data_entry | PASS | AUTO-SRV imports-rows AC1 (5 saved, Arabic names, new numbers, importer, no photo) |
| TC-243 | AC2 | P1 | data_entry | PASS | AUTO-SRV imports-csv (BOM and no-BOM read identically); imports-rows AC2 |
| TC-244 | AC3 | P1 | data_entry | PARTIAL | AUTO-SRV imports-rows AC3 (Windows-1256 read); file saved from Excel 2016 BLOCKED (ENV-7) |
| TC-245 | AC4 | P1 | data_entry | PASS | AUTO-SRV imports-rows AC4 (valid rows saved, each rejected row with its reason); SMK14A report counts right |
| TC-246 | AC5 | P1 | data_entry | PASS | AUTO-SRV imports-rows AC5 (Arabic-Indic digit coordinates read) |
| TC-247 | AC6 | P2 | data_entry | PASS | AUTO-SRV imports-rows AC6 (status and category as label or code) |
| TC-248 | AC7 | P1 | data_entry | PASS | AUTO-SRV imports-csv (10,000 data rows accepted); imports-timing (1,000 rows to completion) |
| TC-249 | AC7 | P1 | data_entry | PASS | AUTO-SRV imports-csv (10,001 rows and 10,485,761 bytes refused) |
| TC-250 | AC8 | P2 | data_entry | PASS | AUTO-SRV imports-csv (columns by name, extra column, blank line, quoted notes, trimmed values) |
| TC-251 | AC8 | P2 | data_entry | PASS | AUTO-SRV imports-csv (semicolon file refused with the save-as-CSV reason) |
| TC-252 | AC9 | P1 | data_entry | PARTIAL | AUTO-SRV imports-rows AC9 (HTML in an imported name is literal); FL F1 (same rule on a manual asset); import report in browser not run |
| TC-253 | AC10 | P2 | data_entry | PARTIAL | AUTO-SRV imports-rows AC1 (importer recorded); "Created by import" text not compared |
| TC-254 | AC11 | P1 | viewer | PASS | SMK10/SMK14A Viewer and Data Entry: no import item and no-permission page; MX imports-create 403 Viewer; AUTO-SRV imports-access |
| TC-255 | AC12 | P2 | data_entry | PARTIAL | SMK14A import page: states and messages AR 375 and EN 1366; checklist not complete |
| TC-256 | AC1 | P1 | data_entry | PASS | AUTO-SRV imports-rows AC1 (duplicate of a saved asset not saved, reported) |
| TC-257 | AC2 | P1 | data_entry | PASS | AUTO-SRV imports-rows AC2 (case, status and notes ignored in duplicate check) |
| TC-258 | AC3 | P1 | data_entry | PASS | AUTO-SRV imports-rows AC3 (Arabic spelling variants are duplicates) |
| TC-259 | AC4 | P1 | data_entry | PASS | AUTO-SRV imports-rows AC4 (double spaces, Arabic digits and trailing spaces ignored) |
| TC-260 | AC5 | P1 | data_entry | PASS | AUTO-SRV imports-rows AC5 (6-decimal place: 26.4207004 duplicate, 26.4207005 not) |
| TC-261 | AC6 | P1 | data_entry | PASS | AUTO-SRV imports-rows AC6 (about 3 m away, different name: saved and flagged nearby) |
| TC-262 | AC7 | P1 | data_entry | PASS | AUTO-SRV imports-rows AC7 (same name and place, other category: saved, no flag) |
| TC-263 | AC8 | P1 | data_entry | PASS | AUTO-SRV imports-rows AC8 (soft-deleted asset ignored) |
| TC-264 | AC9 | P1 | data_entry | PASS | AUTO-SRV imports-rows AC9 (repeat row in the same file is a duplicate) |
| TC-265 | AC10 | P1 | data_entry | PASS | AUTO-SRV imports-rows AC10 (row about 3 m from an earlier row in the file is flagged) |
| TC-266 | AC11 | P1 | data_entry | PASS | AUTO-SRV imports-rows AC11 (about 12 m away: saved, no flag) |
| TC-267 | AC1 | P1 | data_entry | PASS | AUTO-SRV imports-photos AC1 (two uploaded photos attached and compressed) |
| TC-268 | AC2 | P1 | data_entry | PASS | AUTO-SRV imports-photos AC2 (same files from one ZIP, inside a folder) |
| TC-269 | AC3 | P1 | data_entry | PASS | AUTO-SRV imports-photos AC3 (missing photo: row rejected, others saved) |
| TC-270 | AC4 | P1 | data_entry | PASS | AUTO-SRV imports-photos AC4 (gif and 10,485,761 bytes refused; 10,485,760 accepted) |
| TC-271 | AC5 | P2 | data_entry | PASS | AUTO-SRV imports-photos AC5 (no photo names: saved, marked no photo) |
| TC-272 | AC6 | P2 | data_entry | PASS | AUTO-SRV imports-photos AC6 (case-insensitive names; one copy per asset; unused count) |
| TC-273 | AC7 | P2 | data_entry | PASS | AUTO-SRV imports-photos AC7 (exactly 500 MB accepted, one byte more 413) |
| TC-274 | AC8 | P1 | data_entry, de2 | PASS | AUTO-SRV imports-photos AC8 (row outside districts or province stores no photos) |
| TC-275 | AC9 | P2 | data_entry | NOT RUN | Import photos AC-UI checklist (P2) not run |
| TC-276 | AC1 | P1 | data_entry | PASS | SMK14A report: the five counts are right and only the non-plain rows are listed; AUTO-SRV imports-rows US-050 AC1 |
| TC-277 | AC2 | P2 | data_entry | PARTIAL | AUTO-SRV imports-timing (1,000 rows to completion, time reported); progress screen and 10,000-row run not run |
| TC-278 | AC3 | P2 | data_entry | PARTIAL | AUTO-SRV imports-rows (cut-short upload: 400 msg.upload_failed, nothing saved); browser abort at 50 % not run |
| TC-279 | AC4 | P1 | data_entry, admin | PASS | AUTO-SRV imports-access (other Data Entry user 403; owner and admin 200) |
| TC-280 | AC5 | P1 | viewer | PASS | MX imports-job and imports-report 403 for Viewer, 401 anonymous; AUTO-SRV imports-access |
| TC-281 | AC6 | P2 | data_entry | NOT RUN | Import list on a phone (P2) not run |
| TC-282 | AC1 | P3 | data_entry | PASS | AUTO-SRV imports-access AC1 (UTF-8 with BOM, every row, asset numbers) [P3] |
| TC-283 | AC2 | P3 | data_entry | BLOCKED | Arabic reasons in Excel 2016 (ENV-7) [P3] |
| TC-284 | AC3 | P1 | data_entry | PASS | AUTO-SRV imports-access AC3 (cells starting with = + - @ get an apostrophe) |
| TC-285 | AC4 | P1 | all | PASS | AUTO-SRV imports-access AC4 (owner and admin download; other user, Viewer and anonymous refused) |
| TC-286 | AC5 | P3 | data_entry | NOT RUN | Import report AC-UI checklist (P3) not run |
| TC-287 | AC1 | P1 | admin | PASS | AUTO-SRV users.test AC1 (two districts shown on the user); me-districts.test |
| TC-288 | AC2 | P1 | admin | PASS | AUTO-SRV users.test AC2 (msg.select_district, nothing saved) |
| TC-289 | AC3 | P1 | admin | PASS | AUTO-SRV users.test AC1 and AC3 (saved; districts replaced as a whole list) |
| TC-290 | AC4 | P1 | admin | PASS | AUTO-SRV users.test AC4 / TC-464 (admin or Viewer with geofencing: 422, no district rows); SMK10 geofence only for Data Entry |
| TC-291 | AC5 | P2 | admin | PARTIAL | SMK10 district list loaded or unavailable warning in the form; empty boundary table not run |
| TC-292 | AC6 | P1 | admin, data_entry | PASS | SMK14A geofence message names the district (Add outside the districts); AUTO-SRV assets-create AC4 |
| TC-293 | AC7 | P1 | data_entry, viewer | PASS | MX users-update 403 for Data Entry and Viewer, 401 anonymous; AUTO-SRV permissions.test |
| TC-294 | AC8 | P2 | admin | NOT RUN | Geofence AC-UI checklist (P2) not run |
| TC-295 | AC1 | P1 | data_entry | PASS | AUTO-SRV assets-create AC1-AC3 (inside the district saved) |
| TC-296 | AC2 | P1 | data_entry | PASS | AUTO-SRV boundaries-checks (point on the border counts as inside); assets-create AC1-AC3 |
| TC-297 | AC2 | P1 | data_entry | PASS | AUTO-SRV assets-create AC1-AC3 (district vertex saved) |
| TC-298 | AC3 | P1 | data_entry | PASS | AUTO-SRV assets-create AC1-AC3 (second district saved) |
| TC-299 | AC4 | P1 | data_entry | PARTIAL | SMK14A geofence message names the district in Arabic and English; "no Save anyway" option not checked |
| TC-300 | AC5 | P1 | data_entry | PASS | AUTO-SRV assets-create AC4-AC6 (msg.geofence_blocked with district names) |
| TC-301 | AC6 | P1 | data_entry | PASS | AUTO-SRV assets-create AC4 (403, nothing saved) |
| TC-302 | AC7 | P1 | data_entry | PASS | AUTO-SRV assets-create AC7 (Save anyway does not bypass the geofence) |
| TC-303 | AC8 | P1 | admin, data_entry | PASS | AUTO-SRV assets-create AC8 (admin and geofence off save anywhere in the province) |
| TC-304 | AC9 | P1 | data_entry | PASS | AUTO-SRV assets-create AC9 (province checked before the geofence) |
| TC-305 | AC10 | P1 | all | PASS | AUTO-SRV assets-create AC10 (geofenced user, no districts loaded: 503; others save); Save anyway variant not run |
| TC-306 | AC11 | P2 | data_entry | NOT RUN | Geofence AC-UI checklist (P2) not run |
| TC-307 | AC1 | P1 | data_entry | PASS | AUTO-SRV assets-edit AC1/AC2 (inside edit and move inside saved) |
| TC-308 | AC2 | P1 | data_entry | PASS | AUTO-SRV assets-edit AC2 (move to a district vertex saved) |
| TC-309 | AC3 | P1 | data_entry | PARTIAL | AUTO-SRV assets-edit AC3 (move out: 403, asset stays); SMK12 editing outside shows no form; browser move not run |
| TC-310 | AC4 | P1 | data_entry | PASS | SMK12 asset outside the districts opens without a form; AUTO-SRV assets-edit AC4 (details tell the page Edit is not offered) |
| TC-311 | AC5 | P1 | data_entry | PASS | AUTO-SRV assets-edit AC5 (outside asset cannot be edited, even its status) |
| TC-312 | AC6 | P1 | data_entry | PASS | AUTO-SRV assets-edit AC6 (cannot move into the districts) |
| TC-313 | AC7 | P1 | data_entry | PASS | AUTO-SRV assets-edit AC7 (edit with no boundaries loaded: 503) |
| TC-314 | AC8 | P2 | data_entry | NOT RUN | Geofenced edit AC-UI checklist (P2) not run |
| TC-315 | AC5 (D-036, photos) | P1 | data_entry | PARTIAL | AUTO-SRV assets-edit AC5 (edit outside refused); photo-only change on an outside asset not run |
| TC-316 | AC1 | P1 | data_entry | PASS | AUTO-SRV imports-rows AC1 (geofenced import: 3 saved, outside row rejected with its reason) |
| TC-317 | AC2 | P1 | admin | PASS | AUTO-SRV imports-rows AC2 (administrator: all 4 saved) |
| TC-318 | AC3 | P1 | data_entry | PASS | AUTO-SRV imports-rows AC3 (Riyadh row: outside the province, not the districts) |
| TC-319 | AC4 | P2 | data_entry | NOT RUN | Geofence import AC-UI checklist (P2) not run |
| TC-320 | AC1 | P3 | data_entry | NOT RUN | Could story US-041: districts on the map while adding (P3) not run |
| TC-321 | AC2 | P3 | data_entry, admin | NOT RUN | Could story US-041 default outline (P3) not run |
| TC-322 | AC3 | P3 | data_entry | NOT RUN | Could story US-041 readability on phone (P3) not run |
| TC-323 | AC1 | P1 | data_entry | PASS | AUTO-SRV assets-create AC1 (one Created entry with all initial values) |
| TC-324 | AC2 | P1 | data_entry | PASS | AUTO-SRV assets-edit AC1/AC2 (each changed field old to new) |
| TC-325 | AC3 | P2 | data_entry | PASS | AUTO-SRV assets-edit AC3 (photo added and removed both recorded) |
| TC-326 | AC4 | P2 | data_entry | PASS | AUTO-SRV assets-edit AC4 (save without change writes no entry) |
| TC-327 | AC5 | P1 | data_entry | PASS | AUTO-SRV assets-create AC7 (Save anyway: history names the assets listed); NB history nearby_confirmed |
| TC-328 | AC6 | P1 | admin | PASS | AUTO-SRV assets-access (Deleted and Restored entries by the administrator with time) |
| TC-329 | AC7 | P1 | all | PASS | AUTO-SRV assets-edit AC7 (refused requests write nothing, history count unchanged) |
| TC-330 | AC8 | P1 | all | PASS | AUTO-SRV history-role (app role cannot UPDATE, DELETE or TRUNCATE history); app-role.test; RT history PUT, PATCH, DELETE answer 405 |
| TC-331 | AC1 | P1 | admin | PARTIAL | AUTO-SRV assets-access (newest first, user, action, changes); SMK11 history before and after block; Hijri in history not compared |
| TC-332 | AC2 | P2 | admin | PARTIAL | AUTO-SRV assets-access (category names in entries); labels in UI not run |
| TC-333 | AC3 | P1 | admin | PARTIAL | AUTO-SRV assets-access (HTML name kept as literal text in history, API); browser not run |
| TC-334 | AC4 | P1 | data_entry, viewer | PASS | SMK11 Viewer: no History action and API history 403; MX assets-history 403 for Data Entry and Viewer, 401 anonymous |
| TC-335 | AC5 | P2 | admin | NOT RUN | History on a phone (P2) not run |
| TC-336 | AC1 | P1 | admin | PASS | SMK11 deleted list row shows the asset; AUTO-SRV assets-access (who and when per deleted asset) |
| TC-337 | AC2 | P2 | admin | PARTIAL | AUTO-SRV assets-access (lists deleted assets only); the one-row UI check not run |
| TC-338 | AC3 | P2 | admin | NOT RUN | Empty deleted list message (P2) not run |
| TC-339 | AC4 | P1 | data_entry, viewer | PASS | SMK11 Data Entry no-permission page on /deleted; Viewer API 403; MX assets-deleted 403 for Data Entry and Viewer, 401 anonymous |
| TC-340 | AC5 | P2 | admin | NOT RUN | Deleted list AC-UI checklist (P2) not run |
| TC-341 | AC1 | P1 | admin | PASS | SMK11 restore: asset live again with the same number; AUTO-SRV assets-access (same data, photos, history entry, no nearby check) |
| TC-342 | AC2 | P1 | admin | PASS | AUTO-SRV assets-access (Restored entry by the administrator after Deleted) |
| TC-343 | AC3 | P2 | admin | PARTIAL | SMK11 restore dialog opens with Cancel focused; cancel leaves it deleted not run |
| TC-344 | AC4 | P2 | admin | PASS | AUTO-SRV assets-access (restore without nearby check; restored as it was) |
| TC-345 | AC5 | P1 | data_entry, viewer | PASS | MX assets-restore 403 for Data Entry and Viewer, 401 anonymous |
| TC-346 | AC6 | P2 | admin | NOT RUN | Restore AC-UI checklist (P2) not run |
| TC-347 | AC1 | P1 | — | PASS | SMK10 login: lang ar and dir rtl by default |
| TC-348 | AC2 | P2 | data_entry | NOT RUN | Language switch keeps typed values (P2) not run |
| TC-349 | AC3 | P2 | viewer | PARTIAL | SMK10 language remembered after reload; Viewer logout path not run |
| TC-350 | AC4 | P2 | viewer | PARTIAL | SMK11 asset names shown as entered (Arabic and English); category names in both languages not compared |
| TC-351 | AC5 | P1 | all | PARTIAL | AUTO-WEB i18n.test (keys match in both files); browser scan for raw keys not run |
| TC-352 | AC6 | P1 | viewer | PASS | AUTO-SRV auth.test (language saved for the user only); MX PUT /api/auth/me/language 2xx for each role |
| TC-353 | AC7 | P2 | all | NOT RUN | Language switch on the phone header and picker (P2) not run |
| TC-354 | AC1 | P1 | viewer | PASS | SMK11 and SMK14A Arabic-Indic digits only in Arabic; PERF screenshot shows Western digits in English |
| TC-355 | AC2 | P1 | data_entry | PASS | AUTO-SRV assets-create (Arabic-Indic digits accepted); categories AC5; SMK10 distance typed in Arabic digits saved |
| TC-356 | AC3 | P1 | all | PASS | NB API responses use Western digits (GA-040137, 9.86); AUTO-SRV assets-create |
| TC-357 | AC4 | P2 | viewer | NOT RUN | LTR isolation of numbers inside Arabic sentences (P2) not run |
| TC-358 | AC1 | P1 | viewer | PARTIAL | SMK11 Hijri date shown under the Gregorian date; exact Arabic and English strings not compared (TASK-003 intl check passed earlier) |
| TC-359 | AC2 | P1 | viewer | NOT RUN | Browser time zone UTC (P1): the Riyadh day differs from the UTC day only between 21:00 and 24:00 UTC (00:00 to 03:00 Riyadh). Retest ran at about 13:20 UTC, outside the window; run it in that window |
| TC-360 | AC3 | P2 | — | PARTIAL | NB history timestamps are ISO 8601 with Z; the timestamptz column type not checked |
| TC-361 | AC4 | P2 | viewer | NOT RUN | Gregorian in table cells with Hijri tooltip (P2) not run |
| TC-362 | AC1 | P1 | operator | BLOCKED | Nightly backup (MAN) needs the backup container on the host with a schedule; not run on the test machine |
| TC-363 | AC2 | P2 | operator | BLOCKED | Retention of 7 copies (MAN) needs the backup host |
| TC-364 | AC3 | P1 | operator | BLOCKED | Restore test (MAN) needs the backup host and a restore target |
| TC-365 | AC4 | P2 | operator | BLOCKED | Backup failure log (MAN) needs the backup host (disk and folder fault) |
| TC-366 | AC5 | P2 | — | NOT RUN | Backup guide in Arabic and English (P2): install guide is still a Phase 06 draft |
| TC-367 | `POST /api/auth/login` | P1 | — | PASS | AUTO-SRV permissions.test TC-367 (login public); MX login not required |
| TC-368 | `POST /api/auth/logout` | P1 | — | PASS | MX logout: 2xx for each role; old cookie then 401; AUTO-SRV auth.test |
| TC-369 | `GET /api/auth/me` | P1 | — | PASS | MX GET /api/auth/me: 200 for each role, 401 anonymous; AUTO-SRV auth.test (no password or hash field) |
| TC-370 | `PUT /api/auth/me/language` | P1 | — | PASS | MX PUT /api/auth/me/language: own language only, invalid value 422, 401 anonymous |
| TC-371 | `GET /api/users` | P1 | — | PASS | MX GET /api/users: 200 admin, 403 Data Entry and Viewer, 401 anonymous |
| TC-372 | `POST /api/users` | P1 | — | PASS | MX POST /api/users: 403 Data Entry and Viewer, 401 anonymous, admin refused only on empty body (422) |
| TC-373 | `PUT /api/users/:id` (role) | P1 | — | PASS | MX PUT /api/users/:id (role): 403 Data Entry and Viewer, 401 anonymous |
| TC-374 | `PUT /api/users/:id` (active false/true) | P1 | — | PASS | MX PUT /api/users/:id (active): 403 Data Entry and Viewer, 401 anonymous |
| TC-375 | `PUT /api/users/:id` (geofence, districts) | P1 | — | PASS | MX PUT /api/users/:id (geofence): 403 Data Entry and Viewer, 401 anonymous; AUTO-SRV users.test 422 for admin target |
| TC-376 | `POST /api/users/:id/password` | P1 | — | PASS | MX POST /api/users/:id/password: 403 Data Entry and Viewer, 401 anonymous |
| TC-377 | `GET /api/categories` | P1 | — | PASS | MX GET /api/categories: 200 for every role (names for filters), 401 anonymous |
| TC-378 | `POST /api/categories` | P1 | — | PASS | MX POST /api/categories: 403 Viewer, 401 anonymous, Data Entry and admin allowed |
| TC-379 | `PUT /api/categories/:id` | P1 | — | PASS | MX PUT /api/categories/:id: 403 Viewer, 401 anonymous, others allowed |
| TC-380 | `DELETE /api/categories/:id` (unused) | P1 | — | PASS | MX DELETE /api/categories/:id: 403 Viewer, 401 anonymous, others allowed |
| TC-381 | `GET /api/assets` | P1 | — | PASS | MX GET /api/assets: 200 for every role, 401 anonymous; AUTO-SRV deleted not listed |
| TC-382 | `GET /api/assets/map` | P1 | — | PASS | MX GET /api/assets/map: 200 for every role, 401 anonymous; AUTO-SRV deleted not listed |
| TC-383 | `GET /api/assets/:id` (not deleted / deleted) | P1 | — | PASS | MX GET /api/assets/:id: 404 for an unknown id, 401 anonymous; AUTO-SRV assets-access (deleted: 404 for non-admin) |
| TC-384 | `POST /api/assets` | P1 | — | PASS | MX POST /api/assets: 403 Viewer, 401 anonymous; Data Entry allowed; AUTO-SRV geofence refusals 403 |
| TC-385 | `PUT /api/assets/:id` | P1 | — | PASS | MX PUT /api/assets/:id: 403 Viewer, 401 anonymous; AUTO-SRV geofence (outside asset 403) |
| TC-386 | `PATCH /api/assets/:id` | P1 | — | PASS | MX PATCH /api/assets/:id: 405 for every logged-in role (anonymous gets 405 too; the TC allows recording it, OBS-01) |
| TC-387 | `DELETE /api/assets/:id` | P1 | — | PASS | MX DELETE /api/assets/:id: 403 Data Entry and Viewer, 401 anonymous |
| TC-388 | `POST /api/assets/:id/restore` | P1 | — | PASS | MX POST /api/assets/:id/restore: 403 Data Entry and Viewer, 401 anonymous |
| TC-389 | `GET /api/assets/deleted` | P1 | — | PASS | MX GET /api/assets/deleted: 403 Data Entry and Viewer, 401 anonymous, admin 200 |
| TC-390 | `GET /api/assets/:id/history` | P1 | — | PASS | MX GET /api/assets/:id/history: 403 Data Entry and Viewer, 401 anonymous |
| TC-391 | `PUT`, `PATCH`, `DELETE /api/assets/:id/history` | P1 | — | PASS | RT PUT, PATCH and DELETE /api/assets/:id/history: 405 for each logged-in role; anonymous 401 or 405 |
| TC-392 | `POST /api/assets/:id/photos` (route removed) | P1 | — | PASS | RT POST /api/assets/:id/photos: 404 for every role (route removed, D-070) |
| TC-393 | `DELETE /api/assets/:id/photos/:photoId` (route removed) | P1 | — | PASS | RT DELETE /api/assets/:id/photos/:photoId: 404 for every role (route removed, D-070) |
| TC-394 | `GET /api/photos/:file` (visible asset) | P1 | — | PASS | AUTO-SRV assets-access (photo served to any logged-in role); MX GET /api/photos anonymous 401 |
| TC-395 | `GET /api/photos/:file` (soft-deleted asset) | P1 | — | PASS | AUTO-SRV assets-access (photo of a deleted asset: 404 for non-admin) |
| TC-396 | `GET /api/imports/template.xlsx` | P1 | — | PASS | MX GET /api/imports/template.xlsx: 403 Viewer, 401 anonymous, Data Entry and admin allowed |
| TC-397 | `POST /api/imports` | P1 | — | PASS | MX POST /api/imports: 403 Viewer, 401 anonymous; AUTO-SRV imports-access |
| TC-398 | `GET /api/imports/:id` (`de1`'s import) | P1 | — | PASS | AUTO-SRV imports-access (another Data Entry user 403, owner and admin ok); MX imports-job 403 Viewer |
| TC-399 | `GET /api/imports/:id/report.csv` (`de1`'s import) | P1 | — | PASS | AUTO-SRV imports-access (report: owner and admin; other Data Entry user 403) |
| TC-400 | `GET /api/boundaries?layer=district` | P1 | — | PASS | MX GET /api/boundaries: 200 for every role, 401 anonymous |
| TC-401 | `POST /api/boundaries/refresh` | P1 | — | PASS | MX POST /api/boundaries/refresh: 403 Data Entry and Viewer, 401 anonymous (admin not called: it rewrites the boundary table); AUTO-SRV boundaries-routes |
| TC-402 | `GET /api/dashboard` | P1 | — | PASS | MX GET /api/dashboard: 200 admin, 403 Data Entry and Viewer, 401 anonymous |
| TC-403 | NFR-007 (cookie) | P1 | all | PARTIAL | AUTO-SRV auth.test NFR-007 (HttpOnly, SameSite=Lax, Secure only over HTTPS); HTTPS deployment (Caddy) not run |
| TC-404 | NFR-007 (hash) | P1 | admin | PASS | AUTO-SRV auth.test (no password or hash field), users.test (never returns password or hash) |
| TC-405 | NFR-007 (SQL) | P1 | viewer | PASS | AUTO-SRV assets-list AC8 and arabic-sql; injection text returns 200 or refused, no 500 |
| TC-406 | NFR-012 | P1 | all | PASS | NET: fonts, scripts and styles served from the app origin (1,114 requests); only Esri basemap hosts and the BO map service are external |
| TC-407 | NFR-008 | P1 | all | PASS | NET: Referer on every external request is the app origin only (no path, no query, no asset data) |
| TC-408 | NFR-004 | P1 | data_entry | BLOCKED | Chrome and Edge, two latest major versions (ENV-5): only Chromium is installed on the test machine; NET and SMK runs used Chromium |
| TC-409 | NFR-004, NFR-003 | P1 | data_entry | BLOCKED | iPhone with Safari (ENV-6) not available |
| TC-410 | NFR-004, NFR-003 | P1 | data_entry | BLOCKED | Android phone with Chrome (ENV-6) not available |
| TC-411 | NFR-006 (search) | P1 | viewer | PASS | PERF search median 0.35 s (target 2 s) on 10,087 assets |
| TC-412 | NFR-005 (A-04) | P2 | mixed | NOT RUN | 20 concurrent users, 90th percentile (P2) not run |
| TC-413 | NFR-005 (50 users) | P2 | admin | NOT RUN | 50 accounts listed and logging in (P2) not run |
| TC-414 | NFR-006 (phone map, NM-04) | P2 | viewer | BLOCKED | Phone map timing on an Android phone (ENV-6) not available |
| TC-415 | NFR-014 | P2 | viewer | PASS | SMK12 legend shapes; SMK14A status shapes on the stacked bar |
| TC-416 | NFR-015 | P2 | each role | NOT RUN | Tasks per role within two taps (P2) not run |
| TC-417 | NFR-001, RC-10 | P2 | all | NOT RUN | Translated error and loading states with the server stopped (P2) not run |
| TC-418 | `bilingual-rtl` (logical CSS) | P2 | — | NOT RUN | Logical CSS only (lint of built CSS) (P2) not run |
| TC-419 | NFR-013, D-066 (7) | P1 | admin | PARTIAL | BND: 12 provinces (13 expected, Al-Baha deferred by D-087), 23 municipalities, 13 sub-municipalities, 433 districts of 439 in the service (6 features skipped by the loader rule; 4 have no district name); AUTO-SRV boundaries-loader. English name of the Eastern Province reads "Eastren Province" (DEF-003) |
| TC-420 | D-032 (5), test data | P1 | — | PASS | AUTO-SRV boundaries-checks (ST_Covers expected results for the fixture points) |
| TC-421 | BR-001, D-043 | P2 | admin | PARTIAL | AUTO-SRV asset-number (format, increases); the rule after a deletion (no reuse) not run |
| TC-422 | AC1 | P1 | visitor | PASS | SMK10 theme: dark applied; saved on the device; System option selected |
| TC-423 | AC2 | P2 | visitor | PASS | SMK10 theme change applied without reload; typed value kept on the login screen |
| TC-424 | AC3 | P2 | all | PARTIAL | SMK10 account menu holds theme, language and logout; three options with the check mark not compared |
| TC-425 | AC3 | P2 | all | BLOCKED | Arabic theme labels depend on Q-061 (BO); not final |
| TC-426 | AC4 | P2 | visitor | NOT RUN | Theme stays light after the device changes (P2) not run |
| TC-427 | AC5 | P1 | viewer, admin | PARTIAL | SMK10 System follows the device (light device); dark device case not run |
| TC-428 | AC6 | P1 | viewer | PARTIAL | Retest 2026-12-13: choosing Dark sends no `/api/` request (request events, no HAR); device B keeps its own setting; asset_history row count not read |
| TC-429 | AC7 | P2 | visitor | NOT RUN | Storage blocked: fallback to System, no console error (P2) not run |
| TC-430 | AC8 | P2 | — | NOT RUN | Computed contrast of token pairs (P2) not run; the web token tests have no contrast assertions |
| TC-431 | AC8 | P2 | all | NOT RUN | Rendered contrast on the 13 screens (P2) not run |
| TC-432 | AC9 | P2 | viewer | NOT RUN | Map imagery identical in both themes (P2) not run |
| TC-433 | AC10 | P2 | viewer | NOT RUN | Status shapes in greyscale (P2) not run |
| TC-434 | AC11 | P2 | all | NOT RUN | Reduced transparency run (P2) not run |
| TC-435 | AC12 | P2 | all | NOT RUN | Theme and language independent (P2) not run |
| TC-436 | AC13 | P2 | — | NOT RUN | Lint for colour literals outside tokens (P2) not run |
| TC-437 | AC14 | P1 | visitor, all roles | PASS | RT GET and PUT /api/theme and PUT /api/auth/me/theme: 404 for every role; /api/auth/me has no theme field |
| TC-438 | AC15 | P2 | all | PARTIAL | SMK10 theme switch visible on login and account menu at 375 px; 360 px clipping and tap area not run |
| TC-439 | FR-057 (ST-120) | P2 | visitor | NOT RUN | No light flash before first paint (P2) not run |
| TC-440 | US-027 AC8, D-077 | P2 | viewer | PARTIAL | SMK12 layers panel holds boundary switches only; legend card holds legend only; the opening-hides-other rule not run |
| TC-441 | US-024 AC3, D-077 | P2 | viewer | PARTIAL | SMK12 legend closes on Esc; aria-expanded and focus return not checked |
| TC-442 | NFR-003, D-077 | P2 | viewer | PARTIAL | SMK12 tap areas of 44 px for stack and legend button; visual sizes 36-40 px and 28-32 px not measured |
| TC-443 | NFR-014, D-077 | P2 | viewer | PASS | SMK12 four status chips, names only, one pressed; markers and legend show shapes |
| TC-444 | RC-12, D-077 | P2 | viewer | PARTIAL | SMK12 stack on the start side at 375 and 1366 px; 360 px overlap and both themes not run |
| TC-445 | US-027 AC7, D-077 | P2 | viewer | PARTIAL | Retest 2026-12-13 (D-088): switches stay enabled and msg.boundaries_unavailable shows after a switch-on (probe x5); legend check not run |
| TC-446 | US-010 AC1, D-079 | P1 | data_entry | PARTIAL | SMK12 panning fills the coordinates (pin fixed); pin-centre drift not measured |
| TC-447 | US-010 AC2, D-079 | P1 | data_entry | PARTIAL | Retest 2026-12-13 (desktop 1366, picker): two taps change the latitude and longitude fields to the tapped points; recentring and the metre offset not measured |
| TC-448 | US-016 AC1, D-079 | P1 | data_entry | PASS | FL F4 accuracy 8 m then 120 m: fields and accuracy text update |
| TC-449 | US-010 AC3, AC5, D-079 | P1 | data_entry | PARTIAL | SMK12 latitude 95 refused; FL F5 Riyadh refused at save; map pan to a typed point not run |
| TC-450 | US-010 AC6, D-079 | P2 | data_entry | PASS | SMK12 Use this location disabled until a pin is placed |
| TC-451 | US-010, D-079 | P2 | data_entry | NOT RUN | Close keeps P; Use this location stores the new centre (P2) not run |
| TC-452 | US-010, D-079 | P2 | data_entry | NOT RUN | Desktop has no separate picker (P2) not run |
| TC-453 | US-014, US-039 AC3, D-079 | P1 | data_entry | PARTIAL | AUTO-SRV assets-edit AC3/AC6 (geofenced move refused, asset stays); SMK12 outside asset has no form; second move in browser not run |
| TC-454 | D-079 | P2 | data_entry | NOT RUN | Panning changes no asset location (P2) not run |
| TC-455 | US-017, D-079 | P2 | data_entry | NOT RUN | Pin centre on a phone within 2 px (P2) not run |
| TC-456 | US-032, D-080 | P2 | admin | PARTIAL | SMK14A dashboard without a municipality block; API response field check not run |
| TC-457 | US-032, D-080 | P2 | admin | PASS | SMK14A category row opens the list filtered by that category |
| TC-458 | US-045 AC6, D-080 | P2 | admin | PARTIAL | SMK11 restore dialog with Cancel focused; title and body not compared with screen 04 |
| TC-459 | US-045 AC3, D-080 | P2 | admin | NOT RUN | Esc or outside click cancels; double click restores once (P2) not run |
| TC-460 | US-050, D-080 | P2 | admin, data_entry | PASS | RT GET /api/imports (no list route): 404 or 405; SMK14A report opens after an import with View assets |
| TC-461 | US-005, D-080 | P2 | admin | PASS | AUTO-SRV users.test TC-461 (username and full name read-only on edit) |
| TC-462 | NFR-015, D-080 | P2 | all | NOT RUN | One h1 and header rules per screen (P2) not run |
| TC-463 | US-003, D-070 | P1 | all | PARTIAL | MX PATCH answers 405 for logged-in roles; AUTO-SRV permissions.test (405 without a session); Allow header not recorded |
| TC-464 | US-037 AC4, D-070 | P1 | admin | PASS | AUTO-SRV users.test TC-464 (admin or Viewer target 422, no district rows; Data Entry target accepted; Data Entry call 403) |
| TC-465 | US-038 AC10, D-070 | P1 | all | PARTIAL | AUTO-SRV assets-create AC10 (geofenced user, no districts loaded: 503; others save); location-card message not run |
| TC-466 | US-050 AC4, D-070 | P1 | data_entry | PASS | AUTO-SRV imports-access (other Data Entry 403, Viewer 403, owner and admin 200, unknown id 404); MX imports-job 403 Viewer |
| TC-467 | NFR-007, D-070 | P1 | data_entry | PASS | AUTO-SRV permissions.test (no Origin 403; foreign Origin 403 before authentication; GET not checked); MX foreign Origin POST 403 for every role. Missing-header behaviour recorded: 403 (Q-069) |
| TC-468 | US-012, D-070 | P1 | data_entry | PASS | AUTO-SRV assets-create AC1-AC3 (photos in the same request, bad image refuses the whole request); assets-edit AC6; RT photo routes 404 |
| TC-469 | Q-057, D-070 | P2 | operator | PASS | AUTO-SRV config.test (production defaults; limits from the environment); auth.test limits from configuration |
| TC-470 | Q-057, D-070 | P1 | operator, admin | PASS | AUTO-SRV reset-guard.test (refused without NODE_ENV=test and for other databases); RT no reset route over HTTP (404) |

## 9. Retest 2026-12-13 (TASK-019)

Scope: DEF-001 and DEF-002 (three to five runs each), TC-185 against D-088, the six P1 cases that were NOT RUN (TC-134, TC-187, TC-190, TC-359, TC-428, TC-447), the P1 cases that were PARTIAL on the boundary layers (TC-185, TC-203), the regression `npm test` and smoke_012 and smoke_014a, and removal of the test data. Servers: API on port 3100 and web on 5173, started and stopped by QA (PIDs recorded in HO-017 Retest section). No app code edited, nothing committed.

### 9.1 Result by item

| Item | Runs | Result |
|---|---|---|
| DEF-002 boundary switches | probe_network_17.py x5; retest_17.py TC-203 | **CLOSED**: switch enabled after load 5 of 5; with the BO host blocked and a switch turned on, the switch stays enabled and the notice shows 5 of 5 |
| DEF-001 basemap console error | smoke_010.py x3; smoke_012.py x3 (one stopped by a file-write error) and x1 more | **REOPENED**: smoke_012 clean in 3 runs with 0 console errors; smoke_010 fails "no console errors on any page" in 3 of 3 runs with an uncaught page error on /map (see defect-log, Retest 2026-12-13) |
| TC-185 (D-088) | retest_17.py | **PASS**: 0 BO-host requests with all switches off; a switch-on requests the BO host (TC-203) |
| TC-134, TC-187, TC-190 | retest_17.py | **PASS** (evidence: `TC-134-ar-360-nearby.png`, `TC-187-en-1366-popup.png`, `TC-190-en-1366-literal-popup.png`) |
| TC-428 | retest_17.py | **PARTIAL**: no request on choosing Dark (request events, no HAR); the asset_history row count not read |
| TC-447 | retest_17.py | **PARTIAL**: fields change to each tapped point; recentring and metres not measured |
| TC-359 | not run | **NOT RUN**: needs the window 21:00 to 24:00 UTC; the run was at about 13:20 UTC |
| TC-203 | retest_17.py and probe x5 | **PASS** (TC text updated for D-088: the switch stays enabled) |
| TC-445 (P2) | probe x5 | **PARTIAL** (switches enabled; the legend check not run) |
| `npm test` (app/) | once, after the test database reset | 15 + 534 + 392 passed, 0 failed |
| smoke_012 | 4 runs | Runs 1, 2 and 4: 142, 142 and 141 passed, 0 failed, 0 console errors. Run 3 stopped by a file-write error in the harness (no result) |
| smoke_014a | once | 105 passed, 0 failed, 0 console errors |

### 9.2 Totals after the retest

| Priority | TCs | PASS | PARTIAL | FAIL | BLOCKED | NOT RUN |
|---|---:|---:|---:|---:|---:|---:|
| P1 | 278 | 220 | 48 | 0 | 9 | 1 |
| P2 | 177 | 43 | 51 | 0 | 5 | 78 |
| P3 | 15 | 3 | 4 | 0 | 1 | 7 |
| **All** | 470 | 266 | 103 | 0 | 15 | 86 |

Check: 266 + 103 + 0 + 15 + 86 = 470.

Changes against section 1.1: TC-185 PARTIAL to PASS; TC-134, TC-187, TC-190 NOT RUN to PASS; TC-428 and TC-447 NOT RUN to PARTIAL. TC-359 stays NOT RUN with a reason. The P1 gate (section 1.3) lists the remaining 1 NOT RUN, 48 PARTIAL and 9 BLOCKED with their reasons.

### 9.3 Regression and cleanup

- `npm test` in `app/` after `npm run db:reset:test` (geoassets_test only, applied 001 and 002): shared 15 of 15, server 534 of 534, web 392 of 392 passed (`evidence/p05/logs/npm-test-retest.log`).
- smoke_014a: run once: 105 passed, 0 failed, 0 console errors (`evidence/p05/logs/smoke_014a_retest.log`).
- Test data: 23 SMK-012 assets created by this session's smoke_012 runs were soft-deleted through the API; QA18 assets from retest_17.py were soft-deleted by the script; a search after the runs found no asset created since 13:20 UTC. SMK-010 and SMK11 users and categories made by earlier smoke runs stay, as in section 5.

### 9.4 Observations for the Lead

- Uncaught page error on /map after the theme and language switches (DEF-001 retest): candidate for a new defect DEF-004 if the Lead decides to split it.
- The retest scripts had three faults (login helper, cleanup parameter and locator). They were fixed in `tools/qa/` only, not in app code. `probe_network_17.py` scenario B expected a disabled switch (before D-088); it now turns a switch on and expects the notice.
- TC-359 needs one run in 21:00 to 24:00 UTC (00:00 to 03:00 Riyadh).

### Lead follow-up (2026-12-13)
DEF-001 closed; the page error split to DEF-004, fixed in `AssetMap.tsx` and verified: `diag_pageerror_010.py` 3 runs 136/136 with 0 page errors, `smoke_012.py` 142/142 with 0 console errors. No test-case status changes. Open defects: DEF-003 (BO map-service data) only.

## 10. Release 1.1.0 run (TASK-027)

Scope: CR-01…CR-06 and DEF-005 (decisions D-091 to D-094; TASK-022 brief), cases TC-471…TC-518 in `test-cases.md` (section "Release 1.1.0"). Run by `tools/qa/release_110.py` (log and JSON in `evidence/p05/release-110/`) on the dev build (web 5173, API 3100). The build changed while the first runs were going (hot reload, and the API restart by the Lead): runs 1 to 3 were discarded (harness faults and the restart are named in 10.3); the figures below are from run 4, on the build as it stood after the Lead's TB-049 fixes and CR-07 restart. Nothing committed; QA110 data only; passwords not printed; `evidence/p04` restored (no changes).

### 10.1 Result by case

| TC | Pri | Status | Checks | Case | Reason (PARTIAL / NOT RUN) |
|---|---|---|---|---|---|
| TC-471 | P1 | PASS | 7/7 | Filter button opens a filter panel on the map (no navigation to the list) |  |
| TC-472 | P1 | PASS | 11/11 | Second press, Esc and the close button close the panel; focus returns to the button |  |
| TC-473 | P1 | PASS | 7/7 | Filter button shows the number of active filter groups |  |
| TC-474 | P1 | PASS | 5/5 | Live count in the filter panel equals the number of assets the filters select |  |
| TC-475 | P1 | PASS | 5/5 | Status chips are only inside the filter panel |  |
| TC-476 | P1 | PASS | 4/4 | Status is a multi-select; All clears the selection |  |
| TC-477 | P1 | PASS | 3/3 | Filters are shared between the map and the asset list |  |
| TC-478 | P1 | PASS | 4/4 | Phone: the filter panel opens as a section above the bottom sheet |  |
| TC-479 | P1 | PASS | 11/11 | Selecting an asset opens the popup with photo, number, name, status, category, district, municipality, registration date, coordinates, last edit and actions |  |
| TC-480 | P1 | PASS | 12/12 | Phone: the bottom sheet shows the same fields as the popup |  |
| TC-481 | P1 | PASS | 11/11 | Popup fields in Arabic dark theme: Hijri and Gregorian dates, Arabic digits |  |
| TC-482 | P2 | PASS | 5/5 | Popup actions: View details opens the asset, Zoom to asset works, close button and Esc close the popup |  |
| TC-483 | P1 | PASS | 3/3 | Edit in the popup is shown to the administrator and opens the edit form |  |
| TC-484 | P1 | PASS | 5/5 | Edit in the popup for a Data Entry user: shown inside the district, hidden outside it; geofence off shows it everywhere; API blocks the outside edit |  |
| TC-485 | P1 | PASS | 5/5 | Viewer: no Edit in the popup, no add-asset route, API writes return 403 |  |
| TC-486 | P1 | PASS | 3/3 | Asset name in the popup is shown as text, never as HTML |  |
| TC-487 | P2 | PARTIAL | 2/2 | Popup follows the asset when the map is panned or zoomed | Pan follow not measured by script; zoom screenshot kept for the visual check. |
| TC-488 | P1 | PASS | 5/5 | DEF-005: a click on a single asset's marker opens its popup (not the list) at 1:50,000 or closer |  |
| TC-489 | P1 | PASS | 6/6 | Click on a cluster at about 1:150,000 lists its assets; a row opens the card; Back to the list; Esc closes |  |
| TC-490 | P1 | PASS | 5/5 | Markers drawn on top of each other (1:50,000 or closer) are listed; each row opens its card |  |
| TC-491 | P1 | PASS | 5/5 | Phone: the stacked-asset list and its card are shown in the bottom sheet |  |
| TC-492 | P1 | PARTIAL | 2/2 | No clustering at 1:50,000 or closer: each asset is its own marker | Cluster rings are on a canvas: checked by eye on the screenshots only. |
| TC-493 | P1 | PASS | 7/7 | Login at 1024 px and wider: split screen with the form on the start side and the image on the end side |  |
| TC-494 | P2 | PASS | 3/3 | Login at 768 to 1023 px: image fills the page, card centred over it |  |
| TC-495 | P1 | PASS | 4/4 | Login on a phone: form only, with a short image band at the top; no horizontal scroll |  |
| TC-496 | P1 | PASS | 3/3 | Login page shows no asset data and makes no asset requests |  |
| TC-497 | P1 | PASS | 3/3 | Login still works on the new layout: wrong password message, then a correct login |  |
| TC-498 | P2 | PASS | 3/3 | Imagery credit on the login image |  |
| TC-499 | P1 | PASS | 6/6 | Dashboard KPI tiles show the totals from the API |  |
| TC-500 | P1 | PASS | 3/3 | Status donut: three slices, centre total, legend counts add up to the total |  |
| TC-501 | P1 | PASS | 5/5 | Every dashboard figure opens the filtered asset list |  |
| TC-502 | P2 | PASS | 3/3 | Dashboard map panel shows the assets and links to the map |  |
| TC-503 | P2 | PASS | 3/3 | Registrations per month: 12 columns, zero-filled, month names in the chosen language |  |
| TC-504 | P2 | PASS | 3/3 | Recent assets: up to five, newest first; a row opens the asset |  |
| TC-505 | P1 | PASS | 5/5 | Dashboard is for the System Administrator only (API and screen) |  |
| TC-506 | P1 | PASS | 3/3 | Dashboard on a phone: one column of panels, no horizontal scroll |  |
| TC-507 | P1 | PASS | 8/8 | Dashboard API: by_municipality top 10, monthly zero-filled, added_30d, recent 5, deleted assets not counted |  |
| TC-508 | P2 | NOT RUN | 1/1 | Dashboard empty state (zero assets): every number 0, no broken chart | Needs zero live assets; the shared dev database holds 144. Run on a fresh database at sign-off. |
| TC-509 | P1 | PASS | 4/4 | Filter panel mirrored in Arabic: panel and close button on the correct side |  |
| TC-510 | P1 | PASS | 8/8 | Popup mirrored in Arabic; coordinates stay LTR; digits follow the interface language |  |
| TC-511 | P2 | PASS | 3/3 | Viewer can use the map filters and read the popup, but has no Edit |  |
| TC-512 | P2 | PASS | 3/3 | Phone: the filter badge counts active groups, not each chip |  |
| TC-513 | P2 | PARTIAL | 3/3 | Filters that match no asset show 0 and do not break the panel | Count 0 checked; the empty-state text is not a required element. |
| TC-514 | P1 | PASS | 3/3 | Q-074: phone More list has Import, Categories, Dashboard, Users, Deleted assets; tab bar has Map and Assets |  |
| TC-515 | P1 | PASS | 4/4 | Q-074: desktop links: Assets, Categories, Dashboard, Users, Deleted assets and Import are reachable |  |
| TC-516 | P1 | PASS | 5/5 | Q-074: map control names Zoom in, Zoom out, My location, placed on the start side |  |
| TC-517 | P1 | NOT RUN | 1/1 | Performance with 10,000 assets on the map (new clustering, cluster list) | 10,000-asset seed outside the QA110 scope of this task. Run `smoke_012.py --perf` with the seed before sign-off. |
| TC-518 | P2 | PASS | 5/5 | Each monthly column opens the asset list filtered to that month; on a phone every third month name is shown, the newest always |  |

### 10.2 Totals

| Run 4 (this section) | TCs | PASS | PARTIAL | FAIL | BLOCKED | NOT RUN |
|---|---:|---:|---:|---:|---:|---:|
| Release 1.1.0 cases | 48 | 43 | 3 | 0 | 0 | 2 |

Overall after this run (470 cases in sections 1 to 9, plus 48): **518 cases · PASS 309 · PARTIAL 106 · FAIL 0 · BLOCKED 15 · NOT RUN 88** (check: 309 + 106 + 0 + 15 + 88 = 518). Previous overall: PASS 266, PARTIAL 103, FAIL 0, BLOCKED 15, NOT RUN 86 (470).

### 10.3 Runs, faults in the harness and what changed

- Runs 1 to 3 are not counted. Run 1 died at TC-515 with a driver error; run 2 showed 12 FAIL, most caused by the harness (phone result rows inside the collapsed bottom sheet, a wrong expectation on the hero image side, the legend's first number being the percentage, the popup name being a `<b>` element, the 401 of a wrong password, the list page's chips being `data-test=chips` buttons that replace the status) and one by a hot-reload break (`MapFilters` export error during the Lead's edit). The corrected script (run 4) re-checks each of these against the rules, not against the old output.
- The Lead restarted the API for CR-07 (message during the session); run 4 started after it and no connection errors appeared. The restart is not a defect.
- The Lead's TB-049 changes are covered: zoom-to label (TC-482), Status legend and `chips` (TC-475, TC-476), `aria-haspopup` removed (no case depends on it), monthly links (TC-518, TC-503 with `month-col`).
- The phone view centre is the map's geometric centre (measured); the phone bottom sheet does not shift it.

### 10.4 Observations for the Lead (not counted as defects)

1. **Status choice differs between map and list.** The map panel is multi-select (CR-02). The list's status chips replace the choice (one status at a time, existing 1.0.0 behaviour). The filter store is shared, so the same choice shows on both, but a chip on the list drops the other statuses chosen on the map. Lead to decide whether the list should become multi-select as well (TC-477 checks the behaviour as built).
2. **Arabic coordinates.** TC-510 shows Arabic-Indic digits in Arabic and an LTR isolate, as the Lead ruled on TB-049 item 3. Western digits would only be a NOTE; the build uses Arabic-Indic digits.
3. **Chevrons and popup flip (TB-049 items 6 and 8).** The popup side flip and mirrored chevrons were not checked by a dedicated case: TC-510 checks the popup direction and the LTR coordinates only. Evidence screenshots exist for the Lead's visual check; this is a gap, not a pass.
4. **Desktop filter panel covers the result list** while it is open (overlay). A user closes the panel first (TC-511 does so). Not a defect: the panel is a modal-like overlay by design (CR-01).
5. **Phone results** are inside the collapsed bottom sheet, so a search needs the sheet expanded to see a row (TC-480, TC-491). Expected with the phone design; noted for the user guide.
6. **Data:** the dev database held 144 live assets at the first probe and 151 at run 4; QA did not create the difference (the QA110 set is 8 assets: 7 live, 1 soft-deleted). The cause was not checked. TC-508 needs a fresh database.
7. **DEF-003** (Eastren Province, Damam / KhobarMunicipality names) is visible in the dashboard data: not retested here, unchanged.

### 10.5 Defects

No new defect was found in this run. `defect-log.md` is unchanged (DEF-003 is the Lead's edit and was not touched by QA). Open defects: DEF-003 (data, BO map service) only.

### 10.6 Release recommendation (QA)

For release 1.1.0 QA finds no failing case in CR-01…CR-06 and DEF-005 on the dev build: 43 PASS, 3 PARTIAL (pan follow, cluster rings by eye, popup chevrons not covered by a case), 2 NOT RUN (TC-508 empty state, TC-517 10,000-asset performance). Recommend the Lead accepts the release with the two NOT RUN items recorded as known gaps and the 10,000-asset performance re-run before the reference PC sign-off (Q-058). The Lead decides.


## 11. Blocked cases and US-041 run (TASK-029, release 1.2.0)

Run by the Lead on 2026-12-15 on the dev build (`http://localhost:5173`) and on the Docker stack (`https://localhost`, project `geoassets-stack`). Machine: Windows 11, Edge 158.0.4370.61, Excel 2016 (16.0.4927), Playwright Chromium. Evidence: `evidence/p05/blocked/` (logs, JSON, screenshots, Excel files) and `evidence/p05/release-120/`.

### 11.1 Result by case

| TC | Before | Now | How | Evidence |
|---|---|---|---|---|
| TC-362 | BLOCKED | PASS | Backup container on the stack, scheduled 3 min ahead (Riyadh time): the backup ran on time with `db.dump` and 3 photos in the archive | `backup-check.log` (`tools/qa/backup_check.ps1`) |
| TC-363 | BLOCKED | PASS | 9 backups: 7 kept, the oldest removed | `backup-check.log` |
| TC-364 | BLOCKED | PASS | `drop.ps1 -Force`, clean `start.ps1` (0 assets), `restore.sh` of the newest backup: 3 assets, 3 photo records and files, categories, users and 4 history rows equal before and after | `backup-check.log` |
| TC-365 | BLOCKED | PASS | Backup folder mounted read-only: the log shows the time and the reason, and the next run is scheduled | `backup-check.log` |
| TC-239 | BLOCKED | PASS | Excel 2016: template opens with no repair, category and status are drop-down lists, saved as "CSV (Comma delimited)", the CSV imports 3 of 3 rows with the named photo | `excel-check.log`, `excel/` (`tools/qa/excel_check.ps1`) |
| TC-283 | BLOCKED | PASS | The Arabic import report opened in Excel 2016 shows Arabic reasons, no garbled characters | `excel-check.log` |
| TC-425 | BLOCKED | PASS | Q-061 settled (D-085): المظهر / تلقائي / فاتح / داكن and Theme / System / Light / Dark | `blocked-browsers.json` |
| TC-408 | BLOCKED | PARTIAL | Edge 158: log in, add with a photo, map, search, language switch in EN and AR, no errors. Chrome is not installed: that half is open | `TC-408-edge-*.png` |
| TC-410 | BLOCKED | PARTIAL | Pixel 7 emulation (Chromium, AR and EN): same smoke and landscape pass. Not a real Android phone | `TC-410-pixel7-*.png` |
| TC-414 | BLOCKED | PARTIAL | Pixel 7 emulation, CPU 4x slower: clusters drawn in 4.9 s (167 assets on the dev data); measured only, no target (NM-04) | `blocked-browsers.json` |
| TC-089 | BLOCKED | PARTIAL | The photo input takes `image/jpeg,image/png` with no `capture`, so a phone offers camera or gallery; the phone's own chooser was not seen | `blocked-browsers.json` |
| TC-133 | BLOCKED | PARTIAL | Pixel 7 emulation over HTTPS on the stack: add with a photo and GPS, map, search, no horizontal scroll. Not a real phone or camera | `blocked-browsers-https.json`, `TC-133-*.png` |
| TC-136 | BLOCKED | PARTIAL | HTTPS, emulated location allowed: coordinates filled; refused: "Location access is off. Set the location on the map." The real browser prompt and camera were not seen | `TC-136-*.png` |
| TC-409 | BLOCKED | BLOCKED | iPhone Safari: no iPhone and no WebKit on this machine (downloading WebKit needs BO approval) | — |
| TC-200 | BLOCKED | BLOCKED | The BO map service has 12 provinces (layer 14); Al-Baha needs a second data source (D-087) | — |
| TC-320 | NOT RUN | PASS | US-041 restored (D-098): a geofenced user (qa110_us041, 2 Dammam districts) sees both districts outlined and named on the add map, AR 375 and EN 1366, 0 console errors | `release-120/TC-320-*.png` (`tools/qa/us041_check.py`) |
| TC-321 | NOT RUN | PASS | The admin sees no district outline | `us041_check.py` output |
| TC-322 | NOT RUN | PASS | Phone 375: white outline and labels with a halo, readable over the base map | `release-120/TC-320-us041-ar-375.png` |

Also checked (no case of its own): list status chips take two statuses together (AR 375, EN 1366); recent assets show the Hijri line (`release-120/`).

### 11.2 Totals

Overall after this run: **518 cases · PASS 319 · PARTIAL 112 · FAIL 0 · BLOCKED 2 · NOT RUN 85** (check: 319 + 112 + 0 + 2 + 85 = 518). Previous overall (§10.2): PASS 309, PARTIAL 106, FAIL 0, BLOCKED 15, NOT RUN 88.

### 11.3 Harness notes

- Excel needs the account language set to Arabic for the Arabic template and report; `excel_http.py` sets it for the run and puts it back.
- `start.ps1` and `drop.ps1` stopped when their output was redirected (Windows PowerShell 5.1 turns Docker's stderr into errors); fixed in TASK-029. The first two backup runs are not counted.
- No defect found. Test data: assets named QA110 … and QA-BK … (the latter only on the stack); user qa110_us041 is deactivated.
