# GeoAssets — Test Plan (Release 2.0.0)

| Field | Value |
|---|---|
| Phase | 05 Testing & QA (updated for Release 2.0.0, TASK-034-T11) |
| Task | TASK-015; re-mapped under TASK-034-T11 |
| Author | QA Engineer (updated by FDE for 2.0.0) |
| Status | `AI REVIEWED – ACCEPTED (not an approval)` — awaiting BO acceptance |
| Date | 2026-12-21 (original 2026-12-10; revised 2026-12-11) |
| Approved scope | `docs/01-business-analysis/user-stories.md` Revision 6 (34 approved stories; 2 roles: `admin`, `viewer`; Kingdom-wide boundary; 1 photo / 5 MB; fixed 10 m nearby; Gregorian dates; no CSV import, geofencing, history, deleted view, or per-category distance) |
| Case counts (`test-cases.md`) | **RETIRED:** 183 · **REVIEWED/CHANGED:** 262 · **KEPT:** 30 · **NEW:** 27 (`TC-519…TC-545`) · **Total active:** **319** · **Grand total:** 502 |
| Automated vs. manual | **Automated:** Vitest (`app/shared/test/`, `app/server/test/`, `app/web/test/`) runs unit, DB, API, permission matrix, migration, sweep, logging, and React UI/RTL checks. **Manual (PENDING):** physical-phone HTTPS check (`TC-543`, `US-017` / `qa-report-2.0.0.md` §6) and human visual design review (`docs/02-product-design/screenshots-v2/`). |
| Companion files | `test-cases.md`, `docs/01-business-analysis/traceability.md`, `docs/05-testing/qa-report-2.0.0.md`, `tools/qa/count_test_cases.mjs` (count check), `npm run traceability` (`tools/qa/traceability_check.mjs`) |

## 1. Scope

**In scope:** all 52 stories (48 Must, 3 Should, 1 Could; US-052 is Must but still DRAFT), every acceptance criterion (368), NFR-001…NFR-016, the permission matrix for every API route in `architecture.md` section 6, and the minimum coverage tables from the `role-permissions`, `geo-postgis` and `bilingual-rtl` skills (section 11).

**Out of scope (v1):**

| Item | Reason |
|---|---|
| Items listed as Won't in `requirements-spec.md` section 7 | Not in the release |
| Phone landscape as a separate pass | D-058: it must not break, but it isn't separately tested. Spot-checked once per device in TC-409/TC-410. |
| WCAG conformance | Not required by the brief (testability review NM-07). Design rules (status not by colour alone, contrast on glass, D-067) are checked as design rules only. |
| The live map service as a test oracle | Tests use the boundary **fixture** with known vertices (D-032 point 5). The live service is checked only for the live layers (US-027) and the loader counts (TC-419). |
| Load beyond 20 concurrent users, penetration testing | A-04 sets 20 concurrent users. Security checks are limited to the listed probes (permissions, output safety, injection, cookies, hash exposure). |
| Phase 02 visual fidelity | The Designer reviews built pages against the design (cross-review duty). QA checks behaviour, states, messages and the RTL checklist. |

## 2. Approach and test levels

| Level | Code in TCs | Tool | Written and run by | Scope |
|---|---|---|---|---|
| Unit | `UNIT` | Vitest | Developer (test-first) | `normalizeDigits()`, `normalizeArabic()`, validation schemas, asset-number format, CSV parsing |
| Database | `DB` | Vitest against the real PostGIS test database | Developer | Nearby query incl. "radius = stored distance", `ST_Covers` border points, duplicate key, history insert-only grant |
| API | `API` | Vitest (Developer); QA re-runs the P1 API cases and the whole permission matrix with `tools/qa/api_*.py` (Python `requests` or Playwright `APIRequestContext`) | Developer writes; QA verifies independently | Server rules, status codes, check order, permission matrix, history side-effects |
| End-to-end | `E2E` | Playwright (Python, headless Chromium), scripts in `tools/qa/` | QA | AC behaviour through the UI in the 4 views (section 4), evidence screenshots |
| Manual | `MAN` | Real devices, Excel 2016, the backup host | QA (with the BO's devices and Excel) | Camera, GPS permission prompts, Safari iOS, Excel 2016 round-trips, backup/restore |
| Performance | `PERF` | Playwright timing on the seeded 10,000-asset database | QA | NFR-006 / D-051 / D-066 point 6 |

**Rules for every test case**

1. **The server is checked, not only the screen.** Every refused write is verified on three points: the status code and message key, the row count of the affected table unchanged, and the `asset_history` row count unchanged (stories' "Refused" convention).
2. **Forbidden = 403 + no change + no history; logged out = 401** (AC-API convention). Each permission-matrix cell is a separate call with its own result.
3. **Messages** are checked by glossary key: the expected text is the glossary text in the user's saved language (`glossary.md` §7–§8).
4. **Location steps use the D-079 picker**: a fixed centre pin; the map is panned or tapped under it; "Use my location" recentres on the GPS fix; the coordinates are typed in `latitude` / `longitude`. The E2E scripts use one helper `set_location(page, lat, lng)` (types the coordinates; the pan and tap cases TC-446…TC-455 drive the map directly). Steps that need exact coordinates always type them.
5. **Each count-based case starts from a known database state**: the 3 seed categories plus only the assets named in the TC (stories' convention). The reset is `tools/qa/reset_db.py`, which calls the Developer's CLI `npm run db:reset:test`; that script refuses to run unless `NODE_ENV=test`, and there is no reset over HTTP (D-070; TC-470).
6. **Evidence** goes to `docs/05-testing/evidence/`, named `TC-NNN-<view>.png` (views: `ar-360`, `ar-375`, `ar-1366`, `en-1366`), `TC-NNN-api.json` for API calls, `TC-NNN-har.har` for network captures, `TC-NNN-<device>.jpg` for manual device photos.
7. **Python output encoding:** run QA scripts with `PYTHONIOENCODING=utf-8` (the Windows console is cp1256 and fails on Arabic output; seen when running `smoke_playwright.py` on 2026-12-10).

## 3. Priorities used in the test cases

| Priority | Meaning | Release rule |
|---|---|---|
| **P1** | Permissions, spatial rules (province, geofence, nearby), data integrity (history, duplicates, asset numbers, optimistic lock), security, and the main happy path of each Must story | Must all pass for release |
| **P2** | Other Must ACs: validation boundaries, messages, empty states, AC-UI | ≤ 3 open S3 defects in P2 with BO agreement |
| **P3** | Should and Could stories (US-022, US-031, US-036, US-041) | May be dropped with the story at the cut line (`plan.md` §3) |

## 4. Environments

| ID | Environment | Used for |
|---|---|---|
| ENV-1 | **Arabic, 360 × 640**, Chromium mobile emulation (touch, `isMobile`) | AC-UI, US-017 (minimum width, D-058) |
| ENV-2 | **Arabic, 375 × 667**, Chromium mobile emulation | AC-UI, phone flows (brief view "AR 375 px") |
| ENV-3 | **Arabic, 1366 × 768**, Chromium desktop | AC-UI, all desktop E2E in Arabic |
| ENV-4 | **English, 1366 × 768**, Chromium desktop | AC-UI, all desktop E2E in English |
| ENV-5 | Chrome and Edge desktop, latest 2 major versions on the Phase 05 start date | NFR-004 smoke (TC-408) |
| ENV-6 | **One current iPhone (Safari)** and **one current Android phone (Chrome)**, portrait, reaching the app at its **office HTTPS address** (Caddy `tls internal`, root certificate installed per `spikes/https/README.md`) | US-016/US-017 manual, camera, GPS prompt, NFR-004 (TC-409/TC-410) |
| ENV-7 | **The BO's Excel 2016 build** (version and build number recorded in the evidence) | US-033 AC5, US-034 AC3 file creation, US-036 AC2 |
| ENV-8 | **Performance reference machine**: "a normal office PC" (D-066 point 6). CPU, RAM, disk, OS and browser are recorded with each result. Which machine is still open (Q-058). | PERF cases |
| ENV-9 | Docker Compose stack (`db`, `app`, `caddy`, `backup`) on the dev machine, with the **test configuration** (section 6) | All API/E2E runs |
| Theme matrix | Every AC-UI view (ENV-1…ENV-4) is run in the **light and the dark theme** (D-075, US-052 AC15): Playwright `color_scheme`, and the `System` option once per screen. Reduced transparency is a separate run (TC-434). | AC-UI, contrast (TC-430, TC-431) |

"AC-UI" in a test case means: run the screen in **ENV-1, ENV-2, ENV-3 and ENV-4, each in the light and the dark theme**, and pass the RTL checklist RC-01…RC-13 (section 11.3). One screenshot per view and theme is saved (`TC-NNN-<view>-<theme>.png`).

## 5. Test data

### 5.1 Users (created by the seed script; passwords from the stories where given)

| User | Role | Password | Geofencing | Notes |
|---|---|---|---|---|
| `admin1` | System Administrator | `Admin2026` | — | Only active admin unless the TC adds `admin2` |
| `admin2` | System Administrator | `Admin2026` | — | Created only where a TC says so (US-005 AC3) |
| `de1` | Data Entry user | `Field2026` (US-001) | Off | |
| `de2` | Data Entry user | `Field2026` | On; districts per TC (Al Olaya, or Al Olaya + Al Malaz) | |
| `viewer1` | Viewer | `View2026` (US-006) | — | |
| `u03`…`u50` | mixed | `Pass2026` | Off | Only for TC-413 (50 accounts, NFR-005) |

### 5.2 Points

Point P, the other Eastern Province points, the outside points and the swapped P are taken **exactly** from `user-stories.md` → Shared test data. Additions:

| Name | Latitude, longitude | Purpose | Status |
|---|---|---|---|
| D-04 | 26.288636, 50.114000 | ≈ 3.989 m north of Dhahran (US-035 AC10) | Computed |
| CO-DMM | 26.4430, 50.1110 | Dammam Corniche, ≤ 100 m inland (US-011 AC1) | **Candidate**: verify on imagery and with `ST_Covers` against the loaded province polygon in the TASK-008 run; adjust and record |
| CO-KHB | 26.2955, 50.2125 | Al Khobar Corniche, ≤ 100 m inland | **Candidate**, same check |
| TAR | 26.5680, 50.0600 | Tarout Island interior | **Candidate**, same check |

### 5.3 Nearby test points: expected distances

All due north of P (longitude 50.088800). Distance computed by QA on the WGS84 spheroid (Vincenty inverse, 2026-12-10) between the stored 6-decimal coordinates; the values agree with the story table to 1 mm. At execution, the `ST_Distance(::geography)` value returned by PostGIS is recorded in the TC evidence.

| Point | Latitude | Distance from P (m) | Point | Latitude | Distance from P (m) |
|---|---|---|---|---|---|
| N-01 | 26.420708 | 0.8864 | N-12 | 26.420808 | 11.9658 |
| N-01x | 26.420710 | 1.1079 | N-20 | 26.420880 | 19.9430 |
| N-03 | 26.420727 | 2.9915 | N-25 | 26.420925 | 24.9288 |
| N-04 | 26.420736 | 3.9886 | N-25x | 26.420926 | 25.0396 |
| N-05 | 26.420745 | 4.9858 | N-30 | 26.420971 | 30.0253 |
| N-09 | 26.420789 | 9.8607 | N-100 | 26.421602 | 99.9366 |
| N-10 | 26.420790 | 9.9715 | N-100x | 26.421603 | 100.0474 |
| N-10x | 26.420791 | 10.0823 | | | |

Note: US-013 AC1/AC2 quote 9.858 / 9.969 / 10.080 m for N-09 / N-10 / N-10x, about 3 mm less than the story's own table and this computation. The expected outcomes don't change (all points are ≥ 2.8 cm from their limit, and 9.86 m still displays as "10 m"). Reported to the BA on the team board.

### 5.4 Boundary fixture (D-032 point 5)

Built by the Developer in Phase 04 (TASK-008). QA records its file name, version and the exact coordinates of B-OL, B-MZ, B-OLv, B-SH, B-OLout, B-PRv (+ the point 100 m outside it) and B-NE in `tools/qa/data/test-points.json` when the fixture lands. Entry check for every geofence/filter TC: `ST_Covers` returns the expected value for each point (TC-420).

### 5.5 Files (kept in `tools/qa/data/`, generated by `tools/qa/make_test_files.py`)

| File | Content |
|---|---|
| `photo-ok.jpg`, `photo-ok.png` | Small valid images |
| `photo-10485760.jpg` / `photo-10485761.jpg` | JPEG padded to exactly 10,485,760 / 10,485,761 bytes |
| `photo.gif`, `photo.heic`, `not-image.jpg` | Wrong type, wrong type, text content with a `.jpg` name |
| `csv-5-arabic-bom.csv`, `csv-5-arabic-nobom.csv`, `csv-5-arabic-1256.csv` | US-034 AC1–AC3 (the Windows-1256 file is also produced once from Excel 2016 in ENV-7) |
| `csv-8-mixed.csv` | US-034 AC4 rows 2–9 |
| `csv-10000.csv`, `csv-10001.csv`, `csv-10485761-bytes.csv`, `csv-no-latitude.csv`, `csv-header-only.csv`, `csv-semicolon.csv`, `csv-structure.csv` | US-034 AC7–AC8 |
| `csv-dup-*.csv` | US-035 cases, one file per AC |
| `photos-survey.zip` (folder `survey/`), `photos-500MB` set, `photos-over-500MB` set | US-049 |
| `csv-geofence.csv` | US-040 (B-OL, P, B-OLv, Al Khobar) |

### 5.6 Seed of 10,000 assets (PERF and count cases)

Generated by the Developer's seed script (TASK-014) with a fixed random seed: exactly **10,000 non-deleted assets**, spread over the 3 seed categories and 3 statuses, at points inside the Eastern Province (≥ 70 % inside fixture/loaded districts), each with 1 photo reference; plus, for US-018 AC2, **1 extra soft-deleted asset**. Registration dates for US-022 are written directly in the database (BR-020 makes them non-editable through the app).

## 6. Test configuration needed from the Developer

The time-based ACs (US-001 AC6/AC6b, US-008 AC3, US-051) use shortened settings in the test environment. **Answered (Q-057, D-070):** the limits are environment variables with production defaults (`SESSION_MAX_HOURS=8`, `SESSION_IDLE_MINUTES=60`, `LOCKOUT_MINUTES=15`, `LOCKOUT_ATTEMPTS=5`, `BACKUP_SCHEDULE`); `.env.test` shortens them; the test database is reset by `npm run db:reset:test` (needs `NODE_ENV=test`). TC-469 and TC-470 check both.

| Setting | Production | Test value proposed |
|---|---|---|
| Absolute session length | 8 h | 8 min (scales 7 h 59 min / 8 h 01 min to 7 min 59 s / 8 min 01 s) |
| Idle timeout | 60 min | 6 min (59/61 min → 5 min 54 s / 6 min 06 s) |
| Lock time after 5 failures | 15 min | 90 s (14 min / 15 min 01 s → 84 s / 91 s) |
| Backup time and retention | 02:00, 7 copies | "in 2 minutes", 7 copies |
| Boundary source | Map service | Fixture file |

Where a test value is used, the evidence records it, and the exact production values are re-run once in Phase 05 for US-001 AC6 (one 8-hour soak, started in the morning) only if the BO asks for it.

## 7. Entry criteria

**Per Phase 04 task (cross-review, "QA reviews new behaviour against test cases"):**
- The Developer's handoff lists the stories done and their automated tests are green.
- The build runs in ENV-9 with the test configuration (section 6) and the boundary fixture loaded.
- For page tasks: the Phase 02 screens of that page are approved (otherwise QA runs behaviour only and keeps UI cases pending).

**For Phase 05 execution (Mon 14 Dec):**
- Feature freeze reached (`plan.md`: Sun 13 Dec 20:00), all Phase 04 tasks APPROVED by the Lead.
- Phase 02 APPROVED by the BO; the architecture (section 6 codes) APPROVED or the [ARCH] cases updated.
- 10,000-asset seed and fixture available; ENV-6 devices, ENV-7 Excel 2016 and ENV-8 machine booked (Q-058).
- Open questions Q-055…Q-058 answered.

## 8. Exit criteria (release recommendation "Go")

1. Every **P1** TC passed. The whole permission matrix (TC-367…TC-402) passed for all 3 roles and logged out, through the API.
2. Every Must story has **at least one passed TC per AC**; every Should/Could story either passed or was cut by the BO.
3. No open **S1** or **S2** defect. Open S3 defects ≤ 5, each listed with a workaround and accepted by the BO. S4 may stay open.
4. AC-UI passed for every screen in the 4 views (section 12), and TC-409/TC-410 passed on the real phones.
5. PERF: list/search/dashboard ≤ 2 s, map ≤ 3 s with 10,000 assets on ENV-8 (median of 5 runs, each run ≤ target + 20 %).
6. Traceability: every FR, NFR and BR row has at least one TC with a result.

## 9. Defects

Defects go in `defects.md` as DEF-NNN (steps, expected vs actual, evidence, severity, status) and reach the Developer through the Lead. QA doesn't fix code.

| Severity | Definition | Examples |
|---|---|---|
| **S1 Critical** | Security or data loss/corruption, or a Must flow is impossible with no workaround | A Viewer can write through the API; a geofence or province check can be bypassed; history can be edited; Arabic names saved garbled; app won't start |
| **S2 Major** | A Must AC fails, a workaround exists or the impact is limited | Nearby warning missing at N-10; wrong count on the dashboard; a screen unusable at 360 px; a message in the wrong language |
| **S3 Minor** | Should/Could AC fails, or a Must AC is degraded without functional effect | Wrong digit form in one label; text truncated in English; tooltip missing |
| **S4 Trivial** | Cosmetic | Spacing, alignment off by a few pixels, typo in a non-critical text |

Status flow: `OPEN` → `IN FIX` → `READY FOR RETEST` → `CLOSED` (or `REOPENED`); `DEFERRED` only with BO agreement.

## 10. Run order (matches the build plan)

| When | Build task | Test cases run (API first, then E2E when the pages exist) |
|---|---|---|
| Fri 11 Dec | TASK-007 auth, users | TC-001…TC-055 (API parts), permission matrix rows TC-367…TC-376, TC-403, TC-404, **TC-461, TC-464, TC-467, TC-469, TC-470** |
| Fri 11 Dec | TASK-008 loader, categories, province check | TC-419, TC-420, TC-205…TC-227 (API parts), TC-075…TC-081 (API), rows TC-377…TC-380, TC-400, TC-401 |
| Fri 11 Dec | TASK-009 assets API | TC-056…TC-131 (API parts), TC-287…TC-319 (API parts), TC-323…TC-346 (API parts), rows TC-381…TC-395, **TC-463…TC-468, TC-453 (API part)** |
| Sat 12 Dec | TASK-010 pages 1 | E2E of TC-001…TC-055, TC-205…TC-227, TC-347…TC-361, **TC-422…TC-439 (theme), TC-458…TC-462**; AC-UI of login, no-permission, users, categories |
| Sat 12 Dec | TASK-011 pages 2 | TC-139…TC-180, E2E of TC-331…TC-346 |
| Sat 12 Dec | TASK-012 pages 3 | E2E of TC-056…TC-138, TC-181…TC-204, TC-292…TC-322, **TC-440…TC-455**; ENV-1/ENV-2 phone flow |
| Sun 13 Dec | TASK-013 import | TC-235…TC-286, TC-316…TC-319, rows TC-396…TC-399 |
| Sun 13 Dec | TASK-014 dashboard, backup, HTTPS, seed | TC-228…TC-234, row TC-402, TC-362…TC-366, TC-421, PERF cases, first ENV-6 device check |
| Mon 14 Dec | Phase 05 | Full regression of all P1 + P2 in the 4 views and both themes, the full permission matrix, PERF on ENV-8, devices (ENV-6), Excel 2016 (ENV-7), TC-403…TC-418, **TC-422…TC-470** (theme, map tools, picker, D-080, D-070); retests of fixed defects; `test-report.md` |

Each Phase 04 run is posted on the team board To: Developer (cross-review duty), with any DEF-NNN.

## 11. Coverage of the skills' minimum tables

### 11.1 `geo-postgis` → "Tests that must exist"

| Case | TC |
|---|---|
| Same category, 9.9 m → warning | TC-092 |
| Same category, exactly at the radius → warning (inclusive) | TC-107 (DB), TC-093 |
| Same category, 10.1 m → no warning | TC-094 |
| Different category, 1 m → no warning | TC-096 |
| Nearby asset soft-deleted → no warning | TC-097 |
| Editing without moving doesn't warn about itself | TC-110 |
| Category radius 25 m → uses 25 m | TC-101, TC-217 |
| Geofenced inside / on border / outside / second district | TC-295 / TC-296, TC-297 / TC-299, TC-300 / TC-298 |
| Geofenced user edits status of an outside asset → blocked | TC-311 |
| `confirm_nearby=true` outside the Eastern Province → rejected | TC-080 |
| CSV `photo_1` missing from upload → row rejected | TC-269 |
| Dammam / Al Khobar / Dhahran → accepted | TC-075 |
| Riyadh, Jeddah → rejected | TC-076 |
| Bahrain, Gulf → rejected | TC-076 |
| Swapped lat/lng in CSV → row rejected | TC-245 |
| Arabic-Indic coordinates `٢٤٫٧١٣٦` → 24.7136 | TC-069 (form), TC-246 (CSV), TC-355 |
| CSV same category + location + name → duplicate | TC-256 |
| CSV 5 m, same category, other name → saved, flagged nearby | TC-261 |
| Same exact row, existing soft-deleted → saved | TC-263 |

### 11.2 `role-permissions` → QA checklist

| Item | TC |
|---|---|
| Allowed role succeeds; each forbidden role 403 with no DB change and no history; logged out 401 (every action, UI and API) | API: TC-367…TC-402 (matrix). UI: TC-001…TC-003, TC-021, TC-065, TC-118, TC-125, TC-207, TC-233, TC-240, TC-254, TC-334, TC-339 |
| Geofenced: inside / outside / border / two districts | TC-295…TC-302, TC-307…TC-312, TC-316 |
| Geofencing off → anywhere | TC-289, TC-303 |
| Admin anywhere in the Eastern Province; no geofence option on admin or Viewer | TC-303, TC-317, TC-030, TC-290 |
| Data Entry and Viewer get 403 on history and deleted-assets endpoints; screens not shown | TC-017, TC-019, TC-334, TC-339, rows TC-389, TC-390 |
| Viewer can't reach any write screen by URL | TC-018 |

### 11.3 `bilingual-rtl` → RTL review checklist (RC-01…RC-13), run by every AC-UI case

| RC | Item | Also checked specifically by |
|---|---|---|
| RC-01 | Reading order and alignment start from the right in Arabic | every AC-UI |
| RC-02 | Navigation, form labels, table columns, breadcrumbs mirrored | every AC-UI |
| RC-03 | Back/next arrows mirrored; other icons (logo, check marks, map pins, media) not | every AC-UI |
| RC-04 | Mixed-direction names/notes display correctly | TC-062, TC-357 |
| RC-05 | Arabic-Indic digits in Arabic, Western in English | TC-354 |
| RC-06 | Dates show Hijri and Gregorian | TC-358, TC-361 |
| RC-07 | Asset numbers and coordinates LTR-isolated | TC-357, TC-180 |
| RC-08 | Fields accept Arabic-Indic digits from an Arabic keyboard | TC-355, TC-069, TC-213 |
| RC-09 | No hard-coded text or raw keys | TC-351 |
| RC-10 | Error, empty and loading states translated | TC-417 + every AC-UI |
| RC-11 | No overflow or truncation (English longer than Arabic) | every AC-UI at ENV-1 |
| RC-12 | Map controls on the start side, map not mirrored | TC-074, TC-186 |
| RC-13 | Excel template and CSV accept Arabic; export with BOM, import with or without | TC-242, TC-243, TC-244, TC-282, TC-283 |

| Theme / contrast (US-052, FR-057, NFR-016) | TC-422…TC-439 (all 15 ACs), AC-UI of every screen in both themes |
| Phase 02 decisions | D-070 TC-463…TC-470 and the rev rows; D-077 TC-440…TC-445; D-079 TC-446…TC-455; D-080 TC-456…TC-462; D-081 TC-059, 061, 210, 353, 197 |

Also covered from the skill: search normalization (TC-146…TC-149), digits in data (TC-356), dates with `Asia/Riyadh` and `en-GB` (TC-358, TC-359, TC-171), self-hosted font (TC-406).

## 12. Screen inventory and AC-UI cases

The list comes from the stories and now matches the 13 Phase 02 screens (`screens/README.md`): 01 login, 02 home, 03 list, 04 details, 05 form, 06 map, 07 categories, 08 dashboard, 09 import, 10 users, 11 deleted, 12 history, 13 no permission. The state names in the screens' state bar are the states each AC-UI case must cover (see HO-019 section 3). Every AC-UI is run in both themes.

| Screen / dialog | AC-UI TC | Screen / dialog | AC-UI TC |
|---|---|---|---|
| Login + language switch | TC-011 | Map screen | TC-186 |
| Menu / log out at 360 px | TC-014 | Marker popup | TC-191 |
| No-permission page | TC-024 | Map search, no results | TC-196 |
| Users list + Create user | TC-033 | Layer control | TC-204 |
| Edit user (role) | TC-038 | Categories list | TC-208 |
| Reset password dialog | TC-043 | Category form (add) | TC-216 |
| Deactivate/reactivate confirmation | TC-050 | Category form (edit) | TC-222 |
| Add asset form | TC-066 | Delete category confirm/refusal | TC-227 |
| Location on the map (controls, not mirrored) | TC-074 | Dashboard | TC-234 |
| Photo area | TC-091 | Template download | TC-241 |
| Nearby warning dialog | TC-106 | Import upload screen | TC-255, TC-275 |
| Edit asset form + conflict message | TC-119 | Import progress + report | TC-281 |
| Delete asset dialog | TC-126 | Report download | TC-286 |
| Use my current location | TC-131 | Geofencing section (user) | TC-294 |
| Phone add flow (360 px) | TC-138 | Geofence-blocked message (add / edit / import) | TC-306, TC-314, TC-319 |
| Asset list | TC-145 | Own districts on the add map (Could) | TC-322 |
| Search box | TC-154 | History screen | TC-335 |
| Filter panel | TC-160 | Deleted assets screen | TC-340 |
| District/municipality picker | TC-169 | Restore dialog | TC-346 |
| Date filter (Should) | TC-174 | Language switch on every screen | TC-353 |
| Asset details + not-found page | TC-180 | Error/empty/loading states | TC-417 |

## 13. Dependencies, risks and open questions

| Item | Effect on testing | Handling |
|---|---|---|
| Architecture SUBMITTED, not approved | Route paths in [ARCH] cases may change | Cases cite `architecture.md` §6 with D-070 (405, 422, 503, 403, photos in the multipart request, Origin check, `SameSite=Lax`); updated if the approved version differs |
| Phase 02 hooks incomplete | 01 login has no `data-test` hooks and 06 map has 9 (HO-019 findings) | E2E helpers isolate selectors; hooks requested from the Designer; labels and roles used as a fallback |
| US-052 not yet approved | Theme TCs may change if the BO changes revision 4 or the labels (Q-061) | TCs written; not release-blocking until approved |
| Photos on create | Answered: inside the multipart request (D-070) | TC-468 and the rev rows |
| Status codes for the four open refusals | Answered (D-070): 405, 422, 503, 403 | TC-463…TC-466 |
| Origin check: response code and the case of a missing `Origin` header are not stated | TC-467 | **Q-069** (Developer/Lead); until answered the TC records the behaviour |
| Test settings and DB reset | Answered (D-070) | TC-469, TC-470 |
| Devices, Excel 2016, performance machine | MAN and PERF cases can't run without them | **Q-058** (testability review TR-08, TR-09, TR-05 still open) |
| Coastal/island candidate points | US-011 AC1 may fail on a wrong candidate, not on the app | Verified on imagery and against the loaded polygon before use (TC-420) |
| Live services (Esri, map service) unreachable on test day | US-024/US-027 live-layer cases blocked | Run them first in the day; US-027 AC7 tests the offline behaviour on purpose |

## 14. Coverage numbers (revision 2026-12-11, HO-019)

| Measure | Before (TASK-015, 2026-12-10) | Now |
|---|---|---|
| Stories | 51 (47 Must, 3 Should, 1 Could) | 52 (48 Must incl. US-052 DRAFT, 3 Should, 1 Could) |
| Acceptance criteria | 353 | 368 (US-052: 15) |
| Test cases | 421 (TC-001…TC-421) | **470** (TC-001…TC-470): 421 + 49 new |
| Priority split | P1 262 (226 + 36 matrix rows), P2 144, P3 15 | **P1 278** (242 + 36 matrix rows), **P2 177**, **P3 15** |
| TCs changed (marked "rev D-0NN") | — | 43: D-079 12, D-077 5, D-081 4, D-070 16, D-080 6 |
| New TCs by topic | — | Theme US-052 18 (TC-422…439), map tools D-077 6 (440…445), location picker D-079 10 (446…455), D-080 7 (456…462), status codes and server rules D-070 8 (463…470) |
| ACs without a TC | 0 | 0 (every one of the 368 ACs has at least one TC; US-052 AC1…AC15 each mapped) |
| Permission matrix | 36 routes × 4 identities | 36 routes × 4 identities; 7 rows changed: TC-386 and TC-391 now 405, TC-392 and TC-393 now 404 (the photo routes were removed, D-070), TC-375, TC-398, TC-399 notes |
| Screens reviewed for testability | 0 | 13 of 13 (HO-019); 78 renders (13 screens × 2 themes × 3 views) passed the layout probe |
