# TASK-015: Test plan and test cases from the approved stories

| Field | Value |
|---|---|
| Phase | 05 (written early, in parallel with Phases 02–04, as `CLAUDE.md` plans) |
| Assignee | qa-engineer |
| Depends on | Phase 01 approved (yes). Steps that depend on screen details stay interaction-neutral until Phase 02 is approved |
| Can run in parallel with | TASK-004 (Designer) |
| Status | APPROVED |
| Time spent | ≈ 12 min agent time; Lead review ≈ 10 min |

## Goal
Have every approved acceptance criterion covered by a written test case before the build starts, so that each Phase 04 task can be checked as soon as it lands and Phase 05 is only execution.

## Approved inputs
- `docs/01-business-analysis/` (approved, revision 3): stories, spec, glossary, traceability
- `docs/03-engineering/architecture.md` (status codes in section 6, check order in section 7) and `plan.md` (task order). These are submitted, not yet approved; note any test that depends on them.
- `docs/05-testing/testability-review.md` (your TASK-003 review)
- Decisions D-001…D-068; team board `docs/team/team-board.md` (read entries To: QA or All, and ACK them)
- Skills: `webapp-testing`, `user-stories-ac`, `role-permissions`, `geo-postgis`, `bilingual-rtl`

## Expected outputs (`docs/05-testing/`)
1. `test-plan.md`: scope, levels (API by the Developer's tests vs end-to-end by QA), environments (AR 375 px / AR 1366 px / EN 1366 px; the BO's Excel 2016; one iPhone and one Android over office HTTPS), test data (users, points from the stories, 10,000-asset seed), entry and exit criteria, defect severity scale, and the order of test runs that matches the build plan (TASK-007…TASK-014).
2. `test-cases.md`: TC-NNN per acceptance criterion (one or more), grouped by epic, each with: story/AC, role, preconditions and data, steps, expected result, level (API / E2E / manual), and a priority. Include the permission matrix as API cases for every route in `architecture.md` section 6.
3. `docs/01-business-analysis/traceability.md`: fill the TC column only (don't change other columns). This is the one allowed edit to a BA file; post a TB entry To: BA when done.
4. Handoff `docs/handoffs/HO-015-qa-to-lead.md` (SUBMITTED): counts per epic, any AC you couldn't cover and why.

## Acceptance checklist (Lead reviews against this)
- [ ] Every Must story has at least one TC per AC; Should/Could covered too
- [ ] Permission matrix covered through the API for all 3 roles + logged out
- [ ] The skills' test tables (geo-postgis, role-permissions, bilingual-rtl) are all covered
- [ ] Bilingual and RTL considered (every screen in the 3 views)
- [ ] Mobile considered (field flow on a phone, GPS, camera)
- [ ] Traceability TC column complete
- [ ] Team board read and ACKed

## Review notes
Filled in by the Lead.
