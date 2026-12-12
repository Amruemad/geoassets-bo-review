# GeoAssets — Traceability Matrix

| Field | Value |
|---|---|
| Phase | 01 Business Analysis (QA fills the TC column in Phase 05) |
| Task | TASK-001, TASK-016 |
| Author | Business Analyst |
| Revision | 5 (release 1.1.0: FR-058, FR-059, FR-060 added; rows FR-026, FR-028, FR-035 amended with the release 1.1.0 test-case range; section 7 maps CR-01…CR-06 and DEF-005) |
| Status | Revision 5 DRAFT — behaviour signed off by the BO in D-094. Awaiting Lead review. Revision 4 APPROVED by BO 2026-12-11. Rows marked "DRAFT (rev 5)" are the ones changed in revision 5. |

Status values: `DRAFT` (written, not approved) · `APPROVED` (approved by the BO in revision 3) · `APPROVED (ASSUMPTION: …)` (approved with the named open assumption, spec section 8) · later `TESTED`, `WITHDRAWN`.
Build task: the Phase 04 task(s) in `docs/03-engineering/plan.md` section 2 that build the row's stories, taken from the plan's task-to-story table. A story can be in more than one task (for example US-001 is in TASK-007 and TASK-010). Rows without a story use the task named in the plan for that work.
Every FR has at least one story; every story traces to at least one FR (section 6).

## 1. Functional requirements

| Requirement | Source | Stories | Build task | Test cases (QA) | Status |
|---|---|---|---|---|---|
| FR-001 Log in (no hint which part is wrong) | brief (permissions), D-003, D-047 | US-001, US-008 | TASK-007, TASK-010 | TC-001–007, TC-051–055, TC-367 | APPROVED |
| FR-002 Log out | brief (permissions) | US-002 | TASK-007, TASK-010 | TC-012–014, TC-368 | APPROVED |
| FR-003 401, 8 h session + 60 min idle | brief, D-047, D-056 | US-001, US-003 | TASK-007, TASK-010 | TC-008–010, TC-013, TC-020 | APPROVED |
|  FR-004 Server role check, 403 in user's language, hidden UI | brief, D-004, D-050 | US-003 (+ permission AC in every data-changing story) | TASK-007, TASK-010 (+ the task of each data-changing story) | TC-015–024, TC-367–402 (matrix), TC-463, TC-464 | APPROVED  |
| FR-005 Create user | D-003, D-004, D-047 | US-004 | TASK-007, TASK-010 | TC-025–033, TC-372 | APPROVED |
| FR-006 Users list | D-003 | US-004 | TASK-007, TASK-010 | TC-025, TC-033, TC-371, TC-413 | APPROVED |
| FR-007 Change role, last admin, clear districts | D-003, D-042, D-049 | US-005 | TASK-007, TASK-010 | TC-034–038, TC-373 | APPROVED |
| FR-008 Reset password | D-047 | US-006 | TASK-007, TASK-010 | TC-039–043, TC-376 | APPROVED |
| FR-009 Deactivate / reactivate (Must) | D-042, D-065 | US-007 | TASK-007, TASK-010 | TC-044–050, TC-374 | APPROVED |
| FR-010 Lockout (Must) | D-047, D-065 | US-008 | TASK-007, TASK-010 | TC-051–055 | APPROVED |
| FR-011 Add asset (incl. Created by, save failure, double submit) | brief, D-013, D-043, D-044 | US-009, US-017 | TASK-009, TASK-012 | TC-056–066, TC-132–138, TC-384, TC-421 | APPROVED |
|  FR-012 Location on map or by coordinates (interaction-neutral) | brief, D-025, D-032 (6) | US-010, US-017 | TASK-009, TASK-012 | TC-067–074, TC-132, TC-446–455 | APPROVED  |
|  FR-013 Use my current location | D-052, D-039 | US-016, US-017 | TASK-012 | TC-127–131, TC-133, TC-136, TC-448 | APPROVED  |
| FR-014 Reject outside the Eastern Province | D-062, D-060, D-061 | US-011 | TASK-009, TASK-012 | TC-075–081, TC-130, TC-420 | APPROVED |
|  FR-015 Photos 1–3, JPG/PNG ≤ 10 MB, auth on photo files | brief, D-013, D-037 | US-012, US-015, US-017 | TASK-009, TASK-012 | TC-082–091, TC-124, TC-133, TC-392–395, TC-468 | APPROVED  |
| FR-016 Nearby warning | brief, D-002, D-032 (1)(2), D-038, D-053 | US-013, US-014 | TASK-009, TASK-012 | TC-092–107, TC-110–112 | APPROVED |
|  FR-017 Edit asset (Last edited, ignored fields, conflict) | brief, D-004, D-044, D-032 (7) | US-014 | TASK-009, TASK-012 | TC-108–119, TC-385, TC-453 | APPROVED  |
| FR-018 Soft delete | brief, D-005 | US-015 | TASK-009, TASK-012 | TC-120–126, TC-387 | APPROVED |
| FR-019 Asset details (incl. Created/Last edited; admin view of deleted) | brief, D-004, D-044, D-032 (8); A-02 | US-023 | TASK-011 | TC-175–180, TC-383 | APPROVED (ASSUMPTION: admin view of deleted) |
| FR-020 Asset list (no Created/Last edited columns) | brief, D-044 | US-018 | TASK-011 | TC-139–145, TC-381 | APPROVED |
| FR-021 Search number and name | brief, D-045 | US-019, US-044 | TASK-009, TASK-011 | TC-146–154, TC-337, TC-411 | APPROVED |
| FR-022 Filter category/status | brief | US-020 | TASK-011 | TC-155–160 | APPROVED |
| FR-023 Filter district/municipality (Arabic-name fallback) | D-016, D-060, D-061, D-064 | US-021 | TASK-011 | TC-161–169, TC-400 | APPROVED |
| FR-024 Filter registration date (Riyadh days) | D-026, D-032 (4) | US-022 | TASK-011 | TC-170–174 | APPROVED |
| FR-025 Combined filters shared by list and map | brief | US-020, US-026 | TASK-011, TASK-012 | TC-155–160, TC-192–196 | APPROVED |
|  FR-026 Map: ArcGIS SDK, Esri hybrid, clustering only below 1:50,000 (rev 5) | brief, D-033, D-051, D-093 | US-024, US-026 | TASK-012, TASK-022 | TC-181–186, TC-192–196, TC-382, TC-440–445; TC-471–518 (release 1.1.0, see test-cases.md) | DRAFT (rev 5) |
| FR-027 Status by colour and icon | brief | US-024 | TASK-012 | TC-183, TC-415 | APPROVED |
| FR-028 Marker popup: fields, actions, marker click (rev 5) | brief, D-032 (3), D-091, D-092 (2), D-093 (DEF-005) | US-025 | TASK-012, TASK-022 | TC-187–191; TC-471–518 (release 1.1.0, see test-cases.md) | DRAFT (rev 5) |
|  FR-029 Four boundary layers live from the map service; Al-Baha | D-016, D-020, D-060, D-061, D-063, D-064 | US-027 | TASK-008, TASK-012 | TC-197–204, TC-419, TC-440, TC-445 | APPROVED  |
| FR-030 Category list | brief, D-014 | US-028 | TASK-008, TASK-010 | TC-205–208, TC-377 | APPROVED |
| FR-031 Add category | brief, D-002, D-015, D-040, D-046 | US-029 | TASK-008, TASK-010 | TC-209–216, TC-378 | APPROVED |
| FR-032 Edit category | D-002 | US-030 | TASK-008, TASK-010 | TC-217–222, TC-379 | APPROVED |
| FR-033 Delete unused category | brief, D-040 | US-031 | TASK-008, TASK-010 | TC-223–227, TC-380 | APPROVED |
| FR-034 Seed categories | D-046 | US-028 | TASK-008, TASK-010 | TC-205 | APPROVED |
|  FR-035 Dashboard (incl. 0 assets; panels rev 5) | brief, D-014, D-091, D-092 (4) | US-032 | TASK-014, TASK-022 | TC-228–234, TC-402, TC-456, TC-457; TC-471–518 (release 1.1.0, see test-cases.md) | DRAFT (rev 5)  |
| FR-036 Excel template with photo columns | D-008, D-018, D-048, D-055 | US-033 | TASK-013 | TC-235–241, TC-396 | APPROVED |
| FR-037 CSV + photos upload, limits, Windows-1256 | D-008, D-048, D-055; A-06 | US-034, US-049 | TASK-013 | TC-242–255, TC-267–275, TC-397 | APPROVED (structure details ASSUMPTION) |
| FR-038 Row validation in check order | D-008, D-031, D-048, D-032 (2), D-062 | US-034, US-040 | TASK-009, TASK-013 | TC-242–255, TC-316–319 | APPROVED |
| FR-039 Exact duplicates skipped (incl. same file) | D-031, D-041 | US-035 | TASK-013 | TC-256–260, TC-264 | APPROVED |
| FR-040 Nearby rows saved and flagged (incl. same file) | D-031, D-041 | US-035 | TASK-013 | TC-260–266 | APPROVED |
|  FR-041 Import progress and report; report visibility | D-008, D-031, D-032 (8); A-01 | US-050 | TASK-013 | TC-276–281, TC-398, TC-466 | APPROVED (ASSUMPTION: visibility)  |
| FR-042 Download report, formula prefix | D-031, D-032 (3)(8) | US-036 | TASK-013 | TC-282–286, TC-399 | APPROVED |
|  FR-043 Geofence settings | D-010, D-012, D-019, D-030, D-049, D-061, D-064 | US-037 | TASK-009, TASK-010 | TC-287–294, TC-375, TC-464 | APPROVED  |
|  FR-044 Geofence on add; no boundaries → blocked | D-010, D-012, D-019, D-061 | US-038 | TASK-009, TASK-012 | TC-295–306, TC-465 | APPROVED  |
|  FR-045 Geofence on edit/move | D-036, D-061 | US-039 | TASK-009, TASK-012 | TC-307–315, TC-453 | APPROVED  |
| FR-046 Geofence on import | D-012, D-036 | US-040 | TASK-009, TASK-013 | TC-274, TC-316–319 | APPROVED |
| FR-047 Own districts on map | D-012, D-098 | US-041 | TASK-029 (cut in D-089, restored in D-098) | TC-320–322; web `picker-districts.test.ts`, `asset-form.test.tsx` (US-041) | APPROVED, built in 1.2.0 |
| FR-048 Record history | D-006, D-002 | US-042 | TASK-009 | TC-323–330 | APPROVED |
| FR-049 View history (admin) | D-028 | US-043 | TASK-009, TASK-011 | TC-331–335, TC-390 | APPROVED |
|  FR-050 Deleted assets view | D-029 | US-044 | TASK-009, TASK-011 | TC-336–340, TC-389, TC-458 | APPROVED  |
|  FR-051 Restore (no nearby re-check) | D-029, D-032 (8); A-03 | US-045 | TASK-009, TASK-011 | TC-341–346, TC-388, TC-458, TC-459 | APPROVED (ASSUMPTION: no re-check)  |
|  FR-052 Language switch, Arabic default, own preference | brief, D-050 | US-046 | TASK-010 | TC-347–353, TC-370, TC-435 | APPROVED  |
| FR-053 Digits | D-025 | US-047 | TASK-010 | TC-354–357 | APPROVED |
| FR-054 Hijri + Gregorian, Riyadh, en-GB | D-026, D-032 (4) | US-048 | TASK-010 | TC-358–361 | APPROVED |
| FR-055 Import with photos | D-034, D-055; A-06 | US-049 | TASK-013 | TC-267–275 | APPROVED (matching details ASSUMPTION) |
| FR-056 Nightly backup and restore step | D-054 | US-051 | TASK-014 | TC-362–366 | APPROVED |
|  FR-057 Light/dark theme switch, saved on the device | D-075, D-076 | US-052 | TASK-006 (tokens), TASK-010 | TC-422–429, TC-432, TC-434, TC-435, TC-437–439 | DRAFT  |
| FR-058 Map filter panel: filter button toggles a panel on the map; status chips inside it (rev 5) | D-091 (CR-01, CR-02), D-092 (1), D-094 | US-026 | TASK-012, TASK-022 | TC-471–518 (release 1.1.0, see test-cases.md) | DRAFT (rev 5) |
| FR-059 Login page: split screen 1024 px+, centred 768–1023 px, image band below 768 px (rev 5) | D-091 (CR-04), D-092 (3), D-094 | US-001 | TASK-010, TASK-022 | TC-471–518 (release 1.1.0, see test-cases.md) | DRAFT (rev 5) |
| FR-060 Cluster and stacked-marker list with Back to the list (rev 5) | D-093 (CR-06, DEF-005), D-094 | US-024, US-025 | TASK-012, TASK-022 | TC-471–518 (release 1.1.0, see test-cases.md) | DRAFT (rev 5) |
| FR-061 Dashboard municipality filter, one or more (rev 5) | D-096 (CR-07) | US-032 | TASK-028 | web `dashboard.test.tsx`, server `dashboard.test.ts` (CR-07); QA at the 1.2.0 retest | DRAFT (rev 5) |

## 2. Non-functional requirements

| Requirement | Source | Stories | Build task | Test cases (QA) | Status |
|---|---|---|---|---|---|
| NFR-001 Bilingual text | brief, D-015 | US-046 | TASK-010 | TC-347–353, TC-417 | APPROVED |
| NFR-002 RTL/LTR checklist | brief | US-046 + AC-UI in every screen story | TASK-010 to TASK-014 (every page task) | AC-UI case of every screen (test-plan §12), TC-353, TC-418 | APPROVED |
|  NFR-003 Phone (360/375 px portrait) and desktop | brief, D-039, D-058 | US-017 + AC-UI in every screen story | TASK-010 to TASK-014 (every page task) | TC-014, TC-132–138, TC-145, TC-409, TC-410 + AC-UI (ENV-1/ENV-2), TC-442, TC-444, TC-455 | APPROVED  |
| NFR-004 Browsers and smoke test | D-051 | US-017 | TASK-012 (smoke test over TASK-010 to TASK-014) | TC-133, TC-136, TC-408–410 | APPROVED |
| NFR-005 Capacity, 20 concurrent users | brief, D-032 (8); A-04 | US-018, US-024 | TASK-011, TASK-012 | TC-139, TC-181, TC-412, TC-413 | APPROVED (ASSUMPTION: 20 concurrent) |
| NFR-006 Performance (conditions in Phase 03) | D-051 | US-018, US-024, US-032 | TASK-011, TASK-012, TASK-014 (performance pass) | TC-139, TC-181, TC-231, TC-277, TC-411, TC-412, TC-414 | APPROVED |
|  NFR-007 Security, output safety | brief, D-032 (3), D-039 | US-001, US-003, US-004, US-009, US-019, US-025, US-029, US-034, US-036, US-043 | TASK-007 to TASK-013 | TC-031, TC-063, TC-153, TC-190, TC-214, TC-252, TC-284, TC-333, TC-367–402, TC-403–405, TC-467, TC-470 | APPROVED  |
| NFR-008 Data stays local; only Esri base map (no key) and map-service boundary requests go out | brief, D-017, D-033, D-059, D-061 | US-024, US-027 | TASK-008, TASK-012 | TC-185, TC-407 | APPROVED |
| NFR-009 History can't be changed | D-006 | US-042 | TASK-009 | TC-330, TC-391 | APPROVED |
| NFR-010 Excel 2016 (UTF-8 and Windows-1256) | D-018, D-048 | US-033, US-034, US-036 | TASK-013 | TC-235–239, TC-244, TC-283 | APPROVED |
| NFR-011 Local, portable deployment | D-017 | No story; Phase 06 install test | TASK-006 (compose), TASK-014 (HTTPS, backup); install test in Phase 06 | TC-364 (restore on a clean install); install test in Phase 06 | APPROVED |
| NFR-012 Self-hosted fonts, scripts, SDK | D-017, D-033 | Cross-cutting (QA network capture) | TASK-006 to TASK-012 (cross-cutting) | TC-406 | APPROVED |
| NFR-013 Boundaries only from the map service (live layers + loader copy); Al-Baha display | D-016, D-020, D-032 (5), D-060, D-061, D-062, D-063 | US-011, US-021, US-027, US-037, US-038, US-039 | TASK-008, TASK-009, TASK-010, TASK-011, TASK-012 | TC-168, TC-198, TC-203, TC-291, TC-305, TC-313, TC-419, TC-420 | APPROVED |
|  NFR-014 Status not by colour alone | brief | US-023, US-024, US-032 | TASK-011, TASK-012, TASK-014 | TC-175, TC-183, TC-232, TC-415, TC-433, TC-443 | APPROVED  |
|  NFR-015 Simple (≤ 2 taps; add flow per Phase 02) | brief, D-051, D-032 (6) | US-009 (Phase 02 review) | TASK-009, TASK-012 | TC-416, TC-462 | APPROVED  |
|  NFR-016 Contrast in light and dark themes | D-075 | US-052 | TASK-006 (tokens), TASK-010 | TC-430, TC-431, TC-433, TC-436, TC-438 | DRAFT  |

## 3. Business rules

| Requirement | Source | Stories | Build task | Test cases (QA) | Status |
|---|---|---|---|---|---|
| BR-001 Asset number format | D-007, D-043, D-025 | US-009 | TASK-009, TASK-012 | TC-056, TC-057, TC-146, TC-421 | APPROVED |
| BR-002 Three statuses | brief | US-009, US-020 | TASK-009, TASK-011, TASK-012 | TC-060, TC-155 | APPROVED |
| BR-003 Photos 1–3, JPG/PNG ≤ 10 MB | D-013, D-037 | US-012, US-014, US-049 | TASK-009, TASK-012, TASK-013 | TC-082–088, TC-113, TC-270 | APPROVED |
| BR-004 Inside the Eastern Province (code 105) | D-062 (supersedes D-027) | US-011, US-034, US-038, US-040 | TASK-009, TASK-012, TASK-013 | TC-075–081, TC-245, TC-304, TC-318 | APPROVED |
| BR-005 Nearby rules (stored coords, inclusive, edit trigger) | D-002, D-032 (1), D-038, D-053 | US-013, US-014 | TASK-009, TASK-012 | TC-092–107, TC-110–112 | APPROVED |
| BR-006 Nearby distance 1–100, default 10 | D-002, D-046 | US-029, US-030 | TASK-008, TASK-010 | TC-101–103, TC-211, TC-217 | APPROVED |
| BR-007 Soft delete hides everywhere | D-005, D-029 | US-015, US-018, US-024, US-028, US-032, US-044 | TASK-008, TASK-009, TASK-010, TASK-011, TASK-012, TASK-014 | TC-122, TC-140, TC-151, TC-184, TC-206, TC-228 | APPROVED |
| BR-008 Admin-only delete/view deleted/restore | D-004, D-014, D-029 | US-015, US-044, US-045 | TASK-009, TASK-011, TASK-012 | TC-122–125, TC-336–346, TC-387–389 | APPROVED |
| BR-009 History content | D-006 | US-013, US-042, US-045 | TASK-009, TASK-011, TASK-012 | TC-099, TC-323–330, TC-342 | APPROVED |
| BR-010 History admin only | D-028 | US-043 | TASK-009, TASK-011 | TC-331–335, TC-390 | APPROVED |
| BR-011 One role per user | D-003, D-004 | US-001, US-004, US-005 | TASK-007, TASK-010 | TC-001–003, TC-025, TC-034 | APPROVED |
| BR-012 Geofencing rules | D-010, D-012, D-019, D-030, D-036, D-061 | US-037, US-038, US-039, US-040 | TASK-009, TASK-010, TASK-012, TASK-013 | TC-287–319 | APPROVED |
| BR-013 CSV exact duplicate | D-031, D-041 | US-035 | TASK-013 | TC-256–260, TC-264 | APPROVED |
| BR-014 CSV nearby saved and flagged | D-031, D-041 | US-035 | TASK-013 | TC-260, TC-261, TC-265 | APPROVED |
| BR-015 CSV uses form validation and order | D-008, D-031, D-055, D-062 | US-034, US-040 | TASK-009, TASK-013 | TC-245–247, TC-316–318 | APPROVED |
| BR-016 No photo; photo required at next edit | D-034 | US-014, US-049 | TASK-009, TASK-012, TASK-013 | TC-114, TC-143, TC-271 | APPROVED |
| BR-017 Bilingual category names, unique per language | D-015, D-040 | US-029, US-046 | TASK-008, TASK-010 | TC-209, TC-212, TC-350 | APPROVED |
| BR-018 Digits | D-025 | US-010, US-047 | TASK-009, TASK-010, TASK-012 | TC-067, TC-069, TC-354–356 | APPROVED |
| BR-019 Dates: Riyadh, Hijri + Gregorian, en-GB | D-026, D-032 (4) | US-022, US-023, US-043, US-048 | TASK-009, TASK-010, TASK-011 | TC-170–172, TC-331, TC-358–361 | APPROVED |
| BR-020 Registration date set by server | D-044 | US-009, US-034 | TASK-009, TASK-012, TASK-013 | TC-056, TC-058, TC-242 | APPROVED |
| BR-021 Coordinates, 6 decimals, rounding | D-031, geo-postgis skill | US-010, US-035 | TASK-009, TASK-012, TASK-013 | TC-070, TC-260 | APPROVED |
| BR-022 Text normalization | D-031, bilingual-rtl skill | US-019, US-029, US-035 | TASK-008, TASK-010, TASK-011, TASK-013 | TC-147–149, TC-212, TC-258, TC-259 | APPROVED |
| BR-023 Category delete only when unused | D-040 | US-031 | TASK-008, TASK-010 | TC-223–225 | APPROVED |
| BR-024 Field limits | D-045 | US-009, US-029 | TASK-008, TASK-009, TASK-010, TASK-012 | TC-059, TC-061, TC-210 | APPROVED |
| BR-025 Accounts, passwords, session, last admin | D-042, D-047, D-056 | US-001, US-004, US-005, US-006, US-007, US-008 | TASK-007, TASK-010 | TC-008, TC-009, TC-025–028, TC-036, TC-047, TC-051–055 | APPROVED |
| BR-026 Order of checks; Save anyway skips only nearby | D-032 (2) | US-009, US-011, US-013, US-014, US-034, US-038, US-049 | TASK-009, TASK-012, TASK-013 | TC-080, TC-105, TC-245, TC-274, TC-302, TC-304 | APPROVED |
| BR-027 Created by / Last edited by / on | D-044 | US-009, US-014, US-023, US-042 | TASK-009, TASK-011, TASK-012 | TC-056, TC-058, TC-108, TC-175 | APPROVED |
| BR-028 Optimistic lock on concurrent edits | D-032 (7) | US-014 | TASK-009, TASK-012 | TC-115 | APPROVED |
| BR-029 Import photo rules, 500 MB | D-055 | US-049 | TASK-013 | TC-267–275 | APPROVED |
| BR-030 Boundary names: Arabic shown when English missing | D-064 | US-021, US-027 | TASK-008, TASK-011, TASK-012 | TC-166, TC-201 | APPROVED |

## 4. Coverage of the brief

| Brief section / item | Requirements | Stories |
|---|---|---|
| Business Overview (register assets, location, track condition) | FR-011, FR-012, FR-017 | US-009, US-010, US-014 |
| Users: مدير النظام (manage assets, categories, see all data and indicators) | Section 3, FR-035 | US-009–US-015, US-028–US-032 |
| Users: مستخدم الاستعراض (view, search, map, no changes) | Section 3, FR-004 | US-003, US-018–US-027 |
| (third role, D-004) مستخدم إدخال البيانات | Section 3, BR-011 | US-003, US-009, US-014, US-033 |
| Asset fields: number, name, category, status, location, photo, notes, registration date | FR-011, FR-019, BR-001, BR-020 | US-009–US-012, US-023 |
| Statuses | BR-002 | US-009, US-020, US-024 |
| Admin adds, edits, deletes assets | FR-011, FR-017, FR-018 | US-009, US-014, US-015 |
| Category management | FR-030–FR-034 | US-028–US-031 |
| Map: set location when registering | FR-012, FR-013 | US-010, US-016 |
| Map: show all assets | FR-026 | US-024 |
| Map: distinguish by status | FR-027, NFR-014 | US-024 |
| Map: show asset data when selected | FR-028 | US-025 |
| Map: search and filter | FR-021–FR-025 | US-019–US-022, US-026 |
| Map: nearby assets to avoid duplicates | FR-016, FR-039, FR-040 | US-013, US-035 |
| Dashboard: total, by category, by status | FR-035 | US-032 |
| Web application | NFR-004 | all |
| Arabic and English | FR-052–FR-054, NFR-001, NFR-002 | US-046–US-048 |
| Computers and phones through the browser | NFR-003, NFR-004 | US-017 + AC-UI |
| For use inside Saudi Arabia (v1: Eastern Province, D-062) | FR-014, BR-004, BR-019 | US-011, US-047, US-048 |
| 50 users and 10,000 assets | NFR-005, NFR-006 | US-018, US-024, US-032 |
| Simple and easy user experience | NFR-015 | Phase 02 design review |
| Data protection and user permissions | Section 3, FR-001–FR-010, FR-056, NFR-007, NFR-008 | US-001–US-008, US-051 |

## 5. Coverage of the decision log

| Decision | Requirements | Stories | Note |
|---|---|---|---|
| D-001 | — | — | Process (team set-up) |
| D-002 | FR-016, FR-031, FR-032, BR-005, BR-006 | US-013, US-014, US-029, US-030 | |
| D-003 | FR-005–FR-009, BR-011 | US-004–US-007 | |
| D-004 | Section 3, FR-004, BR-011 | US-003, US-009, US-014, US-015 | |
| D-005 | FR-018, BR-007 | US-015 | |
| D-006 | FR-048, BR-009, NFR-009 | US-042 | |
| D-007 | BR-001 | US-009 | |
| D-008 | FR-036–FR-042 | US-033, US-034, US-050 | |
| D-009 | BR-003 | US-012 | Superseded by D-013 |
| D-010 | FR-043–FR-046, BR-012 | US-037–US-040 | |
| D-011 | — | — | Process; this document follows Epics → Stories → Subtasks |
| D-012 | FR-043–FR-047, BR-012 | US-037–US-041 | |
| D-013 | FR-015, BR-003 | US-012 | |
| D-014 | Section 3 | US-003, US-028–US-034 | |
| D-015 | BR-017, NFR-001 | US-029, US-046 | |
| D-016 | FR-023, FR-029, FR-043, NFR-013 | US-021, US-027, US-037 | |
| D-017 | NFR-008, NFR-011, NFR-012 | US-051 | Install verified in Phase 06 |
| D-018 | NFR-010 | US-033 | |
| D-019 | FR-043, BR-012 | US-037, US-038 | |
| D-020 | FR-029, NFR-013 | US-021, US-027 | |
| D-021 | — | — | Process (Git, no push) |
| D-022 | MoSCoW priorities | All | Deadline 2026-12-15 |
| D-023 | — | — | Process (GitHub labels); stories carry role and priority |
| D-024 | — | — | Process (agent skills) |
| D-025 | FR-012, FR-053, BR-018 | US-010, US-019, US-047 | |
| D-026 | FR-024, FR-054, BR-019 | US-022, US-048 | |
| D-027 | — | — | Superseded by D-062 |
| D-028 | FR-049, BR-010 | US-043 | |
| D-029 | FR-050, FR-051, BR-007, BR-008 | US-044, US-045 | |
| D-030 | FR-043, BR-012 | US-037, US-038 | |
| D-031 | FR-039, FR-040, BR-013, BR-014 | US-035 | |
| D-032 (1) distance | BR-005 | US-013 (Nearby test points) | |
| D-032 (2) check order | BR-026, FR-016 | US-011, US-013, US-038 | |
| D-032 (3) output safety | NFR-007, FR-042 | US-009, US-025, US-036 | |
| D-032 (4) time zone, en-GB | BR-019, FR-054 | US-022, US-048 | |
| D-032 (5) test boundaries | FR-014, NFR-013 | US-011, US-021 (Boundary test points, fixture) | |
| D-032 (6) interaction-neutral location | FR-012, NFR-015 | US-010 | |
| D-032 (7) concurrent edits | BR-028, FR-017 | US-014 | |
| D-032 (8) Lead defaults | Section 8 A-01–A-04 | US-023, US-045, US-050 | ASSUMPTION |
| D-033 | FR-026, NFR-008 | US-024 | |
| D-034 | BR-016, FR-055 | US-014, US-049 | |
| D-035 | — | — | Superseded by D-060 (map service, no files) |
| D-036 | FR-045, BR-012 | US-039 | |
| D-037 | FR-015, BR-003 | US-012 | |
| D-038 | FR-016, BR-005 | US-014 | |
| D-039 | FR-013, NFR-003, NFR-007 | US-016, US-017 | HTTPS set-up in Phase 03 |
| D-040 | FR-031, FR-033, BR-017, BR-023 | US-029, US-031 | |
| D-041 | FR-039, FR-040, BR-013, BR-014 | US-035 | |
| D-042 | FR-007, FR-009, BR-025 | US-005, US-007 | |
| D-043 | BR-001 | US-009 | |
| D-044 | FR-011, FR-017, FR-019, BR-020, BR-027 | US-009, US-014, US-023 | |
| D-045 | FR-021, BR-024 | US-009, US-019, US-029 | |
| D-046 | FR-031, FR-034, BR-006 | US-028, US-029 | |
| D-047 | FR-001, FR-003, FR-005, FR-008, FR-010, BR-025 | US-001, US-004, US-006, US-008 | |
| D-048 | FR-036, FR-037, NFR-010 | US-033, US-034 | |
| D-049 | FR-007, FR-043 | US-005, US-037 | |
| D-050 | FR-004, FR-052 | US-003, US-046 | |
| D-051 | FR-026, NFR-004, NFR-006, NFR-015 | US-018, US-024, US-032 | Test conditions in Phase 03 |
| D-052 | FR-013, section 1 | US-016, US-017, US-049 | |
| D-053 | BR-005, FR-016 | US-013 | |
| D-054 | FR-056 | US-051 | |
| D-055 | FR-036, FR-037, FR-055, BR-029 | US-033, US-049 | |
| D-056 | FR-003, BR-025 | US-001 | Answers Q-046 |
| D-057 | FR-037, FR-055 | US-034, US-049 | Answers Q-047 (rest: A-06) |
| D-058 | NFR-003 | US-017 + AC-UI | Answers Q-048 |
| D-059 | NFR-008 | US-024 | No API key |
| D-060 | FR-014, FR-023, FR-029, NFR-013 | US-011, US-021, US-027 | Answers Q-016 |
| D-061 | FR-023, FR-029, FR-043–FR-045, NFR-008, NFR-013 | US-021, US-027, US-037–US-039 | |
| D-062 | FR-014, BR-004, BR-026 | US-011, US-034, US-038, US-040 | Supersedes D-027 |
| D-063 | FR-029, NFR-013 | US-027 | Display only |
| D-064 | BR-030, FR-023, FR-029, FR-043 | US-021, US-027 | |
| D-065 | Priorities | US-007, US-008 | Should → Must |
| D-075 | FR-057, NFR-016 | US-052 | Light and dark theme (revision 4, APPROVED) |
| D-076 | FR-057 (screen layout only) | US-052 | Primary action on the start side is a Phase 02 design rule; no separate requirement |

## 6. Story → requirement check

All 52 stories trace to at least one FR:
US-001 FR-001, FR-059 · US-002 FR-002 · US-003 FR-004 · US-004 FR-005 · US-005 FR-007 · US-006 FR-008 · US-007 FR-009 · US-008 FR-010 · US-009 FR-011 · US-010 FR-012 · US-011 FR-014 · US-012 FR-015 · US-013 FR-016 · US-014 FR-017 · US-015 FR-018 · US-016 FR-013 · US-017 FR-011 · US-018 FR-020 · US-019 FR-021 · US-020 FR-022 · US-021 FR-023 · US-022 FR-024 · US-023 FR-019 · US-024 FR-026, FR-060 · US-025 FR-028, FR-060 · US-026 FR-025, FR-058 · US-027 FR-029 · US-028 FR-030 · US-029 FR-031 · US-030 FR-032 · US-031 FR-033 · US-032 FR-035 · US-033 FR-036 · US-034 FR-037 · US-035 FR-039 · US-036 FR-042 · US-037 FR-043 · US-038 FR-044 · US-039 FR-045 · US-040 FR-046 · US-041 FR-047 · US-042 FR-048 · US-043 FR-049 · US-044 FR-050 · US-045 FR-051 · US-046 FR-052 · US-047 FR-053 · US-048 FR-054 · US-049 FR-055 · US-050 FR-041 · US-051 FR-056 · US-052 FR-057.

Revision 5 (release 1.1.0): the three new requirements are in the matrix above (FR-058 in US-026, FR-059 in US-001, FR-060 in US-024 and US-025), so every story still traces to at least one FR and every FR to at least one story. No new stories.

## 7. Release 1.1.0 change requests (revision 5)

Every CR and the bug found in the BO retest trace to at least one requirement and to at least one story acceptance criterion. Test cases: QA refines the range "TC-471–518" in `test-cases.md` (release 1.1.0).

| Change | Decision | Requirements | Story acceptance criteria | Test cases (QA) |
|---|---|---|---|---|
| CR-01 Filter button opens the filter panel on the map, not the list | D-091, D-092 (1) | FR-058 | US-026 AC6, AC7, AC8, AC10, AC11, AC12, AC13 | TC-471–518 (release 1.1.0, see test-cases.md) |
| CR-02 Status chips inside the filter panel (multi-select, shared with the list) | D-091, D-092 (1) | FR-058 | US-026 AC9, AC10, AC12 | TC-471–518 (release 1.1.0, see test-cases.md) |
| CR-03 Anchored popup with asset fields and role-aware actions | D-091, D-092 (2) | FR-028 | US-025 AC6, AC8, AC9, AC10, AC11, AC14 | TC-471–518 (release 1.1.0, see test-cases.md) |
| CR-04 Split-screen login, centred on tablets, image band on phones | D-091, D-092 (3) | FR-059 | US-001 AC8, AC9, AC10 | TC-471–518 (release 1.1.0, see test-cases.md) |
| CR-05 ArcGIS-style dashboard with status donut and panels | D-091, D-092 (4) | FR-035 | US-032 AC8 to AC16 | TC-471–518 (release 1.1.0, see test-cases.md) |
| CR-06 (D-093) No clusters at 1:50,000 or closer; cluster and stacked-marker list with Back to the list | D-093 | FR-026, FR-060 | US-024 AC7, AC8, AC9; US-025 AC12, AC13, AC14 | TC-471–518 (release 1.1.0, see test-cases.md) |
| DEF-005 A click on a single marker must open its popup | D-093 (BO retest) | FR-028 | US-025 AC7 | TC-471–518 (release 1.1.0, see test-cases.md) |
| CR-07 Dashboard filtered by one or more municipalities | D-096 | FR-061 | US-032 AC17, AC18 | automated tests (TASK-028); QA at the 1.2.0 retest |

The sign-off of the behaviour above is D-094. GitHub linking of these items (D-095) is tracked in GitHub, not in this matrix.
