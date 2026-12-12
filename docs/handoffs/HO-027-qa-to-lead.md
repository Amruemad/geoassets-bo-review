# HO-027: QA test cases and test run for release 1.1.0 (TASK-027)

From: QA Engineer   To: Lead   Ref: TASK-027   Type: Handoff   Status: SUBMITTED

## What was delivered
- Test cases: `docs/05-testing/test-cases.md`, new section "Release 1.1.0 (CR-01…CR-06, DEF-005)", **TC-471…TC-518 (48 cases)**; Counts section updated (total 518).
- Script: `tools/qa/release_110.py` (uses the helpers of `tools/qa/smoke_012.py`). Run 4 is the result of record: PASS 43, PARTIAL 3, FAIL 0, NOT RUN 2.
- Results: `docs/05-testing/test-results.md` section 10 (per-case table, totals, overall 518 cases: PASS 309, PARTIAL 106, FAIL 0, BLOCKED 15, NOT RUN 88).
- Evidence: `docs/05-testing/evidence/p05/release-110/` (53 screenshots named `TC-4xx-<lang>-<width>[-dark][-tag].png`, `release-110-run.log`, `release-110-results.json`).
- Q-074 answered in `docs/questions/open-questions.md` (ANSWERED): the build matches the guide, with one gap for the BA (the guide does not name the phone More button).
- No new defects: `defect-log.md` unchanged (DEF-006 not used).
- Nothing committed. No server started or stopped by QA. QA110 data only (8 assets, 3 users, 1 category; one asset soft-deleted). Passwords not printed. `evidence/p04` unchanged.

## Traceability
Every CR-01…CR-06 and DEF-005 has at least one case: CR-01 TC-471…474, 509; CR-02 TC-475…477; CR-03 TC-479…487, 510; DEF-005 TC-488; CR-06 TC-489…492; CR-04 TC-493…498; CR-05 TC-499…507, 518; Q-074 TC-514…516; CR-05 empty state TC-508 (NOT RUN). Permissions: TC-483 (admin Edit), TC-484 (Data Entry in and out of the geofence, API 403), TC-485 (Viewer), TC-505 (dashboard admin only), TC-511 (Viewer map). Phone: TC-478, 480, 491, 495, 506, 512, 514. AR 375, AR 1366 dark, EN 1366 (and EN 820 for the login tablet layout) are in the variants column.

## Results by item
| Item | Result |
|---|---|
| CR-01 filter button, panel, count, focus | PASS (TC-471…474, 478, 509, 512, 513 PARTIAL) |
| CR-02 chips inside panel, multi-select, shared | PASS (TC-475…477) |
| CR-03 popup fields, actions, Edit by role, name as text, RTL | PASS (TC-479…486, 510); TC-487 PARTIAL (pan follow by eye) |
| DEF-005 marker click at 1:50,000 or closer | PASS (TC-488) |
| CR-06 cluster list, card, Back, Esc, phone sheet | PASS (TC-489…491); TC-492 PARTIAL (cluster rings by eye) |
| CR-04 login layouts, no asset data, Esri credit, login still works | PASS (TC-493…498) |
| CR-05 dashboard figures, donut, drill-down, admin only, phone, API | PASS (TC-499…507); TC-508 NOT RUN |
| TB-049 item 9 and 10 (monthly links, phone labels) | PASS (TC-518) |
| Q-074 navigation and map control names | PASS (TC-514…516) |
| NFR-006 with 10,000 assets | NOT RUN (TC-517; outside the QA110 scope) |

## Points for the Lead
1. **Map and list status choice differ** (observation, not a defect): the map panel is multi-select; a chip on the list replaces the choice. The shared store works (TC-477 checks the behaviour as built). Decide whether the list should be multi-select too.
2. **Gaps I could not close in this run:** TB-049 items 6 and 8 (popup flip and mirrored chevrons) have no dedicated case; TC-510 covers the popup direction and LTR coordinates only. TC-508 (0 assets) and TC-517 (10,000 assets) need a fresh database and the seed.
3. **Arabic coordinates:** Arabic-Indic digits in the popup (TC-510), consistent with your ruling on TB-049 item 3.
4. **Requirement IDs:** FR-058, FR-059, FR-060 are DRAFT (rev 5, TASK-025). The case section cites them as provisional. The traceability rows say "TC-471–520"; the range is **TC-471–518**. Sent to BA on the team board (TB-050).
5. **Harness:** the first three runs were discarded (a driver crash, harness faults on the phone sheet and the legend, and a hot-reload break). Run 4 is on the stable build after the Lead's TB-049 fixes and the CR-07 API restart. The list of faults is in test-results section 10.3.

## Evidence and reproduction
`.venv/Scripts/python.exe tools/qa/release_110.py` from the repo root with `PYTHONIOENCODING=utf-8`; about 9 minutes on the dev PC. The script creates the QA110 data if missing and reuses it otherwise.
