# TASK-001: Requirements specification, user stories, glossary, traceability

| Field | Value |
|---|---|
| Phase | 01 |
| Assignee | business-analyst |
| Depends on | none |
| Can run in parallel with | TASK-002 (Designer drafts), TASK-003 (QA review of the draft) |
| Status | APPROVED (Lead), awaiting BO gate |
| Time spent | 2026-12-10 16:11 → ~18:30 (draft ~14 min agent time + revision ~11 min; Lead review ~40 min) |

## Goal
Turn the BO's brief and decisions D-001…D-031 into a complete, testable Phase 01 specification organised as **Epics → User Stories → Subtasks**. A developer and a tester must be able to act on it without asking anyone.

## Approved inputs
- `docs/00-inputs/business-requirements.md` (the brief, verbatim Arabic) and `docs/00-inputs/assignment.md`
- `docs/decisions/decision-log.md` D-001 … D-031. **These override the brief where they differ** (e.g. 3 roles, not 2).
- `docs/questions/open-questions.md`. Everything except Q-016 (map server, deferred) is answered.
- Skills: read these files **before you start**: `.claude/skills/user-stories-ac/SKILL.md`, `.claude/skills/role-permissions/SKILL.md`, `.claude/skills/bilingual-rtl/SKILL.md`, `.claude/skills/geo-postgis/SKILL.md`.

## Expected outputs (`docs/01-business-analysis/`)
1. `requirements-spec.md`: purpose and scope; roles and the permission matrix; FR-NNN; NFR-NNN (bilingual/RTL, mobile, performance for 50 users and 10,000 assets, security and data protection, Excel 2016, local deployment); BR-NNN (business rules with their numbers: 10 m default, 1–3 photos, KSA-only, exact-duplicate rule, etc.); out of scope / future; assumptions.
2. `user-stories.md`: epics EP-NN, stories US-NNN with Given/When/Then AC, MoSCoW, roles, and Traces-to; subtasks ST-NNN per story.
3. `glossary.md`: Arabic/English terms, starting from the seed in `bilingual-rtl`.
4. `traceability.md`: requirement → source (brief section or D-NNN) → stories → TC column left empty for QA.
5. Handoff note `docs/handoffs/HO-001-ba-to-lead.md` (status SUBMITTED), including your **quality gate result** from `user-stories-ac`.

## Scope guidance from the Lead
- Expected epics (adjust if justified): Authentication & users · Asset registration & editing (incl. photos, nearby warning, KSA check) · Asset list, search & filter · Interactive map · Categories · Dashboard · CSV import & Excel template · Geofencing · Asset history & deleted assets · Language & layout (AR/EN).
- Authentication: decide the minimum (username + password login, logout, admin-created accounts, admin resets passwords). No self-registration, no SSO, no email flows, unless the brief or a decision asks for them. Anything beyond that is an `ASSUMPTION` row for the BO.
- The asset fields come from the brief: number, name, category, status, location, photo(s), notes, registration date. Do not add fields; propose any extra in "Future".
- Map server (Q-016) is deferred. Write the stories against "district and municipality boundary layers", without naming a product.
- The deadline is **Tuesday 2026-12-15** (D-022). Keep Musts to what the brief and the decisions require. Size stories at ≤ 1 day of build.

## Acceptance checklist (Lead reviews against this)
- [ ] Every brief item and every decision D-002…D-031 is covered by at least one FR/BR and one story (checked in `traceability.md`)
- [ ] All 3 roles covered; every data-changing story has a permission AC (Viewer, and Data Entry where denied)
- [ ] Boundary values tested both sides in AC (10 m, 1/3 photos, KSA border, district border)
- [ ] No vague words; AC use concrete values; IDs consistent
- [ ] Bilingual and RTL considered (Arabic-Indic digits, Hijri + Gregorian, AR/EN category names)
- [ ] Mobile considered (field registration on a phone)
- [ ] Permissions considered (server-side, history and deleted assets are admin-only, geofencing for Data Entry only)
- [ ] Traceable to requirements / stories; no invented rules (unknowns marked `ASSUMPTION` and added to open-questions)
- [ ] Quality gate run and the result is in the handoff

## Review notes
Filled in by the Lead.
