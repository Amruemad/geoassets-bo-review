# HO-001 · BA → Lead · Phase 01 specification

```
From: Business Analyst   To: Lead   Ref: TASK-001
Type: Handoff / Review request
Status: SUBMITTED
```

## What I produced (`docs/01-business-analysis/`)

| File | Contents |
|---|---|
| `requirements-spec.md` | Purpose and scope; 3 roles; permission matrix; **54 FR** (FR-001–FR-054); **15 NFR** (NFR-001–NFR-015); **25 BR** (BR-001–BR-025); out of scope / future; 22 assumptions (A-01–A-22) each linked to a question |
| `user-stories.md` | **10 epics** (EP-01–EP-10), **48 stories** (US-001–US-048), Given/When/Then AC with concrete values, **112 subtasks** (ST-001–ST-112); shared test data (users, points in/out of KSA, sample districts) |
| `glossary.md` | Arabic/English terms, statuses, roles, seed categories, actions, import results, key UI messages, writing rules |
| `traceability.md` | FR/NFR/BR → source → stories (TC column empty for QA); coverage of every brief item and every decision D-001–D-031; story → FR check |

Also: added **Q-034…Q-045** to `docs/questions/open-questions.md` (re-read the file just before adding, per your note).

**Priorities:** Must 41 · Should 6 (US-007, US-008, US-016, US-022, US-031, US-036) · Could 1 (US-041). Every Should/Could has a one-line reason.

## Questions

### Designer's questions referenced (not duplicated) — the spec uses their suggested defaults as ASSUMPTION
| Q | Topic | Where used |
|---|---|---|
| Q-024 | Base map (OSM, needs internet) | NFR-008 |
| Q-025 | CSV assets without photos; photo required at next edit | BR-016, US-014 AC7, US-034 |
| Q-026 | No boundaries available → geofenced saves blocked, filters/picker disabled | FR-044, NFR-013, US-021 AC6, US-037 AC8, US-038 AC9 |
| Q-027 | Geofenced edit of an asset already outside: blocked, can't move in | FR-045, US-039 AC4–AC6 |
| Q-028 | Photos: JPG/PNG/HEIC, ≤ 10 MB, compressed | FR-015, BR-003, US-012 AC4–AC5, NFR-006 |
| Q-029 | Nearby check on edit only when location/category changes | FR-016, BR-005, US-014 AC4–AC5 |
| Q-030 | HTTPS for phones (GPS, camera) — Lead | NFR-003, US-016, US-017 |
| Q-031 | Category name uniqueness; delete only when unused | BR-017, BR-023, US-029 AC4, US-031 |
| Q-032 | In-file duplicates and in-file nearby | BR-013, BR-014, US-035 AC8, AC10 |
| Q-033 | Last admin protected; deactivate instead of delete | FR-007, FR-009, BR-025, US-005 AC3, US-007 |

### New BA questions (OPEN, each with a suggested default)
Q-034 asset number format · Q-035 registration date auto-set · Q-036 field lengths and search fields · Q-037 nearby distance range 1–100 m and 3 seed categories · Q-038 username/password rules, lockout, 8 h session · Q-039 CSV format and limits (+ Lead: Windows-1256 from older Excel 2016) · Q-040 geofence needs ≥ 1 district, cleared on role change · Q-041 Arabic default language · Q-042 performance/browser/usability targets · Q-043 "Use my current location" button · Q-044 nearby distance inclusive · Q-045 backups out of scope.

They're all small and have defaults, so the BO could accept them together.

## Things for the Lead to note

1. **Skill inconsistency (Q-027):** `role-permissions` blocks a geofenced user from editing any asset outside their districts, but `geo-postgis` says the geofence check runs only "on every edit that changes the location". The spec follows `role-permissions` and the Designer's default (current **and** new location must be inside). Once the BO answers Q-027, please align `geo-postgis`.
2. **Photo default changed:** Q-013's earlier suggested default was 5 MB JPG/PNG; the Designer's Q-028 proposes JPG/PNG/HEIC at 10 MB with compression. I used Q-028 as instructed. HEIC means the server has to convert photos (Chrome can't show HEIC), which is a Phase 03 item.
3. **CSV vs required photo (Q-025)** is the most important open business conflict: D-008 and D-013 can't both be met for imported rows without it.
4. **Timeline:** 41 Musts in 5 days is tight. If the Phase 03 plan shows they don't fit, the first candidates to move down (with BO agreement) are US-021 and US-027 (sample boundary data only, Q-016) and US-017 (partly covered by AC-UI on other stories). US-034 (CSV import) is the largest story and may need splitting into "upload + validation" and "report".
5. I didn't use the Designer's `personas-and-flows.md` as an input because it's still a draft. Flow names line up with the epics.
6. I didn't edit the decision log, the skills or agent files, and I didn't create GitHub issues.

## Quality gate (`user-stories-ac`)

| # | Check | Issue | Severity | Fix |
|---|---|---|---|---|
| 1 | Clear | Scanned for vague words. 3 AC phrases ("correctly") replaced with observable results. "So that" lines keep plain wording on purpose. | Low | Done |
| 1 | Clear | Glossary terms "district/municipality/geofencing" are *proposed* Arabic; the map server may use other words (Q-016) | Low | BO/native-speaker check before release |
| 2 | Testable | NFR-008 and NFR-012 are checked with a network check, not a story | Low | QA adds TCs directly against the NFRs |
| 2 | Testable | NFR-015 ("simple") is measurable (≤ 2 taps, one-screen add), but it's an ASSUMPTION (Q-042) | Med | BO confirms Q-042 |
| 3 | Complete | Loading states are covered only through the `bilingual-rtl` checklist (AC-UI), not per story | Low | Designer defines them in Phase 02 |
| 3 | Complete | NFR-011 (local deployment) has no story; verified in Phase 06 | Low | Lead includes it in the Phase 06 plan |
| 4 | Consistent | Skill conflict on geofenced edits (see note 1) | Med | BO answers Q-027; Lead aligns the skill |
| 4 | Consistent | Photo limits differ between the old Q-013 default and Q-028 | Med | BO answers Q-028 |
| 5 | Feasible/small | US-034 (CSV import) and US-003 (permission enforcement and tests) are close to or above 1 day | Med | Split if the Phase 03 estimate goes over 1 day |
| 6 | Traceable | All 54 FR have ≥ 1 story; all 48 stories have ≥ 1 FR; every brief item and D-002–D-031 is mapped (process decisions D-001/011/021/023/024 marked N/A); every non-traceable rule is marked ASSUMPTION with a Q | — | — |
| 7 | Prioritized | All 48 stories have a MoSCoW priority. 41 Musts against the 2026-12-15 deadline is a risk | Med | Candidates for de-scoping listed in note 4 |

Boundary values are covered on both sides: nearby 9.9 / 10.0 / 10.1 m and the 25 m change; photos 0 / 1 / 3 / 4 and 10 MB ± 1 byte; KSA 100 m inside / vertex / 100 m outside plus Bahrain, Qatar, Gulf and swapped coordinates; district inside / on border / 10 m outside / second district / geofencing off / admin; CSV 10,000 / 10,001 rows and 6-decimal rounding. Every data-changing story has a permission AC for the Viewer, and for the Data Entry user where they are denied.

**Result: Ready for Lead review.** There are no High-severity issues. The Med items depend on BO answers (Q-025, Q-027, Q-028, Q-042) or on the Phase 03 estimate. None of them blocks the review.

Time spent: started 2026-12-10 16:11 (per brief); submitted 2026-12-10.
