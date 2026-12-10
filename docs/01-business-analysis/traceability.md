# GeoAssets — Traceability Matrix

| Field | Value |
|---|---|
| Phase | 01 Business Analysis (QA extends the TC column in Phase 05) |
| Task | TASK-001 |
| Author | Business Analyst |
| Status | DRAFT (SUBMITTED for Lead review) |

Status values: `DRAFT` (written, not approved) · `ASSUMPTION` (uses a suggested default from an open question) · later `APPROVED`, `TESTED`, `WITHDRAWN`.
Test cases (TC-NNN) are added by QA. Every FR has at least one story; every story traces to at least one FR (checked below).

## 1. Functional requirements

| Requirement | Source (brief section / D-NNN / Q-NNN) | Stories | Test cases (QA) | Status |
|---|---|---|---|---|
| FR-001 Log in | brief (permissions), D-003 | US-001 | | DRAFT |
| FR-002 Log out | brief (permissions) | US-002 | | DRAFT |
| FR-003 401 and session expiry | brief (permissions); Q-038 | US-001, US-003 | | ASSUMPTION (8 h) |
| FR-004 Server-side role check, 403, hidden UI | brief (permissions), D-004 | US-003 (+ permission AC in every data-changing story) | | DRAFT |
| FR-005 Create user | D-003, D-004; Q-038 | US-004 | | ASSUMPTION (field rules) |
| FR-006 Users list | D-003 | US-004 | | DRAFT |
| FR-007 Change role | D-003; Q-033 | US-005 | | ASSUMPTION (last admin) |
| FR-008 Reset password | Lead scope guidance; Q-038 | US-006 | | ASSUMPTION (password rule) |
| FR-009 Deactivate / reactivate | D-003; Q-033 | US-007 | | ASSUMPTION |
| FR-010 Lockout | brief (data protection); Q-038 | US-008 | | ASSUMPTION |
| FR-011 Add asset form | brief (Asset Management), D-007, D-013 | US-009, US-017 | | DRAFT |
| FR-012 Location by map or coordinates | brief (Map: set location), D-025 | US-010, US-017 | | DRAFT |
| FR-013 Use my current location | brief (phones); Q-043, Q-030 | US-016 | | ASSUMPTION |
| FR-014 Reject outside KSA | D-027 | US-011 | | DRAFT |
| FR-015 Photos 1–3 | brief (photo), D-013; Q-028 | US-012, US-017 | | ASSUMPTION (size/types) |
| FR-016 Nearby warning | brief (Map: nearby assets), D-002; Q-029 | US-013, US-014 | | DRAFT (edit trigger ASSUMPTION) |
| FR-017 Edit asset | brief (edit), D-004 | US-014 | | DRAFT |
| FR-018 Soft delete | brief (delete), D-005 | US-015 | | DRAFT |
| FR-019 Asset details | brief (Map: show asset data), D-004 | US-023 | | DRAFT |
| FR-020 Asset list | brief (view, search) | US-018 | | DRAFT |
| FR-021 Search | brief (search), bilingual-rtl skill; Q-036 | US-019, US-044 | | ASSUMPTION (fields searched) |
| FR-022 Filter category/status | brief (filter) | US-020 | | DRAFT |
| FR-023 Filter district/municipality | D-016, D-020; Q-026 | US-021 | | DRAFT |
| FR-024 Filter registration date | D-026 | US-022 | | DRAFT |
| FR-025 Combined filters shared by list and map | brief (Map: search and filter) | US-020, US-026 | | DRAFT |
| FR-026 Map shows all assets | brief (Map: show all assets) | US-024, US-026 | | DRAFT |
| FR-027 Status by colour and icon | brief (Map: distinguish by status) | US-024 | | DRAFT |
| FR-028 Marker popup | brief (Map: show asset data) | US-025 | | DRAFT |
| FR-029 Boundary layers | D-016, D-020 | US-027 | | DRAFT |
| FR-030 Category list | brief (categories), D-014 | US-028 | | DRAFT |
| FR-031 Add category | brief, D-002, D-015 | US-029 | | DRAFT |
| FR-032 Edit category | D-002 | US-030 | | DRAFT |
| FR-033 Delete unused category | brief (manage categories); Q-031 | US-031 | | ASSUMPTION |
| FR-034 Seed categories | brief (examples); Q-037 | US-028 | | ASSUMPTION |
| FR-035 Dashboard | brief (Dashboard), D-014 | US-032 | | DRAFT |
| FR-036 Excel template | D-008, D-018; Q-039 | US-033 | | ASSUMPTION (columns) |
| FR-037 CSV upload | D-008; Q-039 | US-034 | | ASSUMPTION (limits) |
| FR-038 CSV row validation | D-008, D-027, D-031; Q-025 | US-034 | | DRAFT |
| FR-039 CSV exact duplicates skipped | D-031 | US-035 | | DRAFT |
| FR-040 CSV nearby saved and flagged | D-031; Q-032 | US-035 | | DRAFT |
| FR-041 Import report | D-008, D-031 | US-034 | | DRAFT |
| FR-042 Download import report | D-031 | US-036 | | DRAFT |
| FR-043 Geofence settings | D-010, D-012, D-019, D-030; Q-040 | US-037 | | DRAFT |
| FR-044 Geofence on add | D-010, D-012, D-019; Q-026 | US-038 | | DRAFT |
| FR-045 Geofence on edit/move | D-010, D-012; Q-027 | US-039 | | ASSUMPTION |
| FR-046 Geofence on import | D-012, role-permissions skill | US-040 | | DRAFT |
| FR-047 Own districts on map | D-012 | US-041 | | DRAFT |
| FR-048 Record history | D-006, D-002 | US-042 | | DRAFT |
| FR-049 View history (admin) | D-028 | US-043 | | DRAFT |
| FR-050 Deleted assets view | D-029 | US-044 | | DRAFT |
| FR-051 Restore | D-029 | US-045 | | DRAFT |
| FR-052 Language switch | brief (Arabic and English); Q-041 | US-046 | | DRAFT (default ASSUMPTION) |
| FR-053 Digits | D-025 | US-047 | | DRAFT |
| FR-054 Hijri + Gregorian dates | D-026 | US-048 | | DRAFT |

## 2. Non-functional requirements

| Requirement | Source | Stories | Test cases (QA) | Status |
|---|---|---|---|---|
| NFR-001 Bilingual text | brief, D-015 | US-046 | | DRAFT |
| NFR-002 RTL/LTR checklist | brief | US-046 + AC-UI in every screen story | | DRAFT |
| NFR-003 Phone and desktop | brief; Q-030 | US-017 + AC-UI in every screen story | | DRAFT |
| NFR-004 Browsers | brief; Q-042 | US-017 | | ASSUMPTION |
| NFR-005 Capacity 50 users / 10,000 assets | brief | US-018, US-024 | | DRAFT |
| NFR-006 Performance targets | brief; Q-042 | US-017, US-018, US-024, US-032 | | ASSUMPTION |
| NFR-007 Security and permissions | brief (data protection, permissions) | US-001, US-003 | | DRAFT |
| NFR-008 Data stays on the organisation's machine | brief, D-017; Q-024 | Cross-cutting (QA network check) | | DRAFT |
| NFR-009 History cannot be edited | D-006 | US-042 | | DRAFT |
| NFR-010 Excel 2016 | D-018, D-008 | US-033, US-036 | | DRAFT |
| NFR-011 Local, portable deployment | D-017 | No story; verified in Phase 06 install test | | DRAFT |
| NFR-012 Self-hosted fonts and scripts | D-017, bilingual-rtl skill | Cross-cutting (QA network check) | | DRAFT |
| NFR-013 Boundary source module, unavailable boundaries | D-016, D-020, D-027; Q-026 | US-021, US-027, US-037, US-038 | | DRAFT |
| NFR-014 Status not by colour alone | brief, geo-postgis skill | US-023, US-024, US-032 | | DRAFT |
| NFR-015 Simple to use (≤ 2 taps, one-screen add) | brief; Q-042 | US-009 (Phase 02 design review) | | ASSUMPTION |

## 3. Business rules

| Requirement | Source | Stories | Test cases (QA) | Status |
|---|---|---|---|---|
| BR-001 Asset number | D-007, D-025; Q-034 | US-009 | | ASSUMPTION (format) |
| BR-002 Three statuses | brief | US-009, US-020 | | DRAFT |
| BR-003 Photos 1–3, size/type | D-013; Q-028 | US-012, US-014 | | ASSUMPTION (size/type) |
| BR-004 Inside KSA | D-027 | US-011, US-034 | | DRAFT |
| BR-005 Nearby check rules | D-002; Q-029, Q-044 | US-013, US-014 | | DRAFT (inclusive, edit trigger ASSUMPTION) |
| BR-006 Nearby distance per category | D-002; Q-037 | US-029, US-030 | | DRAFT (range ASSUMPTION) |
| BR-007 Soft delete hides everywhere | D-005, D-029 | US-015, US-018, US-024, US-028, US-032, US-044 | | DRAFT |
| BR-008 Admin-only delete/view deleted/restore | D-004, D-014, D-029 | US-015, US-044, US-045 | | DRAFT |
| BR-009 History content | D-006 | US-013, US-042 | | DRAFT |
| BR-010 History admin-only | D-028 | US-043 | | DRAFT |
| BR-011 One role per user | D-003, D-004 | US-004, US-005 | | DRAFT |
| BR-012 Geofencing rules | D-010, D-012, D-019, D-030; Q-027 | US-037, US-038, US-039, US-040 | | DRAFT |
| BR-013 CSV exact duplicate | D-031; Q-032 | US-035 | | DRAFT |
| BR-014 CSV nearby saved and flagged | D-031; Q-032 | US-035 | | DRAFT |
| BR-015 CSV uses form validation | D-008, D-027, D-031 | US-034, US-040 | | DRAFT |
| BR-016 CSV assets without photos | D-008 vs D-013; Q-025 | US-014, US-034 | | ASSUMPTION |
| BR-017 Bilingual category names, asset names as entered | D-015; Q-031 | US-029, US-046 | | DRAFT (uniqueness ASSUMPTION) |
| BR-018 Digits | D-025 | US-010, US-047 | | DRAFT |
| BR-019 Dates | D-026 | US-022, US-023, US-048 | | DRAFT |
| BR-020 Registration date set by server | brief; Q-035 | US-009, US-034 | | ASSUMPTION |
| BR-021 Coordinates, 6 decimals | D-031, geo-postgis skill | US-010 | | DRAFT |
| BR-022 Text normalization | D-031, bilingual-rtl skill | US-019, US-035 | | DRAFT |
| BR-023 Category delete only when unused | brief, D-029; Q-031 | US-031 | | ASSUMPTION |
| BR-024 Field limits | brief; Q-036 | US-009, US-029 | | ASSUMPTION |
| BR-025 Accounts, last admin | D-003; Q-033, Q-038 | US-004, US-005, US-007 | | ASSUMPTION |

## 4. Coverage of the brief

| Brief section / item | Requirements | Stories |
|---|---|---|
| Business Overview (register assets, location, track condition) | FR-011, FR-012, FR-017 | US-009, US-010, US-014 |
| Users: مدير النظام (manage assets, categories, see all data and indicators) | Section 3, FR-035 | US-009–US-015, US-028–US-032 |
| Users: مستخدم الاستعراض (view, search, map, no changes) | Section 3, FR-004 | US-003, US-018–US-027 |
| (third role, D-004) مستخدم إدخال البيانات | Section 3, BR-011 | US-003, US-009, US-014, US-033 |
| Asset fields: number, name, category, status, location, photo, notes, registration date | FR-011, FR-019, BR-001, BR-020 | US-009–US-012, US-023 |
| Statuses: بحالة جيدة / يحتاج إلى صيانة / خارج الخدمة | BR-002 | US-009, US-020, US-024 |
| Admin adds, edits, deletes assets | FR-011, FR-017, FR-018 | US-009, US-014, US-015 |
| Asset categories management (e.g. lights, trees, signs) | FR-030–FR-034 | US-028–US-031 |
| Map: set location when registering | FR-012, FR-013 | US-010, US-016 |
| Map: show all assets | FR-026 | US-024 |
| Map: distinguish by status | FR-027, NFR-014 | US-024 |
| Map: show asset data when selected | FR-028 | US-025 |
| Map: search and filter | FR-021–FR-025 | US-019–US-022, US-026 |
| Map: identify nearby assets to avoid duplicates | FR-016, FR-039, FR-040 | US-013, US-035 |
| Dashboard: total, by category, by status | FR-035 | US-032 |
| Web application | NFR-004 | all |
| Arabic and English | FR-052–FR-054, NFR-001, NFR-002 | US-046–US-048 |
| Computers and phones through the browser | NFR-003, NFR-004 | US-017 + AC-UI |
| For use inside Saudi Arabia | FR-014, BR-004, D-025, D-026 | US-011, US-047, US-048 |
| 50 users and 10,000 assets | NFR-005, NFR-006 | US-018, US-024, US-032 |
| Simple and easy user experience | NFR-015 | Phase 02 design review |
| Data protection and user permissions | Section 3, FR-001–FR-010, NFR-007, NFR-008 | US-001–US-008 |

## 5. Coverage of the decision log

| Decision | Requirements | Stories | Note |
|---|---|---|---|
| D-001 | — | — | Process (team set-up); not a product requirement |
| D-002 | FR-016, FR-031, FR-032, BR-005, BR-006 | US-013, US-014, US-029, US-030 | |
| D-003 | FR-005–FR-009, BR-011 | US-004–US-007 | |
| D-004 | Section 3, FR-004, BR-011 | US-003, US-009, US-014, US-015 | |
| D-005 | FR-018, BR-007 | US-015 | |
| D-006 | FR-048, BR-009, NFR-009 | US-042 | |
| D-007 | BR-001 | US-009 | |
| D-008 | FR-036–FR-041 | US-033, US-034 | |
| D-009 | BR-003 | US-012 | Superseded by D-013 |
| D-010 | FR-043–FR-046, BR-012 | US-037–US-040 | |
| D-011 | — | — | Process; this document follows Epics → Stories → Subtasks |
| D-012 | FR-043–FR-047, BR-012 | US-037–US-041 | |
| D-013 | FR-015, BR-003 | US-012 | |
| D-014 | Section 3 | US-003, US-028–US-034 (permission ACs) | |
| D-015 | BR-017, NFR-001 | US-029, US-046 | |
| D-016 | FR-023, FR-029, FR-043, NFR-013 | US-021, US-027, US-037 | |
| D-017 | NFR-008, NFR-011, NFR-012 | — | Verified in Phase 06 |
| D-018 | NFR-010 | US-033 | |
| D-019 | FR-043, BR-012 | US-037, US-038 | |
| D-020 | FR-029, NFR-013 | US-021, US-027 | |
| D-021 | — | — | Process (Git, no push) |
| D-022 | MoSCoW priorities | All (priority summary in `user-stories.md`) | Deadline 2026-12-15 |
| D-023 | — | — | Process (GitHub labels); every story carries role and priority for the labels |
| D-024 | — | — | Process (agent skills) |
| D-025 | FR-012, FR-053, BR-018 | US-010, US-019, US-047 | |
| D-026 | FR-024, FR-054, BR-019 | US-022, US-048 | |
| D-027 | FR-014, BR-004 | US-011, US-034 | |
| D-028 | FR-049, BR-010 | US-043 | |
| D-029 | FR-050, FR-051, BR-007, BR-008 | US-044, US-045 | |
| D-030 | FR-043, BR-012 | US-037, US-038 | |
| D-031 | FR-039, FR-040, BR-013, BR-014 | US-035 | |

## 6. Story → requirement check

All 48 stories trace to at least one FR:
US-001 FR-001 · US-002 FR-002 · US-003 FR-004 · US-004 FR-005 · US-005 FR-007 · US-006 FR-008 · US-007 FR-009 · US-008 FR-010 · US-009 FR-011 · US-010 FR-012 · US-011 FR-014 · US-012 FR-015 · US-013 FR-016 · US-014 FR-017 · US-015 FR-018 · US-016 FR-013 · US-017 FR-011 · US-018 FR-020 · US-019 FR-021 · US-020 FR-022 · US-021 FR-023 · US-022 FR-024 · US-023 FR-019 · US-024 FR-026 · US-025 FR-028 · US-026 FR-025 · US-027 FR-029 · US-028 FR-030 · US-029 FR-031 · US-030 FR-032 · US-031 FR-033 · US-032 FR-035 · US-033 FR-036 · US-034 FR-037 · US-035 FR-039 · US-036 FR-042 · US-037 FR-043 · US-038 FR-044 · US-039 FR-045 · US-040 FR-046 · US-041 FR-047 · US-042 FR-048 · US-043 FR-049 · US-044 FR-050 · US-045 FR-051 · US-046 FR-052 · US-047 FR-053 · US-048 FR-054.
