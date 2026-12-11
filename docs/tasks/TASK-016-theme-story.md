# TASK-016: Add the light/dark theme requirement (US-052)

| Field | Value |
|---|---|
| Phase | 01 (change to approved requirements, BO request) |
| Assignee | business-analyst |
| Depends on | D-075 (BO, 2026-12-10) |
| Can run in parallel with | TASK-004 revision 5 (Designer) |
| Status | APPROVED by Lead; BO approval of revision 4 pending |
| Time spent | Started 2026-12-10 |

## Goal
Bring the approved requirements in line with the BO's new request for light and dark mode, and fix two gaps in the traceability matrix the Lead found.

## Approved inputs
- D-075 (theme rules), D-076 (primary action on the start side) in `docs/decisions/decision-log.md`
- `docs/01-business-analysis/` revision 3 (approved)
- Team board TB-015; skills `user-stories-ac`, `bilingual-rtl`

## Expected outputs
1. `user-stories.md`: new story **US-052 · Choose a light or dark theme** in **EP-10 Language and layout**, Priority **Must**, roles all + logged out. Given/When/Then ACs covering: default follows the device setting; System/Light/Dark switch in the account menu and on the login screen; choice saved on the device and kept after logout/login and reload; every screen and message readable in both themes (WCAG AA); the base map stays the same; status always shape + label in both themes; reduced-transparency fallback. Traces to the new FR.
2. `requirements-spec.md`: **FR-057** (theme switch) and a line in the relevant NFR (contrast in both themes). Revision 4 note at the top.
3. `traceability.md`:
   - rows for FR-057 → US-052 (TC column: "QA to add");
   - **add a "Build task" column** filled from `docs/03-engineering/plan.md` (TASK-006…014; US-052 → TASK-010);
   - set the Status column to `APPROVED` for rows approved in revision 3 (it still says DRAFT); FR-057 stays `DRAFT` until the BO approves revision 4.
4. Handoff `docs/handoffs/HO-016-ba-to-lead.md` (SUBMITTED) and a TB entry To: QA (write TCs for US-052) and To: Lead.

## Acceptance checklist
- [ ] US-052 follows the template (ID, epic, role, priority, Traces to, Decision, ACs in Given/When/Then, testable)
- [ ] FR-057 added; no other requirement text changed
- [ ] Traceability: Build task column complete for all rows; statuses corrected
- [ ] Arabic/English, RTL and mobile considered in the ACs
- [ ] Team board read and ACKed

## Review notes
Filled in by the Lead.
