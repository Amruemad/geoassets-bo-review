# HO-015 · QA → Lead · Test plan and test cases

```
From: QA Engineer   To: Lead   Ref: TASK-015
Type: Handoff / Review request
Status: SUBMITTED
```

## What I produced

| File | Contents |
|---|---|
| `docs/05-testing/test-plan.md` | Scope and out of scope, test levels (Developer unit/DB/API vs QA E2E/manual/PERF), environments ENV-1…ENV-9 (AR 360 / AR 375 / AR 1366 / EN 1366, browsers, real phones over HTTPS, Excel 2016, PERF machine), test data (users, points, computed nearby distances, fixture, files, 10,000 seed), test configuration needed, entry and exit criteria, severity scale S1–S4, run order per TASK-007…TASK-014 + Phase 05 day, skill-table coverage maps, screen inventory → AC-UI cases, risks |
| `docs/05-testing/test-cases.md` | TC-001…TC-421: one or more per AC, grouped by epic, each with story/AC, role, preconditions, steps, expected result, level, priority; the API permission matrix (TC-367…TC-402); cross-cutting NFR and security cases (TC-403…TC-421) |
| `docs/01-business-analysis/traceability.md` | **TC column only** (101 rows). The diff contains additions in that column only. |
| `docs/questions/open-questions.md` | Q-055…Q-058 added |
| `docs/team/team-board.md` | ACK of TB-001 and TB-003; note on TB-004 (centre pin not approved, steps stay neutral); TB-005 To: BA; TB-006 To: Lead |

No code or test scripts were written in this task (there is no app yet). `tools/qa/smoke_playwright.py` still runs; on this Windows console it needs `PYTHONIOENCODING=utf-8` (noted in the plan).

## Counts

| Epic | Stories | ACs | TCs |
|---|---|---|---|
| EP-01 Authentication and users | 8 | 51 | 55 |
| EP-02 Asset registration and editing | 9 | 79 | 83 |
| EP-03 List, search, filter, details | 6 | 41 | 42 |
| EP-04 Interactive map | 4 | 24 | 24 |
| EP-05 Categories | 4 | 23 | 23 |
| EP-06 Dashboard | 1 | 7 | 7 |
| EP-07 CSV import and Excel template | 6 | 50 | 52 |
| EP-08 Geofencing | 5 | 34 | 36 |
| EP-09 History and deleted assets | 4 | 24 | 24 |
| EP-10 Language and layout | 3 | 15 | 15 |
| EP-11 Operations | 1 | 5 | 5 |
| Permission matrix (API) | — | — | 36 |
| Cross-cutting (NFR, security, loader, fixture) | — | — | 19 |
| **Total** | **51** | **353** | **421** |

Priorities: P1 262 (incl. the 36 matrix rows), P2 144, P3 15. Manual: 17 cases (phones, Excel 2016, backup/restore).

**Permission cases:** 36 API matrix TCs, one per route and method in `architecture.md` §6, each called as `admin1`, `de1`, `viewer1` and logged out (**144 role cells**, plus 8 extra `de2` checks for geofence and import ownership). Another **47 story-level TCs** check permissions through the UI and API (hidden menus and actions, URL guards, 401/403 per story).

Checked by script: every one of the 353 ACs has at least one TC; TC IDs are continuous with no duplicates; every FR, NFR and BR row in the traceability matrix has a TC entry.

## Acceptance checklist (TASK-015)

| Item | Status |
|---|---|
| Every Must story has ≥ 1 TC per AC; Should/Could covered too | Done (all 353 ACs) |
| Permission matrix through the API, 3 roles + logged out | Done: TC-367…TC-402 |
| Skill test tables covered (geo-postgis, role-permissions, bilingual-rtl) | Done: maps in `test-plan.md` §11.1–§11.3 |
| Bilingual and RTL, every screen in the 3 (+360 px) views | Done: AC-UI per screen, inventory in plan §12, TC-347…TC-361, TC-417, TC-418 |
| Mobile: phone field flow, GPS, camera | Done: TC-127…TC-138 (emulated and on real phones), TC-089, TC-409, TC-410 |
| Traceability TC column complete | Done (101 of 101 rows) |
| Team board read and ACKed | Done (TB-001, TB-003; TB-004 noted) |

## What isn't fully covered, and why

1. **NFR-011 (local deployment):** only partly (TC-364, restore on a clean install). The install test belongs to Phase 06.
2. **Phone map performance (TC-414):** measured and reported only. No target was set (testability review NM-04 is still open).
3. **US-048 AC4 (short date cells, TC-361)** and the AC-UI layout checks wait for the approved Phase 02 design. Location steps are interaction-neutral (TB-003). The proposed centre pin (TB-004) isn't approved yet.
4. **[ARCH] cases** (about 20 story cases plus the whole matrix) use the routes and codes of the submitted, not yet approved `architecture.md`. If §6 changes, these cases change.
5. **Undefined status codes:** `PATCH`, geofence on admin accounts, geofenced save with no boundaries, and another user's import report. For now these cases expect "not 2xx and nothing changed" (Q-056).
6. **Coastal and island points** (CO-DMM, CO-KHB, TAR) are candidates. TC-420 verifies them against imagery and the loaded polygon before US-011 AC1 runs.
7. **Manual cases depend on environments that aren't booked yet:** real phones, the BO's Excel 2016 and the performance machine (Q-058).

## Questions raised

| Q | To | Blocks |
|---|---|---|
| Q-055 | Lead | Photo API cases and the check-order case TC-105: are photos part of `POST /assets`? Which photo route is correct? |
| Q-056 | Lead | Exact expected codes in 4 cases (see item 5 above) |
| Q-057 | Lead → Developer | Time-based cases (8 h session, 60 min idle, 15 min lock, nightly backup) and DB reset. Needed before TASK-007 is reviewed. |
| Q-058 | Lead → BO | Manual and PERF cases on Mon 14 Dec |

## Findings for other roles

- **BA (TB-005, Low):** US-013 AC1/AC2 distances are about 3 mm off the story's own test-point table. No outcome changes.
- **Lead (information):** NFR-007 says `SameSite=Lax` and `architecture.md` says `Strict`. TC-403 accepts either. You may want to align the two documents.

## Next steps for QA (after approval)

Write the `tools/qa/` scripts in the run order of `test-plan.md` §10: `api_permissions.py` and the auth cases first, ready for the TASK-007 review. Then the data generator `make_test_files.py`, then the E2E helpers when the Phase 02 screens are approved.
