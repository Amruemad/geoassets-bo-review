---
name: user-stories-ac
description: How GeoAssets writes and checks requirements. Covers Epics → User Stories → Subtasks, IDs, Given/When/Then acceptance criteria, MoSCoW priority, traceability, GitHub labels, and a requirements quality gate. Use when writing or reviewing requirements, user stories or acceptance criteria, when turning stories into test cases, or when creating GitHub issues from them.
---

# GeoAssets — User stories and acceptance criteria

Decisions: D-011 (Epics → Stories → Subtasks, tracked in GitHub), D-023 (labels and milestones).
The quality gate and MoSCoW steps are adapted from 45ck/business-analysis-skills (MIT), `requirements-quality-check` and `moscow-prioritisation`.

## Structure and IDs

| Level | ID | Contains | GitHub |
|---|---|---|---|
| Epic | `EP-NN` | One feature area, e.g. Asset registration, Map, Categories, Dashboard, Users | Issue labelled `type:epic` + `phase:NN` |
| User story | `US-NNN` | One user-visible behavior that can be delivered on its own | Issue labelled `type:story` + `role:*` + `priority:*`, linked to its epic |
| Subtask | `ST-NNN` | One technical or design step of a story, about half a day of work or less | Task list in the story issue, or a `type:subtask` issue |
| Requirement | `FR-NNN`, `NFR-NNN`, `BR-NNN` | The specification text a story satisfies | In `requirements-spec.md` |
| Test case | `TC-NNN` | Written by QA, one or more per acceptance criterion | In `test-cases.md` |

IDs are never reused or renumbered. A dropped item is marked `WITHDRAWN`.

## Story template

```markdown
### US-012 · Warn about a nearby asset of the same category
Epic: EP-02 Asset registration · Role: data_entry, admin · Priority: Must
Traces to: FR-014, BR-003 · Decision: D-002

**As a** System Administrator
**I want** to be warned when I place an asset close to an existing asset of the same category
**So that** the same asset isn't registered twice

**Acceptance criteria**
- AC1 — Given a "Street light" asset exists at point P and the category's distance is 10 m,
  When I place a new "Street light" 6 m from P and save,
  Then I see a warning listing the existing asset (number, name, distance in metres)
  And I can choose "Save anyway" or "Cancel".
- AC2 — Given the same setup, When I place it 11 m from P, Then it saves with no warning.
- AC3 — Given a "Tree" asset 3 m from P, When I save a "Street light" at P, Then there is no warning (different category).
- AC4 — Given I choose "Save anyway", Then the asset is saved and the history records that I confirmed the warning.
- AC5 (permission) — Given I am a Viewer, Then I can't reach the add-asset screen, and the API returns 403.

**Subtasks**: ST-031 nearby query + tests · ST-032 warning dialog AR/EN · ST-033 audit flag
```

## Rules for acceptance criteria

- Write them as Given / When / Then with **concrete values**: numbers, category names, roles. Never use vague words such as "fast", "easy", "user-friendly", "appropriate" or "etc.".
- Cover the **happy path, at least one failure or edge case, and the permission case** for any story that changes data. Use the `role-permissions` skill.
- Boundaries are tested on both sides: inside, exactly at the limit, and outside. Examples: the 10 m distance, 1 to 3 photos, file size limits.
- If a story has a screen, add one AC saying it works in Arabic RTL and English LTR at phone width. Point to the `bilingual-rtl` checklist instead of repeating it.
- Each AC must be checkable by QA without asking anyone anything.

## Priority (MoSCoW)

- **Must**: in the brief, or decided by the BO in the decision log. The product fails without it.
- **Should**: valuable, but v1 works without it.
- **Could**: nice to have, and only if time allows. The deadline is 2026-12-15 (D-022).
- **Won't (this release)**: written down explicitly in "Out of scope", so it's visible.

Give a one-line reason for every Should and Could. When unsure, pick the lower priority and raise a question.

## Traceability

`traceability.md` has one row per requirement:

| Requirement | Source (brief section / D-NNN) | Stories | Test cases (QA) | Status |
|---|---|---|---|---|

Every FR must have at least one story, every story at least one FR, and every Must story at least one TC by the end of Phase 05.

## Quality gate (run before submitting, and during the Lead's review)

Check the whole set and report the result as a table of **issue · severity (High/Med/Low) · fix**:

1. **Clear:** no vague words, pronouns refer to something definite, terms match `glossary.md`.
2. **Testable:** every AC has an observable result, and QA could write a TC from it.
3. **Complete:** every role and screen in scope is covered, including error, empty and permission cases. Nothing in the brief or the decision log is missing.
4. **Consistent:** no contradictions with each other or with the decision log, and the same names and numbers are used everywhere.
5. **Feasible and small:** each story fits in about one day of build work. Split it if not.
6. **Traceable:** IDs are linked both ways; anything not traceable is marked `ASSUMPTION` and raised in `open-questions.md`.
7. **Prioritized:** every story has a MoSCoW priority, and the Musts fit the timeline.

Finish with **Ready** or **Not ready** and the list of fixes needed to become ready. Fix the High-severity items first. Don't rewrite the whole document.


## Scope rule (2026-12-15)
Write stories only for requirements the Business Owner approved. New ideas go to `docs/01-business-analysis/future-proposals.md`. Never mark a story "approved" unless the Business Owner said so in writing; use SUBMITTED or AI REVIEWED.
