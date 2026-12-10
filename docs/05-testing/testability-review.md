# GeoAssets — Testability review of the Phase 01 requirements

| Field | Value |
|---|---|
| Phase | 01 Business Analysis (QA testability review) |
| Task | TASK-003 |
| Author | QA Engineer |
| Status | SUBMITTED for Lead review |
| Date | 2026-12-10 |
| Inputs reviewed | `docs/01-business-analysis/requirements-spec.md`, `user-stories.md`, `glossary.md`, `traceability.md` (TASK-001 draft, SUBMITTED); `docs/handoffs/HO-001-ba-to-lead.md`; `docs/decisions/decision-log.md` D-001…D-031; `docs/questions/open-questions.md` Q-024…Q-045; skills `user-stories-ac`, `role-permissions`, `geo-postgis`, `bilingual-rtl` |
| Also read for consistency only | `docs/02-product-design/personas-and-flows.md` (DRAFT, TASK-002), Flow 1 |

## 1. Scope and method

| Item | Checked |
|---|---|
| User stories | **48 of 48** (US-001 … US-048), all 10 epics |
| Acceptance criteria | **282** (every `AC` line in `user-stories.md`) |
| Requirements | 54 FR, 15 NFR, 25 BR |
| Skill test tables used as minimum coverage | `role-permissions` QA checklist (8 items), `geo-postgis` "Tests that must exist" (15 rows), `bilingual-rtl` RTL checklist (13 items) + Search and Numbers/Dates rules, `user-stories-ac` quality gate (7 checks) |

For every AC I asked: can QA write a TC from it with fixed inputs and one observable expected result, without asking anyone? Where an AC depends on an open question (Q-024…Q-045), I reviewed it against the question's **suggested default** and noted the dependency; it is not counted as untestable for that reason alone.

One claim was checked in a browser: the literal date strings in US-048 AC1 against `Intl` in headless Chromium 159 (script `tools/qa/intl_date_check.py`, output `docs/05-testing/evidence/TASK-003-intl-date-check.json`). See TR-06 and TR-07.

Severity: **High** = a Must AC or a mandatory coverage item (QA brief, skill test tables) can't be executed or judged as written, or a security or data-integrity case has no AC at all. **Med** = testable only after a clarification or an environment that isn't planned yet. **Low** = wording, consistency or a minor edge case.

**Overall:** the draft is strong. Concrete values are used almost everywhere, boundaries are on both sides, every data-changing story has a permission AC, and AC-API/AC-UI shorthands make the permission and RTL coverage systematic. The findings below are mostly **additions**. Nothing needs a rewrite of the document.

---

## 2. ACs and requirements that can't be tested as written

| ID | Where | Problem | Suggested rewrite | Sev. | Depends on |
|---|---|---|---|---|---|
| TR-01 | US-013 AC1–AC3, AC9; shared test data "X m from P"; BR-005 | **The "exactly 10.0 m" case can't be reproduced.** Coordinates are stored with 6 decimals (BR-021). At P's latitude, one step of the 6th decimal is about 0.111 m north–south and 0.101 m east–west, so rounding moves a test point by up to about 0.075 m. A point "exactly 10.0 m" from P doesn't survive storage. The distance method is not defined either: "geodesic, computed by QA" may not match PostGIS `geography` (spheroid by default). The tested distance would depend on the tool QA happens to use. The dialog's "whole metres" rounding rule is not stated (9.5 m → 9 or 10?). | Add to the shared test data: "Distance = PostGIS `ST_Distance(a::geography, b::geography)` (WGS84 spheroid) between the **stored** 6-decimal coordinates." Add a **Nearby test points** table with fixed coordinates for 1, 5, 9.9, 10.0, 10.1, 12, 20, 25.0 and 25.1 m from P, each with its computed stored distance (QA can supply it). Define "exactly at the distance" as a stored point at a computed distance in [9.995, 10.000] m, and add a database-level test where the radius equals the computed distance of a stored point. Dialog: "distance rounded half up to whole metres". | **High** | Q-044 (inclusive), default used |
| TR-02 | US-011 AC4; US-021 AC2; US-038 AC2, AC5; US-040 AC1; FR-014; FR-023; FR-044 | **Border and boundary points have no coordinates.** "100 m inside/outside the KSA polygon", "exactly on a vertex", "exactly on the Al Olaya border" and "10 m outside the Al Olaya border" all depend on polygons that don't exist yet: the sample district file isn't written, and the Natural Earth scale isn't chosen. A point on an edge that isn't a vertex can almost never be stored exactly at 6 decimals, so "on the border" may fail at random. The shared test data names Al Olaya and Al Malaz but gives no points in them. It also doesn't say whether P is inside Al Olaya, and P is used in many tests (it is close to the Olaya area). | Add a **Boundary test points** table to the shared test data, filled from the named data files (file name and version) once loaded in Phase 04: interior point of Al Olaya, interior point of Al Malaz, an Al Olaya vertex **whose coordinates have ≤ 6 decimals** (the sample district file is authored with 6-decimal vertices), a point 10 m outside Al Olaya, a KSA vertex re-checked with `ST_Covers` after rounding, and points 100 m inside and outside the KSA polygon. State whether P is inside any sample district. Add: "a point on a border shared by two districts belongs to both". | **High** | Q-016, Q-026 (sample data) |
| TR-03 | US-001 AC6; US-008 AC2–AC3; FR-003; FR-010 | **Time-based ACs need an 8-hour or 15-minute wait, and the session type is undefined.** "Logged in 8 hours ago" doesn't say whether this is an absolute timeout or an idle timeout. Neither AC gives the just-before case. | US-001 AC6: "Session ends **8 h after login, regardless of activity** (or: after 8 h idle, per Q-038). At 7 h 59 min a request succeeds; at 8 h 01 min it returns `401` and the UI shows login." Add to FR-003/FR-010: "Session length and lock time are server settings, so the test environment can shorten them (e.g. 2 min / 1 min)." US-008: add "at 14 min the account is still locked". | Med | Q-038 |
| TR-04 | US-011 AC5; US-012 AC3; US-013 AC10; US-037 AC4; US-042 AC8 | **The API outcome is not observable as written.** "A validation error", "returns the nearby list", "is refused" and "there is no API to edit history" give no status code or body. A test can't tell "refused" from "silently ignored", and proving "no API" means proving something doesn't exist. | Either fix the codes now (suggest `422` validation with field errors, `409` "nearby confirmation required" with `[asset_no, name, distance_m]` in the body, `403` forbidden), or add to every such AC: "response is not 2xx, the asset count is unchanged and no history entry is written; the code is fixed in the Phase 03 API spec". US-042 AC8: "`PUT`, `PATCH` and `DELETE` on every history route return `404`/`405` for every role, and the number of history rows is unchanged." | Med | Phase 03 API spec |
| TR-05 | NFR-006; US-017 AC4; US-018 AC1; US-024 AC1; US-032 AC3 | **Performance targets have numbers but no test conditions.** (a) "The BO's machine" has no specification, and QA won't test on it before release. (b) Start and stop points are missing ("map shows all markers in ≤ 3 s": from what to what?). (c) "Local network" is undefined. Three 10 MB photos are about 31.5 MB, which needs at least 25 Mbps of sustained upload from the phone just to transfer in 10 s, before the server's compression time. On typical office Wi-Fi that is borderline, so US-017 AC4 may fail for reasons outside the app. (d) The list page size isn't defined, and it drives the 2 s. | Add to NFR-006: reference machine (CPU, RAM, disk, OS), either the BO's machine or a named QA machine with the same specification; timer from navigation (or tap on Save) to a defined ready state (e.g. first table row rendered; the cluster layer drawn with total = 10,000; the details screen visible); network: phone on Wi-Fi with a measured upload of ≥ 50 Mbps, or relax the target to "≤ 10 s plus transfer time". FR-020: page size (e.g. 50 rows). | Med | Q-042 |
| TR-06 | US-009 AC1; US-022 AC1; US-034 AC1; US-048 AC1; FR-024; BR-019 | **No time zone is defined for dates.** Verified in Chromium: the instant `2026-12-09T22:30Z` displays as **9 December 2026** in UTC and as **10 December 2026** in Asia/Riyadh. "Registered today", the date filter's inclusive ends and the Hijri date can all be off by one day, depending on the server's and browser's time zone. US-022 AC1 also needs assets registered on past dates, but the registration date can't be edited (BR-020). | Add to BR-019: "Dates are displayed, filtered and compared in **Asia/Riyadh (UTC+3)**, whatever the server or browser time zone." Add AC to US-022: "Given an asset created at 2026-12-10 00:30 Riyadh time (2026-12-09 21:30 UTC), Then it shows as 10 December 2026 and is included by the filter from 2026-12-10 to 2026-12-10." The test plan will seed past registration dates directly in the database. | Med | Q-035 |
| TR-07 | US-048 AC1; FR-054 | **The English date string doesn't match the default `Intl` English locale.** Chromium output: `en-US` gives `Rajab 1, 1448 AH` and `December 10, 2026`; only `en-GB` gives the AC's `1 Rajab 1448 AH` and `10 December 2026`. The `bilingual-rtl` skill says "format with `Intl` only" and uses `en-US` for numbers. The Arabic strings match exactly (`١ رجب ١٤٤٨ هـ`, `١٠ ديسمبر ٢٠٢٦`), which confirms D-026. | US-048 AC1: name the English date locale ("English dates use `en-GB` day-month-year order") or accept the `en-US` order. The Lead may want to align the skill. | Low | — |
| TR-08 | US-033 AC1, AC2, AC5; US-036 AC1; NFR-010 | **These ACs need a real Excel 2016, which is not in the QA environment.** "Opens without warnings", the drop-downs and the double-click behaviour can only be judged in Excel 2016 itself. The Excel 2016 build matters: builds without updates have no "CSV UTF-8" save option (Q-039). US-033 AC4 tells users to choose that option. | Name the Excel 2016 build (the BO's machine). The Lead arranges a session on it, or a VM with that build, in Phase 05. The structure (`.xlsx`, validation lists, no XLOOKUP or dynamic arrays) is checked automatically with `openpyxl`; only the "opens in Excel 2016" step is manual. US-033 AC4: the instructions cover both save paths, per the Q-039 answer. | Med | Q-039, D-018 |
| TR-09 | US-012 AC7; US-016 AC1–AC3; US-017 AC1, AC2, AC5; NFR-004 | **These ACs need real phones.** Headless Playwright can emulate the viewport, touch and geolocation (so US-016 can be automated), but not the camera, the iOS on-screen keyboard or real Safari on iOS. US-017 AC5 describes a mechanism ("camera prompts work over HTTPS"). A file input with `capture` opens the camera without HTTPS; geolocation needs HTTPS. | Test plan: these ACs are **manual** on at least one iPhone (current iOS Safari) and one Android phone (current Chrome), reaching the app over the HTTPS set-up chosen in Q-030; the Lead or BO provides the devices. US-017 AC5 rewrite: "Given the phone opens the app at its HTTPS address, When I tap Add photo, Then the camera opens; When I tap Use my current location, Then the browser asks for location permission." US-017 AC2: "the coordinate fields have `inputmode="decimal"`" (automatable). | Med | Q-030 |
| TR-10 | US-010 AC1–AC2; FR-012; NFR-015 | **The ACs describe an interaction that the Phase 02 draft doesn't use, and NFR-015 conflicts with it.** The ACs say "tap the map, a marker appears, drag it". The Designer's phone Flow 1 uses a full-screen map with a **fixed centre pin** (Step 1), then a form (Step 2), which is **two steps**. NFR-015 says "adding an asset is done on **one** screen". One of them will fail as written. | Write the ACs as outcomes: "When I set the location to P on the map, Then the coordinate fields show 24.713600 / 46.675300". Align NFR-015 with the approved Phase 02 flow (e.g. "one task, at most 2 steps, plus the nearby dialog"). | Med | TASK-002 approval |
| TR-11 | US-001 AC1 | "Sees the menu items of the Data Entry role only (section 3)". Section 3 lists **actions**, not menu items, so QA would have to guess which entries are expected. | List the expected menu per role, from the sitemap: e.g. `de1`: Assets, Map, Add asset, Import, Categories; not Dashboard, Users, Deleted assets. | Low | TASK-002 sitemap |
| TR-12 | US-020 AC1–AC5; US-021 AC1; US-026 AC1; US-032 AC1; US-034 AC3 | The count-based ACs ("exactly 2 show", "total 10") assume an otherwise empty database, which isn't stated. US-034 AC3 doesn't give the whole file ("every other valid row"), so the expected counts are unknown. | Add "Given **only** these assets exist". US-034 AC3: give the whole file, e.g. "8 data rows (rows 2–9); rows 2, 8, 9 valid → report Saved 3, Rejected 5". | Low | — |
| TR-13 | US-001 AC2; US-005 AC3; US-007 AC4; US-008 AC2; US-021 AC6; US-037 AC8; US-038 AC9 vs `glossary.md` §8 | **Expected message texts differ between the ACs and the glossary.** `msg.last_admin`: "…can't change role or be deactivated" vs "…can't change role" (US-005) and "…can't be deactivated" (US-007). `msg.account_locked`: different wording in US-008. `msg.boundaries_unavailable`: three versions ("Boundaries are not available", "District boundaries are not available", plus a longer sentence in US-038 AC9). | ACs cite the glossary **key** (e.g. `msg.last_admin`), and the glossary text is the expected result. Add any new key, such as the US-038 AC9 sentence, to the glossary. | Low | — |
| TR-14 | US-018 AC6 ("may become cards"); US-030 AC3 ("every screen"); US-047 AC2 ("any numeric or search input"); US-037 AC3 ("anywhere in KSA"); US-048 AC3 ("a cell chosen by the Designer") | These phrases are open-ended, so the expected result is a judgement call. | US-018 AC6: "per the approved Phase 02 design". US-030 AC3: list the places (category list, asset form drop-down, filter, details, map popup, dashboard, Excel template drop-down). US-047 AC2: list the inputs (coordinates, nearby distance, search, date filter). US-037 AC3: "…can save at Jeddah". US-048 AC3: testable once Phase 02 names the cells. | Low | Phase 02 |
| TR-15 | US-035 AC4; BR-013; BR-021 | The rounding mode is not defined. For example, `24.7136005` could round to 24.713600 or 24.713601, depending on half-even vs half-up rounding or float parsing. | BR-021: "round half away from zero on the decimal value (no binary float)". Add US-035 case: latitude `24.7136005` → 24.713601. | Low | — |

---

## 3. Coverage gaps: cases from the skills and the QA brief with no AC yet

### 3.1 Permissions (UI and direct API, all 3 roles)

| ID | Gap | Suggested AC | Sev. |
|---|---|---|---|
| CG-01 | **"Save anyway" must not bypass a block.** The `confirm_nearby` flag (geo-postgis) is sent by the client. No AC says that a request with `confirm_nearby=true` is still checked for KSA and geofence. The order of checks isn't stated either. If the nearby dialog appears first, a user can be offered "Save anyway" and then be blocked. | Add to US-013 and US-038: "Given `de2` (geofenced to Al Olaya) sends `POST /api/assets` at Jeddah with the nearby confirmation set, Then `403` `msg.geofence_blocked`, nothing saved, no history." "Given `admin1` sends the Manama point with the confirmation set, Then rejected `msg.outside_ksa`." Add to BR-005: "Checks run in this order: validation → inside KSA → geofence → nearby. The nearby dialog only appears for a location that would otherwise save." | **High** |
| CG-02 | **Photo endpoints and photo files have no permission AC.** ST-030 adds a photo upload API, and photos are served as files. Not covered: Viewer `POST`/`DELETE` on photos; logged-out `GET` of a photo URL; any non-admin `GET` of a photo of a soft-deleted asset (BR-007 hides deleted assets everywhere). | US-012: "AC-API for the photo upload and photo remove endpoints (`viewer1`)"; "logged out, `GET` of a photo URL → `401`"; US-015: "after delete, `viewer1` and `de1` get `404` for its photo URLs". | Med |
| CG-03 | **Import report download (US-036) has no permission AC, and report ownership is undefined.** Can `de1` download `admin1`'s report by changing the ID? Can `viewer1`? | US-036 AC3: "AC-API for the report download (`viewer1`)"; "`de1` can download only their own reports; `admin1` any" (or the BO decides; suggested default: own only, admin all). | Med |
| CG-04 | **Hidden-field and deleted-asset bypass on edit.** US-009 AC3 covers `asset_no`/`registered_at` on create only. Not covered: `de1` sending `PUT /api/assets/{id}` with `deleted_at`, `deleted=true`, `asset_no`, `registered_at` or `created_by` (a non-admin soft delete through edit); `PUT` on a soft-deleted asset; `PATCH` as well as `PUT`. | US-014: "Given `de1` sends `PUT` with `deleted_at`, `asset_no`, `registered_at` or `created_by`, Then those values are ignored and the asset is still listed"; "`PUT` on a soft-deleted asset → `404`"; AC-API applies to `PUT` and `PATCH`. | Med |
| CG-05 | **Geofence edge cases.** (a) FR-045 (edit) doesn't say what happens when boundaries are unavailable; FR-044 covers add only. (b) The admin changes `de2`'s districts or turns geofencing on while `de2` has the form open (Designer Flow 1, 6b). (c) When a change takes effect. | US-039: "Given no boundaries are loaded, When `de2` edits any asset, Then blocked `msg.boundaries_unavailable`" (Q-026 default). US-037: "Given `de2` has the Add form open, When `admin1` removes Al Olaya from `de2`, Then `de2`'s next save in Al Olaya is blocked." | Med |
| CG-06 | **Missing URL guards.** US-003 AC4 lists write screens for `viewer1` only. Not covered: `de1` typing the Users or History screen URL; `viewer1` typing the History URL. | Extend US-003 AC4: "`de1` types the Users, Dashboard, History or Deleted assets URL → no-permission page; `viewer1` types the History URL → no-permission page." | Low |
| CG-07 | **Viewer's own language preference is a write.** FR-052 saves the choice per user. This is the only write a Viewer makes, which is an exception to "the Viewer changes nothing". The endpoint must not accept other fields. | US-046: "Given `viewer1` saves English, Then it succeeds; a request to the same endpoint with `role=admin` or another user's ID changes nothing." | Low |
| CG-08 | **Admin opening a soft-deleted asset by URL** is undefined. US-023 AC4 covers only `viewer1` and `de1`. | US-023 AC4: "`admin1` opening `/assets/GA-000099` sees the details marked Deleted, with Restore and no Edit" (or `404`; BO decides). | Low |

### 3.2 Security (beyond role checks)

| ID | Gap | Suggested AC | Sev. |
|---|---|---|---|
| CG-09 | **No AC or NFR covers output encoding (XSS) or formula injection.** Asset names, notes, category names, full names and CSV cells are user text. They are shown in the list, details, **map popup** (map libraries often build popups from HTML strings), nearby dialog, history, import report and Excel drop-downs. A downloaded report cell starting with `=`, `+`, `-` or `@` runs as a formula in Excel. | Add to NFR-007: "All user text is displayed as text, never as HTML." Add AC (US-009, US-034): "Given asset name `<img src=x onerror=alert(1)>`, Then it shows as those literal characters in list, details, map popup, nearby dialog, history and import report, and no script runs." Add to US-036: "a cell value starting with `=`, `+`, `-` or `@` is written prefixed with `'`". | **High** |
| CG-10 | **The lockout reveals whether a username exists.** US-001 AC3 hides whether a user exists. If only real usernames lock (US-008), the "locked" message after 5 attempts tells an attacker the username exists. | US-008: "Given 5 wrong attempts for the non-existent `nobody`, Then the 6th attempt shows the same response as for a locked real user." | Med |
| CG-11 | NFR-007 cookie details: `SameSite` value not given; `Secure` flag when served over HTTPS (Q-030); password hash never in API responses. | NFR-007: "`SameSite=Lax` (or Strict), `Secure` when served over HTTPS; no password or hash field in any API response". QA adds TCs. | Low |

### 3.3 Spatial (`geo-postgis` table)

All 15 rows of the skill table are covered by an AC, subject to TR-01 and TR-02. Gaps:

| ID | Gap | Suggested AC | Sev. |
|---|---|---|---|
| CG-12 | **Neighbouring countries inside a rectangle around KSA.** Only Bahrain, Qatar and Gulf water are tested. The skill names the UAE, Jordan and Iraq; Kuwait, Yemen and the Red Sea are also inside a rectangle around KSA. | US-011 AC2: add Kuwait City 29.375900, 47.977400 · Abu Dhabi 24.453900, 54.377300 · Aqaba (Jordan) 29.532100, 35.006300 · Basra (Iraq) 30.508500, 47.780400 · Saada (Yemen) 16.940000, 43.760000 · Red Sea 22.000000, 38.000000 → all `msg.outside_ksa`. QA re-checks each against the loaded polygon. | Med |
| CG-13 | **Coastal and island assets may be rejected by a simplified polygon.** The Natural Earth scale (1:10m, 1:50m or 1:110m) isn't specified. A coarse coastline can reject real KSA assets on the Jeddah or Al Khobar corniche, at Dammam port or on the Farasan Islands (MultiPolygon parts). | US-011 AC1: add points 50 m inland on the Jeddah Corniche and the Al Khobar Corniche, plus a point on Farasan Island → saved. NFR-013: state the dataset (suggest Natural Earth 1:10m admin-0). | Med |
| CG-14 | The changed radius is tested on one side only: 20 m at 25 m. The extremes 1 m and 100 m are never used in a nearby check. | US-013 AC9: add 25.0 m → warning, 25.1 m → no warning; add a category at 1 m (0.9 / 1.1 m) and one at 100 m (99.9 / 100.1 m). | Low |
| CG-15 | Coordinate validation is incomplete: invalid **longitude** (`181`, `abc`), only one of the two fields filled, a negative value typed with Arabic-Indic digits. | US-010 AC5: add longitude `181` → "Enter a valid longitude between -180 and 180"; latitude filled, longitude empty → "Location is required". | Low |
| CG-16 | Restoring an asset into a nearby or duplicate situation (a new asset was registered at the same place after the delete) is undefined. | US-045: "Restore never shows a nearby warning; the asset is restored as it was" (or BO decides). | Low |

### 3.4 CSV import

| ID | Gap | Suggested AC | Sev. |
|---|---|---|---|
| CG-17 | **No AC covers a CSV that isn't UTF-8.** Excel 2016 without updates saves "CSV (Comma delimited)" as **Windows-1256** (Q-039). FR-037 rejects a file "that cannot be read", but a Windows-1256 file may partly decode. Unless an AC says otherwise, the import could **silently save garbled Arabic names** (data corruption that later breaks the duplicate check). | US-034, per the Q-039 default (UTF-8 only): "Given the 5-row Arabic file saved as Windows-1256, Then the whole file is rejected with a message explaining how to save as CSV UTF-8, and nothing is saved." If the Lead decides to accept Windows-1256: "…Then the 5 Arabic names are saved identical to the source cells." In both cases: never saved garbled. | **High** |
| CG-18 | CSV structure cases: a quoted field containing a comma or a line break (notes); extra columns; columns in another order; blank lines; header only, or an empty file; a semicolon-separated file (some Excel locales); spaces around values. | US-034: one AC per case with the result for the Q-039 default (e.g. columns in another order → accepted by header name; extra column → ignored; header only → "The file has no data rows"; semicolons → whole file rejected "missing columns"). | Med |
| CG-19 | **The 10,000-row import has no time target and may time out.** NFR-006 covers 1,000 rows in ≤ 60 s; US-034 AC7 says 10,000 rows are "processed". At the same rate that is about 10 min on one HTTP request. "10 MB" isn't defined in bytes for CSV. | US-034 AC7: "a 10,000-row file completes within 10 min without a timeout, and the user sees that it is in progress"; "10 MB = 10,485,760 bytes, as in BR-003". | Med |
| CG-20 | The duplicate check doesn't test names that differ only in digit form or spacing (BR-022): `عمود ١٢` vs `عمود 12`, double spaces, trailing spaces. | US-035: "Given an existing `عمود 12` and a row `عمود  ١٢ ` (same category and location), Then Duplicate." | Low |

### 3.5 Bilingual / RTL (`bilingual-rtl` checklist)

All 13 checklist items are covered through AC-UI and US-046–US-048. Gaps:

| ID | Gap | Suggested AC | Sev. |
|---|---|---|---|
| CG-21 | **These screens and dialogs have no AC-UI line**, so they aren't checked in Arabic at 375 px: reset-password dialog (US-006), deactivate (US-007), delete-category dialog and refusal (US-031), template download and the Arabic instructions sheet (US-033), report download (US-036), geofence-blocked message (US-038, US-039, US-040), restore dialog (US-045), the "You don't have permission" page, the "Asset not found" page, and map search with no results (US-026). | Add "AC-UI for …" to each story; add one AC-UI for the no-permission and not-found pages to US-003 and US-023. | Med |
| CG-22 | Search normalization: only `أ` is tested. `إ` and `آ` are not tested, and neither is the reverse direction (search with hamza, stored without). | US-019 AC2: add stored `إنارة`, search `انارة`; stored `آبار`, search `ابار`; stored `اشجار`, search `أشجار`. | Low |
| CG-23 | The language of API error messages isn't defined: the user's saved preference, `Accept-Language`, or both languages. | FR-004: "the 403/422 message is in the user's saved language". | Low |

### 3.6 Mobile, error handling and empty states

| ID | Gap | Suggested AC | Sev. |
|---|---|---|---|
| CG-24 | **Errors during save, and double submission.** There is no AC for losing the network or getting a server error while saving (common in the field), during photo upload, or during import. There is none for tapping Save twice either, which could create two assets with two asset numbers. | US-017: "Given the network drops when Save is tapped, Then a translated error appears, every field and photo is kept, and Save can be retried"; "Given Save is tapped twice quickly, Then exactly one asset is created." US-034: "Given the connection drops during upload, Then nothing is saved and a translated message appears." | Med |
| CG-25 | Empty states on a fresh install: dashboard with 0 assets (all zeros, no broken chart), map and list with 0 assets, asset form when no category exists (all three deleted). | US-032: "Given 0 assets, Then total 0 and every category and status shows 0". US-009: "Given no categories exist, Then the form explains that a category must be added first". | Low |
| CG-26 | Two users edit the same asset at once (lost update): behaviour undefined. | Question for the BO; suggested default: last save wins, and both saves appear in the history. | Low |

---

## 4. NFRs: measurability

| NFR | Measurable as written? | Finding |
|---|---|---|
| NFR-001 Bilingual | Yes (key-parity test, no raw keys) | — |
| NFR-002 RTL/LTR | Yes (checklist per screen) | Screens missing AC-UI: CG-21 |
| NFR-003 Phone and desktop | Partly | **NM-01 (Med):** only 375 px is tested. The most common Android viewport is **360 px** wide, and a layout that fits at 375 can overflow at 360. Suggest a minimum width of 360 px, tested at 360 × 640 and 375 × 667, plus 1366 × 768. Landscape on a phone: state whether it is supported. "Fully usable" is covered by US-017. Real devices: TR-09. |
| NFR-004 Browsers | Partly | **NM-02 (Med):** "latest two major versions" doesn't say as of which date, and "smoke test" has no content. Suggest: versions current on the Phase 05 start date; smoke = log in, add an asset with 1 photo, open the map, search, switch language. Safari iOS needs a real device (TR-09). |
| NFR-005 Capacity | Partly | **NM-03 (Med):** "50 users" is checked only as 50 accounts. No concurrent-use target. Suggest: "with 10 users working at the same time (mixed list, map and save), the NFR-006 targets still hold" (the BO confirms the number). |
| NFR-006 Performance | Numbers yes; conditions no | See TR-05 (environment, timers, network), CG-19 (10,000-row import). **NM-04 (Med):** no target for the **map on a phone**, although field staff use phones. Suggest: "map with 10,000 assets usable within 5 s on a mid-range Android phone (named model) over Wi-Fi". |
| NFR-007 Security | Mostly | Missing output encoding (CG-09) and cookie details (CG-11). The hash and parameterized SQL are checked by code review plus an injection probe in the search box (`' OR 1=1--`). |
| NFR-008 Data protection | Yes (network capture) | **NM-05 (Low):** add "tile requests carry only the app's origin in `Referer`, never a page path such as `/assets/GA-000123`". The browser default policy already does this; the TC checks that the app doesn't loosen it. |
| NFR-009 Audit integrity | Yes, once TR-04 is fixed | — |
| NFR-010 Excel 2016 | Yes, with Excel 2016 available | TR-08, CG-17 |
| NFR-011 Local deployment | Partly | **NM-06 (Low):** "one short documented procedure" has no limit. Suggest: "on a clean Windows machine (version named), install and first start take ≤ 30 min following ≤ 10 documented steps, without internet except the base map." |
| NFR-012 Self-contained assets | Yes (network capture) | — |
| NFR-013 Boundary source | Yes (empty boundary table) | Dataset scale: CG-13 |
| NFR-014 Not by colour alone | Yes | — |
| NFR-015 Simple to use | Yes (taps counted) | Conflicts with the Phase 02 two-step add flow: TR-10 |
| (none) Accessibility | Not specified | **NM-07 (Low, information):** the brief doesn't require it. The Designer's rules (44 px targets, status not by colour alone) are tested as design rules only. No WCAG target is claimed. |

---

## 5. Skill test tables: coverage summary

| Skill table | Items | Covered by an AC | Partly | Not covered |
|---|---|---|---|---|
| `role-permissions` QA checklist | 8 | 6 | 2: forbidden-role API on photo and report endpoints (CG-02, CG-03); URL guards for `de1` and the History URL (CG-06) | 0 |
| `geo-postgis` "Tests that must exist" | 15 | 13 | 2: "exactly at the radius" and "on the border" are written but not reproducible (TR-01, TR-02) | 0 |
| `bilingual-rtl` RTL checklist | 13 | 12 | 1: "error, empty and loading states translated" (loading states left to Phase 02; CG-21) | 0 |
| `bilingual-rtl` Search normalization | 5 rules | 4 | 1: `إ`/`آ` (CG-22) | 0 |
| `user-stories-ac` quality gate | 7 checks | Clear ✔ (minor TR-13, TR-14) · Testable ✘ until TR-01, TR-02 are fixed · Complete: CG-01, CG-09, CG-17 · Consistent: TR-10, TR-13 · Small: agrees with the BA on US-003 and US-034 · Traceable ✔ · Prioritized ✔ | | |

QA brief "always cover" items: Viewer through the API ✔ (US-003 plus AC-API in every write story; gaps CG-02, CG-03) · nearby at, inside and outside the distance ✔ (TR-01 needed for "at") · Arabic RTL and English LTR on every screen ✔ (CG-21 for the missing screens) · phone and desktop ✔ (NM-01) · validation, empty states and errors: partly (CG-24, CG-25) · 10,000 assets on the map ✔ desktop (NM-04 for phone).

---

## 6. Dependencies on open questions (reviewed against the suggested default, not flagged as untestable)

| Q | ACs that change if the BO answers differently |
|---|---|
| Q-025 | US-014 AC7, US-018 AC5, US-025 AC3, US-034 AC1 |
| Q-026 | US-021 AC6, US-037 AC8, US-038 AC9, CG-05 |
| Q-027 | US-039 AC4–AC6 |
| Q-028 | US-012 AC4–AC5, US-017 AC4 |
| Q-029 | US-014 AC4–AC5 |
| Q-030 | US-016, US-017 AC5, TR-09 |
| Q-031 | US-029 AC4, US-031 |
| Q-032 | US-035 AC8, AC10 |
| Q-033 | US-005 AC3, US-007 |
| Q-034 | US-009 AC1, US-019 AC1 (asset number format) |
| Q-035 | US-009 AC1, US-034 AC1, TR-06 |
| Q-036 | US-009 AC4, AC6 |
| Q-037 | US-028 AC1, US-029 AC3 |
| Q-038 | US-001 AC6, US-004 AC3, US-006 AC3, US-008, TR-03 |
| Q-039 | US-033, US-034 AC7, TR-08, CG-17, CG-18 |
| Q-040 | US-005 AC2, US-037 AC2 |
| Q-041 | US-046 AC1, AC3 |
| Q-042 | NFR-004, NFR-006, NFR-015 and the timed ACs, TR-05 |
| Q-043 | US-016 |
| Q-044 | US-013 AC2 |

---

## 7. Findings count

| Section | High | Med | Low | Total |
|---|---|---|---|---|
| 2. Not testable as written (TR) | 2 | 7 | 6 | 15 |
| 3. Coverage gaps (CG) | 3 | 11 | 12 | 26 |
| 4. NFRs without a measurable target (NM) | 0 | 4 | 3 | 7 |
| **Total** | **5** | **22** | **21** | **48** |

## 8. Verdict

**Not ready** for BO approval from a testing point of view, but close. The fixes are additions; the document doesn't need rewriting. The BA could make them in about half a day.

Fixes needed to become **Ready** (High items first):

1. **TR-01**: define the distance method and add the nearby test-point table (with fixed coordinates), so that the inclusive 10 m boundary can be tested.
2. **TR-02**: add the boundary test-point table (district vertices with 6 decimals, inside and outside points, P's district) and the rule for points on a shared border.
3. **CG-01**: AC that "Save anyway" never bypasses the KSA or geofence check, and the order of the checks.
4. **CG-09**: output-encoding (XSS) clause in NFR-007, with an AC using a script-like asset name in list, details, map popup, history and report.
5. **CG-17**: AC for a CSV file that isn't UTF-8 (Windows-1256 from Excel 2016). It must never import garbled Arabic.

The Med items should be fixed before Phase 04 starts. TR-04 (API codes) and TR-05 (performance conditions) can be closed by the Phase 03 plan instead of the BA. TR-08 and TR-09 (Excel 2016, real phones) are environment items for the Lead to arrange for Phase 05. The Low items can be fixed at the BA's convenience.
