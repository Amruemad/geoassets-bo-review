# TASK-017: Phase 05 test execution

| Field | Value |
|---|---|
| Phase | 05 |
| Assignee | qa-engineer (Haiku, D-082) |
| Depends on | Phase 04 complete (2026-12-12) |
| Can run in parallel with | TASK-018 (user guide) |
| Status | IN PROGRESS |
| Time spent | start 2026-12-12 |

## Goal
Run the approved test cases against the built app, log defects, and report results so the Lead can bring Phase 05 to the BO.

## Inputs
`docs/05-testing/test-plan.md`, `test-cases.md` (TC-001…TC-470); the app in `app/` (run as `app/README.md` says: API + web dev servers against the dev DB, or the server suite); existing automated evidence: `npm test` (929 tests), smoke scripts `tools/qa/smoke_010.py`, `smoke_011.py`, `smoke_012.py`, `smoke_014a.py`; handoffs HO-006…HO-014b (what each task tested); the 36-route permission matrix.

## Method (keep it efficient)
1. Run `npm test` and every smoke script; record results.
2. Map each TC to evidence: (a) covered by a passing automated test or smoke check → PASS with the reference; (b) not covered → execute it yourself with a short Playwright script in `tools/qa/` (P1 first, then P2; P3 only if time remains) → PASS / FAIL; (c) cannot run here (real phone, Excel 2016 on Windows, BO's machine) → BLOCKED with reason.
3. Performance (NFR-006): 10k seed (`npm run seed:10k`, then `seed:10k:remove` when done) — list ≤ 2 s, map ≤ 3 s, on an idle machine.
4. Log each failure in `docs/05-testing/defect-log.md`: DEF-NNN, TC, steps, expected, actual, severity (Critical/Major/Minor), evidence path.

## Rules
Start/stop only processes you start (by PID). Test credentials only in git-ignored `app/.env`. Install nothing system-wide. Do not edit app code. Commit nothing.

## Outputs
- `docs/05-testing/test-results.md`: summary table (by priority and epic: pass/fail/blocked), per-TC status with evidence, NFR-006 timings.
- `docs/05-testing/defect-log.md`.
- Evidence under `docs/05-testing/evidence/p05/`.
- Handoff `docs/handoffs/HO-017-qa-to-lead.md` (SUBMITTED); TB entry To: Developer and Lead listing the defects.

## Acceptance checklist
- [ ] Every TC has a status with evidence or a reason.
- [ ] All P1 TCs executed or blocked with reason.
- [ ] Defects reproducible from the log.
- [ ] AR 375 / AR desktop / EN desktop covered; permission matrix covered.
