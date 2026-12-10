# HO-001 · BA → Lead · Phase 01 specification

```
From: Business Analyst   To: Lead   Ref: TASK-001
Type: Handoff / Review request
Status: SUBMITTED (revision 3). The four documents are marked "APPROVED by BO 2026-12-10 (revision 3)" as instructed.
```

## Changes in revision 3

| # | Lead point | What I changed |
|---|---|---|
| 1 | D-062: Eastern Province only | FR-014, BR-004, BR-026 (check order), FR-038, FR-036 and section 1 now say "inside the Eastern Province (code 105)"; D-027 is marked superseded. `msg.outside_ksa` → `msg.outside_province` and `import.outside_ksa` → `import.outside_province` (AR/EN in the glossary). Shared test data: **P moved to Dammam** (26.420700, 50.088800). Al Khobar and Dhahran are inside; Riyadh, Jeddah, Manama, Doha, Kuwait City and Gulf water are outside; the coastal points are now the Dammam and Al Khobar corniches and Tarout Island. The **Nearby test points were recomputed** for 26.42° N (110,794.6 m/°; every point ≥ 2.8 cm from its limit). Every AC that accepted Riyadh, P or Jeddah now uses P, Al Khobar or Dhahran (US-010, 011, 016, 034, 035, 037–040, 047). |
| 2 | D-060/D-061: map service | FR-023, FR-029, FR-043–FR-045, NFR-013, BR-012: boundaries come only from the BO's map service, shown live (4 layers: province, municipality, sub-municipality, district), and the database copy comes only from the loader. "Files supplied by the BO" and "Q-016 deferred" are removed; D-035 is marked superseded. The district names are **kept as fixture names** (Al Olaya, Al Malaz), because neither the log nor the skill lists real ones; this is stated in the test data. US-027 rewritten for the 4 live layers. |
| 3 | D-059: no API key | Removed from NFR-008 and ST-060. |
| 4 | D-063: Al-Baha | One line in FR-029 and NFR-013; US-027 AC4 (13 provinces shown). |
| 5 | D-064: Arabic-name fallback | New BR-030; FR-023, FR-029 and FR-043 refer to it; US-021 AC5b (fixture district B-NE with no English name) and US-027 AC5; glossary note. |
| 6 | D-065 | US-007 and US-008 are Must. Totals: **Must 47, Should 3, Could 1**. |
| 7 | Traceability and status | Traceability updated (D-027/D-035 superseded, D-056–D-065 rows, BR-030); all four documents' status set. |

**Also aligned, beyond the 7 points (please confirm):**
- D-056–D-058 answered my open Q-046–Q-048, so I applied them instead of leaving answered assumptions in an approved spec:
  - FR-003 and US-001: 8 h session plus a 60-minute idle timeout, with form input kept across re-login (new US-001 AC6b).
  - NFR-003: 360 px minimum; landscape must not break.
  - FR-037, FR-055, US-034 and US-049: the D-057 CSV rules.
- Only the part of A-06 that D-057 doesn't cover is still open: blank lines, trimming, and unused or reused photo files. A-01–A-04 (your D-032 defaults) are unchanged.

**One small inference:** US-027 AC7 says that if the map service can't be reached, the layer toggles show `msg.boundaries_unavailable` while checks keep using the loaded copy. That follows from D-060, but no decision states it. Remove it if you prefer.

## What I produced (`docs/01-business-analysis/`)

| File | Contents (revision 2) |
|---|---|
| `requirements-spec.md` | Scope (incl. the BO field workflow); 3 roles; permission matrix; **56 FR** (FR-001–FR-056); **15 NFR**; **29 BR** (BR-001–BR-029); out of scope / future; **7 open assumptions** (A-01–A-07) |
| `user-stories.md` | **11 epics** (EP-01–EP-11), **51 stories** (US-001–US-051), **119 subtasks** (ST-001–ST-119); shared test data with **Nearby test points** and **Boundary test points** tables; AC-UI / AC-API / "Refused" conventions |
| `glossary.md` | Terms (incl. Created by / Last edited by / Last edited on, base map, cluster, photo columns, backup), statuses, roles, seed categories, actions, import reasons, all message keys cited by the ACs |
| `traceability.md` | FR/NFR/BR → source → stories (TC column empty for QA); brief coverage; decision coverage D-001–D-055; story → FR check |

`docs/questions/open-questions.md`: added **Q-046, Q-047, Q-048** (re-read just before adding).

**Priorities:** Must 45 · Should 5 (US-007, US-008, US-022, US-031, US-036) · Could 1 (US-041).

## Changes in revision 2

| # | Lead point | What I changed |
|---|---|---|
| — | BO answers Q-024…Q-045 | Every answered assumption is now a normal requirement citing D-033…D-055. Section 8 now keeps only the 4 Lead defaults from D-032 (8) (A-01–A-04) and 3 new open items (A-05–A-07 → Q-046–Q-048). |
| 1 | Broken table header in section 8 | Section 8 rewritten as a single table. |
| 2 | Esri hybrid, ArcGIS SDK, clustering | FR-026 (ArcGIS Maps SDK for JS, Esri hybrid, built-in clustering); NFR-008 (tiles need internet and the BO's API key in local config; no asset data; `Referer` = origin only); NFR-012 (SDK files served locally); US-024 AC1, AC5 and ST-060; glossary `base_map`, `cluster`. |
| 3 | Boundaries from BO files | FR-023, FR-029, FR-043, FR-044, FR-045 and NFR-013 cite D-035 ("files supplied by the BO", sample fixture until then). The "unavailable" behaviour is kept: US-021 AC7, US-027 AC5, US-037 AC5, US-038 AC10, US-039 AC7. |
| 4 | Photos JPG/PNG ≤ 10 MB, compressed | FR-015, BR-003, US-012 AC4–AC6, `msg.photo_type`/`msg.photo_size`. HEIC removed as an accepted type; US-012 AC5 now checks that a `.heic` file is **refused** (D-037 "No HEIC"). |
| 5 | Geofenced edit | FR-045, BR-012 and US-039 cite D-036. The assumption is removed. |
| 6 | Created by / Last edited by / on | New BR-027. FR-011, FR-017 and FR-019 updated. US-009 AC1/AC3, US-014 AC1/AC2, US-023 AC1, US-042 AC4, US-045 AC1. Glossary keys `asset.created_by`, `asset.last_edited_by`, `asset.last_edited_at`. **List decision (FR-020, US-018 AC6):** the fields are not list columns, to keep the list readable on a phone. They are shown on the details. |
| 7 | Use my current location = Must | US-016 is now Must (D-052). FR-013 cites D-052 and D-039. |
| 8 | Bulk import with photos | New FR-055 and BR-029. FR-036 (template gets `photo_1`–`photo_3` and instructions), FR-037 (CSV + images or one ZIP, ≤ 500 MB), FR-038 (photos in the check order), FR-041; BR-015 and BR-016 (D-034). US-033 AC1/AC4/AC5. **New US-049** (photos with the import). US-034 is split into US-034 (CSV and rows), US-049 (photos) and **new US-050** (progress and report), each ≤ 1 day. EXIF GPS is Future (section 7). |
| 9 | Windows-1256 | FR-037 and NFR-010 cite D-048. US-034 AC3: a Windows-1256 Arabic file is imported identical to the source cells (CG-17). |
| 10 | Backups | New FR-056 and **new US-051** (EP-11 Operations), **Must**: D-054, and all the data sits on one machine. ACs cover the nightly run, keeping 7 backups, a restore on a clean install, a failure log, and a one-page bilingual restore step. The backup tool and scheduler are defined in Phase 03. Backups removed from Out of scope; off-site backups stay Future. |
| 11 | QA testability review | All 5 High and all Med findings are fixed or routed to Phase 03, and most Lows are fixed. Details are in the table below. |
| 12 | Traceability, quality gate, this section | `traceability.md` is updated for every new or changed item, with decision coverage extended to D-032 (1–8) … D-055. The quality gate was re-run (below). |

### QA findings (testability-review.md)

| Finding | Sev. | Resolution |
|---|---|---|
| TR-01 "exactly 10 m" | High | Distance = `ST_Distance` geography on stored coordinates (BR-005). Added a **Nearby test points** table with fixed coordinates and computed distances; each pair is ≥ 2 cm from its limit (N-10 ≈ 9.969 m / N-10x ≈ 10.080 m, 25 m and 1/100 m pairs). The inclusive limit is tested at database level (ST-033). The dialog rounds half up. |
| TR-02 border points | High | Added a **Boundary test points** table with the properties the Phase 04 fixture must have (P inside Al Olaya, a 6-decimal vertex, a shared vertex, 10 m outside, Jeddah/Dammam outside every district). Rule added: a point on a shared border belongs to both districts (US-021 AC3). |
| CG-01 Save anyway bypass | High | BR-026 check order (D-032 (2)). US-011 AC6, US-013 AC12, US-038 AC7. |
| CG-09 XSS / formula injection | High | NFR-007 output safety. Script-like name ACs: US-004 AC7, US-009 AC8, US-025 AC4, US-029 AC6, US-034 AC9, US-043 AC3. Formula prefix: FR-042, US-036 AC3. |
| CG-17 non-UTF-8 CSV | High | US-034 AC3 (Windows-1256 read correctly, D-048). |
| TR-03 time-based ACs | Med | US-001 AC6 (7 h 59 / 8 h 01), US-008 AC3 (14 min / 15 min 01 s); session and lock times are server settings. Absolute vs idle session → **Q-046**. |
| TR-04 status codes | Med | "Refused" convention (not 2xx, nothing saved, no history, cited message). Exact codes are **defined in Phase 03**. US-042 AC8 rewritten. |
| TR-05 performance conditions | Med | NFR-006 keeps the D-051 numbers. Machine, timers, network, phone-map target, upload and import times are **defined in Phase 03**. My unconfirmed extra targets were removed. |
| TR-06 time zone | Med | BR-019: Asia/Riyadh. US-022 AC2 (00:30 Riyadh case), US-048 AC2. Past dates are seeded in the test database. |
| TR-08 Excel 2016 | Med | Structure checked automatically (`openpyxl`); opening in Excel 2016 is manual on the BO's build (US-033 AC5, US-036 AC2). **Lead to arrange access to that build for Phase 05.** |
| TR-09 real phones | Med | Device-only ACs are marked manual (US-012 AC8, US-017 AC1/AC4). US-017 AC4 rewritten as observable outcomes, AC `inputmode="decimal"` added (US-010 AC7). **Lead/BO to provide one iPhone and one Android phone.** |
| TR-10 location interaction | Med | Location ACs are now interaction-neutral (US-010). NFR-015 no longer says "one screen"; it follows the Phase 02 flow. |
| CG-02 photo endpoints | Med | FR-015, BR-007; US-012 AC9, US-015 AC5. |
| CG-03 report ownership | Med | A-01 (D-032 (8)); US-050 AC4, US-036 AC4. |
| CG-04 hidden fields / deleted on edit | Med | FR-017; US-009 AC3, US-014 AC2, AC9, AC11 (`PUT` and `PATCH`). |
| CG-05 geofence edge cases | Med | US-039 AC7 (no boundaries on edit), US-037 AC6 (districts changed while the form is open). FR-043: changes apply from the next save. |
| CG-10 lockout reveals usernames | Med | FR-001, US-008 AC5. |
| CG-12 neighbouring countries | Med | 6 extra outside points in shared test data; US-011 AC2. |
| CG-13 coastal / island | Med | Coastal and Farasan test points (US-011 AC1). The KSA polygon scale is **defined in Phase 03** (FR-014, NFR-013). |
| CG-18 CSV structure | Med | US-034 AC7–AC8. Details are ASSUMPTION A-06 → **Q-047**. |
| CG-19 10,000-row import | Med | US-050 AC2 (progress, no timeout; time target in Phase 03). 10 MB = 10,485,760 bytes (FR-037). |
| CG-21 missing AC-UI | Med | Added to US-003, US-005, US-006, US-007, US-023, US-026, US-031, US-033, US-036, US-038, US-039, US-040, US-045, US-049, US-050. |
| CG-24 save errors, double submit | Med | FR-011; US-017 AC3, AC5; US-050 AC3. |
| NM-01 360 px | Med | NFR-003 tests at 360 and 375 px; AC-UI includes 360 px. Minimum width and portrait-only → **Q-048**. |
| NM-02 browser smoke | Med | NFR-004 defines the version date and the smoke steps. |
| NM-03 concurrent users | Med | NFR-005: 20 concurrent (A-04, D-032 (8)). |
| NM-04 phone map target | Med | **Defined in Phase 03** (NFR-006). |
| TR-07, TR-11–TR-15, CG-06–CG-08, CG-11, CG-14–CG-16, CG-20, CG-22, CG-23, CG-25, CG-26, NM-05 | Low | Fixed: en-GB dates; menu per role (US-001 AC1); "only these assets exist" convention and a full file in US-034 AC4; ACs cite glossary keys; open phrases replaced with lists; rounding rule (BR-021); URL guards; Viewer language write; admin view of a deleted asset (A-02); cookie flags; 1/25/100 m pairs; longitude and partial-coordinate checks; restore without nearby re-check (A-03); duplicate names differing only in digits or spaces; إ/آ and reverse search; error language; empty states; optimistic lock (BR-028); Referer. |
| NM-06 install limits | Low | Not fixed: step and time limits are left to the Phase 06 plan (NFR-011). |
| NM-07 accessibility | Low | Information only; no WCAG target claimed. |

## Open questions and assumptions

| ID | Question / assumption | Suggested default |
|---|---|---|
| Q-046 → A-05 | Is the 8 h session absolute or idle? | Absolute (8 h after login) |
| Q-047 → A-06 | CSV structure and photo-matching details | By header name; extras ignored; RFC 4180; semicolons refused; case-insensitive file names; ZIP folders ignored; unused photos counted |
| Q-048 → A-07 | Minimum phone width and landscape | 360 px, portrait only |
| A-01–A-04 | Lead defaults, D-032 (8) | Report visible to importer + admins; admin sees deleted asset with Restore; restore doesn't re-check nearby; 20 concurrent users |

## Notes for the Lead

1. **Skill text that disagrees with the log:** `role-permissions` (Geofencing rules, last bullet) still says district boundaries come from the enterprise map server. D-035 says they come from files the BO supplies. `geo-postgis` (Coordinate validation) still ties the KSA polygon to Q-016, while D-032 (5) puts its scale in Phase 03. The spec follows the log.
2. **Kept as Should although the BO set their rules:** US-007 (deactivate, D-042), US-008 (lockout, D-047, which the BO accepted with "(Should)") and US-031 (delete unused category, D-040). Reasons are in the stories. If you read D-042 as making deactivation a Must, that's a one-line change.
3. **Subtask IDs were renumbered** (ST-001–ST-119), because new stories and subtasks were inserted. No GitHub issues exist yet, so nothing external refers to the old numbers. FR, US and BR IDs were not renumbered; new items were appended.
4. **Phase 05 environment:** Excel 2016 on the BO's build (TR-08), and one iPhone and one Android phone on the office HTTPS address (TR-09, D-039).
5. **Musts:** 45 against the 2026-12-15 deadline. If the Phase 03 plan doesn't fit, the first candidates for the BO to move down are US-021 and US-027 (they depend on boundary files not yet delivered) and the progress display in US-050 AC2.
6. I didn't edit the decision log, the skills, the agent files or QA's files, and I didn't create GitHub issues.

## Quality gate (`user-stories-ac`), re-run on revision 2

| # | Check | Issue | Severity | Fix |
|---|---|---|---|---|
| 1 | Clear | Vague-word scan: none in the ACs. ACs cite glossary keys. Arabic for "district", "municipality" and "geofencing" is still *proposed* until the BO's files arrive. | Low | BO/native-speaker check before release |
| 2 | Testable | Status codes, performance conditions and the KSA polygon scale are left to Phase 03 on purpose. ACs use the "Refused" convention meanwhile. | Med | Lead closes them in the Phase 03 plan |
| 2 | Testable | Some ACs are manual only (Excel 2016, camera, iOS Safari) | Med | Lead arranges the environment for Phase 05 |
| 3 | Complete | Every role, screen, error, empty and permission case from the QA review is covered. NFR-011 has no story (Phase 06). | Low | Phase 06 plan |
| 4 | Consistent | No conflicts with D-001–D-055. Two skill sentences lag behind D-035 and D-032 (5) (note 1). | Low | Lead updates the skills |
| 5 | Feasible / small | US-034 (CSV reader with two encodings), US-049 (ZIP and photo matching) and US-003 (permission tests) are each about 1 day | Med | Split further if the Phase 03 estimate exceeds 1 day |
| 6 | Traceable | 56/56 FR have stories; 51/51 stories have an FR; brief and D-001–D-055 fully mapped; the 7 remaining assumptions each have a Q or a Lead default | — | — |
| 7 | Prioritized | 51/51 stories prioritized; 45 Musts is a timeline risk | Med | De-scope candidates in note 5 |

**Result: Ready for Lead review.** There are no High-severity items. The Med items depend on the Phase 03 plan, the Phase 05 environment or the BO's answers to Q-046–Q-048. None of them blocks approval of Phase 01.

Time spent: started 2026-12-10 16:11 (per brief); revision 2 submitted 2026-12-10.
