# TASK-019: Phase 05 retest (DEF-001, DEF-002, D-088) and remaining P1 cases

| Field | Value |
|---|---|
| Phase | 05 |
| Assignee | qa-engineer (Haiku, D-082) |
| Depends on | HO-019b fixes (commit `9ffd9a2`), approved by Lead |
| Can run in parallel with | TASK-020 (Arabic install guide), TASK-021 (release package) |
| Status | APPROVED (Lead, 2026-12-13) |
| Time spent | agent ~34 min; Lead review + DEF-004 fix ~20 min |

## Goal
Close Phase 05: retest the two fixed defects, run the P1 cases that were NOT RUN or BLOCKED by them, and update the results so the Lead can ask the BO for Phase 05 acceptance.

## Inputs
`docs/05-testing/test-results.md`, `defect-log.md`, `test-cases.md`; `docs/handoffs/HO-017-qa-to-lead.md`, `HO-019b-dev-to-lead.md`; decision D-088 (boundary layers load only when a switch is turned on; failed boundary/basemap loads retry once after 2 s, then a non-blocking notice) and D-089. Existing script `tools/qa/retest_17.py` and partial evidence in `docs/05-testing/evidence/p05/` (`*retest*`). Earlier probe scripts in `tools/qa/`.

## Environment (Lead has checked it)
- Dev DB container `geoassets-db-1` is up on 127.0.0.1:5433. **Do not** touch any other container.
- Start the dev servers yourself, in the background, and stop only those PIDs at the end:
  - API: in `app/server`, set `PORT=3100`, run `npm start` (port 3000 is held by another program). Log to `docs/05-testing/evidence/p05/logs/api-3100-retest.log`.
  - Web: in `app/web`, set `API_TARGET=http://127.0.0.1:3100`, run `npm run dev` (port 5173). Log to `.../logs/web-5173-retest.log`.
  - Check `http://localhost:5173/` answers before you run tests.
- Python: `.venv/Scripts/python.exe` with `PYTHONIOENCODING=utf-8`.

## Known script problems (fix in `tools/qa/` only)
1. `retest_17.py` setup got 409 on a run where QA18 assets from an earlier run were still near the same points (nearby check). Make setup idempotent: use a per-run random offset for the coordinates (still inside the Eastern Province), or pass `confirm_nearby=true` for setup assets only.
2. On the next run TC-185 timed out waiting for `[data-test="map-page"] canvas` — the servers had been stopped. Re-check with the servers up before changing the locator.

## Steps
1. DEF-001 and DEF-002: execute each one's reproduction steps from `defect-log.md` **three times**; record PASS/FAIL per run.
2. TC-185 against D-088 (no request to the BO map host while all four switches are off; a request after one switch is turned on). Update the TC's expected result note if it was written before D-088.
3. The 6 P1 cases that are NOT RUN and the P1 cases BLOCKED by DEF-001/DEF-002: run them (AR 375 and EN 1366 where the TC says so).
4. Regression: `npm test` in `app/` and the smoke scripts `smoke_012` and `smoke_014a` once.
5. Remove the test assets you created (soft delete through the API, as the script does).

## Outputs
- `docs/05-testing/defect-log.md`: DEF-001, DEF-002 → `CLOSED` (or `REOPENED` with evidence). DEF-003 stays `OPEN – BO data`.
- `docs/05-testing/test-results.md`: updated summary table (totals by priority) and per-TC rows; new section "Retest 2026-12-13".
- `docs/handoffs/HO-017-qa-to-lead.md`: add a "Retest" section; status `SUBMITTED`.
- Team board entry `To: Lead` with the result in two lines.
- Evidence (JSON + screenshots + logs) under `docs/05-testing/evidence/p05/`.

## Rules
Do not edit app code (if a defect is still there, log it and stop that case). Test credentials only from git-ignored `app/.env`. Commit nothing. Stop only the processes you started.

## Acceptance checklist
- [ ] DEF-001 and DEF-002 each retested 3 times with evidence.
- [ ] TC-185 run against D-088.
- [ ] No P1 case left NOT RUN without a stated reason; P1 FAIL = 0 or a defect logged.
- [ ] Test totals in `test-results.md` add up (PASS + PARTIAL + FAIL + BLOCKED + NOT RUN = 470).
- [ ] Servers you started are stopped; test assets removed.
