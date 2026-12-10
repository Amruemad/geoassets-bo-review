# TASK-003: Testability review of the Phase 01 requirements

| Field | Value |
|---|---|
| Phase | 01 |
| Assignee | qa-engineer |
| Depends on | TASK-001 first draft (SUBMITTED) |
| Can run in parallel with | TASK-002 |
| Status | APPROVED |
| Time spent | ~7 min agent time; Lead review ~15 min |

## Goal
Make sure every requirement and acceptance criterion can be tested objectively before the BO approves Phase 01, and that test coverage of the risky areas is planned from the start.

## Approved inputs
- `docs/01-business-analysis/requirements-spec.md`, `user-stories.md`, `glossary.md`, `traceability.md` (TASK-001 draft)
- `docs/decisions/decision-log.md` D-001…D-031
- Skills: read these files **before you start**: `.claude/skills/user-stories-ac/SKILL.md` (quality gate), `.claude/skills/role-permissions/SKILL.md`, `.claude/skills/geo-postgis/SKILL.md`, `.claude/skills/bilingual-rtl/SKILL.md` (their test tables are the minimum coverage)

## Expected outputs
1. `docs/05-testing/testability-review.md`:
   - A table of **every AC or requirement that can't be tested as written**: ID · problem · suggested rewrite · severity (High/Med/Low).
   - **Coverage gaps:** cases from the skills' test tables and checklists that no AC covers yet (e.g. a point on the KSA border, Arabic-Indic digits typed into coordinates, Viewer calling the API directly).
   - NFRs without a measurable target (performance, mobile, security).
   - A verdict: **Ready / Not ready** for BO approval, from a testing point of view.
2. Handoff note `docs/handoffs/HO-003-qa-to-lead.md` (status SUBMITTED).

Do **not** edit the BA's files. The Lead relays your findings to the BA.

## Acceptance checklist (Lead reviews against this)
- [ ] Every story reviewed (state how many were checked)
- [ ] Each finding is concrete, with a suggested rewrite
- [ ] Coverage checked against the 4 project skills' test tables
- [ ] Bilingual and RTL considered
- [ ] Mobile considered
- [ ] Permissions considered (UI and direct API, all 3 roles)
- [ ] Verdict given

## Review notes
Filled in by the Lead.
