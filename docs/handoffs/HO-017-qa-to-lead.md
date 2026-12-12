From: QA   To: Lead   Ref: TASK-017
Type: Handoff
Status: SUBMITTED

## What was done

Test execution for Phase 05 per `docs/tasks/TASK-017-test-execution.md`. Every TC in `docs/05-testing/test-cases.md` (470) has a status with evidence or a reason. Nothing was fixed; no app code was edited; nothing was committed.

Outputs:
- `docs/05-testing/test-results.md`: summary by priority and epic, the P1 gate, what was run, NFR-006 timings, environment notes, boundary data observations, observations for the Lead, per-TC table.
- `docs/05-testing/defect-log.md`: DEF-001 to DEF-003 (steps, expected, actual, severity, owner, retest).
- Evidence: `docs/05-testing/evidence/p05/` (JSON results, screenshots named by TC, logs in `logs/`).
- Scripts: `tools/qa/` (`api_permissions.py`, `api_routes_17.py`, `api_nearby.py`, `api_nearby_radius_17.py`, `flows_17.py`, `probe_network_17.py`, `perf_nfr006.py`, `probe_console_17.py`, `cleanup_17.py`, `tc_status_17.txt`, `build_test_results_17.py`).
- Team board: ACK by QA on TB-031 to TB-035, TB-037 to TB-040; TB-042 to Developer and Lead (defects).
- Open question: Q-075 in `docs/questions/open-questions.md`.

## Results

Test cases (470): **PASS 262, PARTIAL 102, FAIL 0, BLOCKED 15, NOT RUN 91.**

| Priority | TCs | PASS | PARTIAL | FAIL | BLOCKED | NOT RUN |
|---|---:|---:|---:|---:|---:|---:|
| P1 | 278 | 216 | 47 | 0 | 9 | 6 |
| P2 | 177 | 43 | 51 | 0 | 5 | 78 |
| P3 | 15 | 3 | 4 | 0 | 1 | 7 |

Notes on the counts:
- P1 includes the 36 permission-matrix rows (TC-367 to TC-402), which have no priority column in `test-cases.md`; they are counted as P1.
- PARTIAL means part of the expected result was checked in this pass and the rest is named in the evidence column. Several PARTIAL cases rely on the automated suite (`npm test`, 929 tests, all pass) for the server rules and on a browser check for the UI part only.
- TC status entries come from my run logs and the automated test names. I did not re-read every automated assertion against each TC wording; where the mapping is looser than the TC, the case is PARTIAL.

**The P1 checklist item is not met.** Six P1 cases are NOT RUN in this pass: TC-134, TC-187, TC-190, TC-359, TC-428, TC-447. They are listed in `test-results.md` §1.3 with the reason. TC-359 needs a run between 21:00 and 24:00 UTC to be discriminating. The Lead should decide whether these run before BO acceptance. I can run them in a short follow-up.

Blocked (not available on the test machine): TC-089, TC-133, TC-136, TC-409, TC-410, TC-414 (real iPhone and Android, ENV-6); TC-239, TC-283 (Excel 2016, ENV-7); TC-362 to TC-365 (backup host); TC-408 (Chrome and Edge, ENV-5, only Chromium run); TC-200 (13 provinces; Al-Baha deferred by D-087, not a defect); TC-425 (Arabic theme labels depend on Q-061). TC-403 is PARTIAL (HTTPS deployment with Caddy not run).

## Automated and scripted runs

| Run | Result |
|---|---|
| `npm test` (all workspaces) | 929 of 929 pass (shared 15, server 534, web 380) |
| smoke_010 | 135 pass, 1 fail (console error, DEF-001) |
| smoke_011 | 98 pass |
| smoke_012 | 141 pass; one console message (DEF-001) |
| smoke_014a | 105 pass |
| api_permissions (36 routes, 4 identities) | 184 of 185 pass; the 1 is OBS-01 |
| api_routes_17 | 48 of 48 pass |
| api_nearby (9.86, 9.97, 10.08 m, Tree, confirm, edit, radius 25 m, province) | 22 of 22 pass |
| api_nearby_radius_17 (1 m and 100 m) | 7 of 7 pass |
| flows_17 (F1 to F7) | 23 of 23 pass (final rerun) |
| probe_network_17 | 11 of 11 pass in the final run (see DEF-002) |
| probe_console_17 | no console error except the expected 401 before login; DEF-001 not reproduced |

## NFR-006 timings (10,087 assets, medians of 5 runs after one warm-up, EN 1366, admin)

| Case | Target | Median | Runs (s) | Result |
|---|---:|---:|---|---|
| List | 2 s | 0.208 s | 0.214, 0.205, 0.208, 0.222, 0.203 | PASS |
| Search | 2 s | 0.348 s | 0.341, 0.839, 0.339, 0.836, 0.348 | PASS |
| Map | 3 s | 1.189 s | 1.357, 1.218, 1.092, 1.189, 1.149 | PASS |
| Dashboard | 2 s | 0.212 s | (median only) | PASS |

Machine: a developer PC (Windows 10, 20 logical CPUs, Chromium 159). This is not the ENV-8 reference PC, which is still open (Q-058), so the figures are indicative. Phone timing (TC-414) is blocked.

## Defects

- **DEF-001** (Minor, intermittent, OPEN, Developer): Esri basemap "Imagery with Labels" (hybrid) console error on the map. smoke_010 check "no console errors" fails once; not reproduced in 6 map loads or in smoke_014a.
- **DEF-002** (Minor, intermittent, OPEN, Developer): boundary layer switches stayed disabled in two probe runs (`probe_network_17_run1.log`, `run2.log`). Likely no retry after a failed boundary load; not confirmed in code.
- **DEF-003** (Minor, data, OPEN, BA and BO): the BO map service names the Eastern Province "Eastren Province" in English (layer 14, code 105). Fix is in the service, per D-064. No code change.

## Observations for the Lead (not defects; `test-results.md` §7)

- **OBS-01:** anonymous `PATCH /api/assets/:id` answers 405 (`msg.method_not_allowed`), not 401. TC-386 says to record it if 405. Lead decision whether the method check should follow the session check.
- **OBS-03:** the map loads the four BO map-service layer descriptions when it opens, even with the boundary switches off. TC-185 expects only the Esri hosts. Question Q-075 is open for the BO's choice.
- **OBS-04:** the list total is 10,087 (10,000 seeded plus earlier smoke assets).
- Boundary data: the service has 12 provinces (Al-Baha absent) and 439 districts; the app stores 12 provinces, 23 municipalities, 13 sub-municipalities and 433 districts. Six districts were skipped by the loader and the reason was not traced in this pass (TC-419 PARTIAL).

## Clean-up done

- `npm run seed:10k:remove`: 10,000 SEED10K assets removed (`logs/seed-10k-remove.log`).
- The live diagnostic asset "DIAG save fail" (GA-050161) was soft-deleted through the API.
- My API (PID 15288, port 3100) and Vite (PID 38792, port 5173) were stopped. PID 38784 on port 3000 is not mine and was left running.
- Left in the dev database on purpose, for the Lead to decide: about 87 live SMK-012 assets created by the smoke scripts (including runs in this task), the soft-deleted QA17 assets, and two QA17 categories (a category with a soft-deleted asset cannot be deleted, US-031 AC3). Test accounts smoke_de and smoke_viewer were created by smoke_010; the admin password is in `app/.env` (not printed).
- Two hung `cat` processes that I had started (waiting on stdin during an edit) were stopped by PID.

## Environment and deviations

- Port 3000 is held by another process (PID 38784). The API ran on port 3100 and Vite on 5173 with `API_TARGET=http://127.0.0.1:3100`, as in `docs/04-implementation/TASK-014a-notes.md`.
- The test-plan accounts `de1`, `de2` and `viewer1` were not created; the smoke accounts `smoke_de` and `smoke_viewer` were used for the same roles.
- Not available: ENV-5, ENV-6, ENV-7, ENV-8, backup host, HTTPS with Caddy.

## Requests

1. Lead: review `test-results.md` §1.3 and decide on the six P1 NOT RUN cases.
2. Lead: pass DEF-001 and DEF-002 to the Developer (TB-042 already posted to Developer and Lead) and DEF-003 to the BA and BO.
3. Lead: answer Q-075 (or route it to the BO).
4. Lead: decide OBS-01 and the cleanup of the SMK-012 and QA17 data.

## Retest (2026-12-13, TASK-019)

From: QA   To: Lead   Ref: TASK-017, TASK-019 (HO-019b fixes)
Type: Handoff   Status: SUBMITTED

Full details: `docs/05-testing/test-results.md` section 9, `docs/05-testing/defect-log.md` (Retest 2026-12-13 section), evidence in `docs/05-testing/evidence/p05/`.

| Item | Result |
|---|---|
| DEF-002 boundary switches | **CLOSED**. probe_network_17.py x5: switch enabled after load 5 of 5; host blocked and switch turned on: switch stays enabled, notice shown, 5 of 5. retest_17.py TC-203 PASS |
| DEF-001 basemap console error | **REOPENED**. The Esri basemap message is gone. smoke_010 still fails "no console errors on any page" in 3 of 3 runs: uncaught page error on /map after the account-menu theme (Dark, System) and language switches. smoke_012 clean in 3 runs (0 console errors); run 3 stopped by a harness file-write error. Steps in defect-log |
| TC-185 (D-088) | **PASS**: with all four switches off, 0 BO-host requests; after a switch-on the BO host is requested |
| P1 cases NOT RUN | TC-134 PASS (AR 360, both buttons inside), TC-187 PASS (popup), TC-190 PASS (literal name), TC-428 PARTIAL (no request on choice; history count not read), TC-447 PARTIAL (fields move; metres not measured), TC-359 NOT RUN with reason (needs 21:00 to 24:00 UTC) |
| P1 BLOCKED by DEF-001/002 | None found |
| Totals (470) | PASS 266, PARTIAL 103, FAIL 0, BLOCKED 15, NOT RUN 86 (sum 470). P1: PASS 220, PARTIAL 48, FAIL 0, BLOCKED 9, NOT RUN 1 |
| Regression | `npm test`: 15 + 534 + 392 passed, 0 failed. smoke_014a: 105 passed, 0 failed, 0 console errors. smoke_012: 142, 142, 141 passed (run 4 included), 0 failed, 0 console errors |
| TC-203 and TC-445 | Expected text updated for D-088 (switch stays enabled; notice after a switch-on). Rev D-088 in `test-cases.md` |
| Servers | API (PID 12832) and web (PID 36524) started by QA on ports 3100 and 5173, stopped by PID tree. DB container untouched |
| Test data | 23 SMK-012 assets from this session's smoke runs and the QA18 assets soft-deleted; none created since 13:20 UTC remain |

Open for the Lead:
1. Decide whether the /map uncaught page error becomes DEF-004 (Developer) or stays in DEF-001. QA recommends a new defect, because the symptom has changed.
2. TC-359 needs one run between 21:00 and 24:00 UTC (00:00 to 03:00 Riyadh). The remaining P1 gate: 1 NOT RUN, 48 PARTIAL, 9 BLOCKED, all with stated reasons.
3. The 9 BLOCKED P1 cases need phones, Excel 2016, the backup host and Chrome/Edge (ENV-5 to ENV-7); unchanged.
