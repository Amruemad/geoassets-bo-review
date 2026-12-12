# TASK-025: Requirements revision 5 for release 1.1.0 (CR-01…CR-06, DEF-005)

| Field | Value |
|---|---|
| Phase | 01 (revision after release; BO already signed off the behaviour, D-094) |
| Assignee | business-analyst |
| Depends on | TASK-022 (APPROVED, BO signed off 1.1.0) |
| Can run in parallel with | TASK-026 (Designer), TASK-027 (QA) |
| Status | APPROVED (Lead, 2026-12-15) |
| Time spent | |

## Goal
Bring the Phase 01 documents up to the behaviour the BO asked for and signed off in release 1.1.0, so requirements, stories and traceability match the built app. Describe what is built; invent nothing.

## Approved inputs (read all before writing)
- Decisions **D-091, D-092, D-093, D-094, D-095** in `docs/decisions/decision-log.md` (the change requests and the Lead's design rules).
- `docs/tasks/TASK-022-cr-map-login-dashboard.md` (the CR brief) and `docs/06-release/release-notes.md` (1.1.0 section).
- `docs/06-release/user-guide-en.md` sections Find an asset, Filters, Open an asset from the map, Dashboard (they describe the built behaviour).
- New and changed UI texts: `docs/tasks/inputs/TASK-025-i18n-diff-1.0.0-to-1.1.0.diff` (the exact AR/EN strings).
- Screenshots: `docs/04-implementation/evidence/task-022/*.png`.
- Change requests as numbered on GitHub: CR-01 filter button opens a filter panel on the map (not the list); CR-02 status chips inside the panel, the button toggles it closed; CR-03 anchored popup with the asset's properties on a marker click; CR-04 split-screen login; CR-05 ArcGIS-style dashboard with status donut; CR-06 (D-093) no clustering from 1:50,000 inward, a click on a cluster or on stacked markers lists all those assets in the popup, each opens its card with "Back to the list". DEF-005: a click on a marker on the map must open its popup.

## IDs to use (fixed by the Lead so QA can work in parallel)
- **Amend** (keep the ID, rewrite the text, mark "(rev 5, CR-0x)"): FR-026 (clustering only below 1:50,000), FR-028 (popup fields and actions; opens from a marker click and from the list), FR-035 (dashboard content).
- **New:** FR-058 map filter panel (CR-01, CR-02); FR-059 login page layout (CR-04); FR-060 cluster and stacked-marker list popup (CR-06).
- **Stories:** amend US-001 (login layout AC), US-024 (clustering scale, cluster list), US-025 (popup fields, marker click, Back to the list), US-026 (filter panel), US-032 (dashboard). Add new ACs numbered after the existing ones, each ending with "(rev 5, CR-0x)". No new stories.
- QA will use test cases **TC-471 to TC-520** for these; in traceability, put "TC-471–520 (release 1.1.0, see test-cases.md)" for the new and amended rows; QA refines it.

## Expected outputs
- `docs/01-business-analysis/requirements-spec.md`: revision 5 (header Revision/Status/Sources), amended FR-026, FR-028, FR-035, new FR-058…FR-060 in the right sections.
- `docs/01-business-analysis/user-stories.md`: revision 5 header, amended stories as above.
- `docs/01-business-analysis/traceability.md`: revision 5 header; rows for FR-058…060 and the amended rows (Stories, Build task `TASK-022`, Test cases); section 6 story → requirement check still true.
- `docs/06-release/glossary-additions.md`: a "Revision 6 (release 1.1.0)" section listing every new or changed message/label key from the diff with its AR and EN text, exactly as in the diff.
- Handoff `docs/handoffs/HO-025-ba-to-lead.md` (status SUBMITTED) and a team-board entry `To: Lead, QA`.

## Acceptance checklist (Lead reviews against this)
- [ ] Every CR-01…CR-06 and DEF-005 traces to at least one FR and one story AC
- [ ] Text matches the built behaviour (guides, screenshots, diff); nothing invented, no numbers changed
- [ ] Given/When/Then ACs, testable, with message keys from the diff
- [ ] Revision headers updated in all three files; status "Revision 5 DRAFT — behaviour signed off by the BO in D-094"
- [ ] Bilingual and RTL considered (AR and EN strings both cited)
- [ ] Mobile considered (phone bottom sheet keeps the same fields and list)
- [ ] Permissions considered (Edit in the popup only when the server allows; dashboard admin only)
- [ ] No edits to files owned by other roles

## Rules
Read `docs/team/team-board.md` entries for BA or All before starting and before submitting. Do not change any app code. Questions go to `docs/questions/open-questions.md` with a suggested default; do not guess silently.

## Review notes
Filled in by the Lead.
