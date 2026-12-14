# Correction plan (proposed)

**2026-12-14 · for Business Owner review. No code changes until you approve the updated Engineering Planning and Technical Specifications.**

## 1. Recommendation
**Correct the existing application; do not rebuild it.** Remove unapproved features from the code (not just hide them), since they must not be delivered. The original stays on the `implementation` branch, so any future proposal can be brought back later. A rebuild would discard working, tested core functions for no benefit.

## 2. Steps and gates
| Step | Work | Gate | AI working time (rough) |
|---|---|---|---|
| C1 | Business Analysis revision 6, this plan | **Your approval** | done |
| C2 | Product Design update | Visual review in parallel with C3 | 1 h |
| C3 | Engineering Planning: architecture, data model, feature and task specifications, technology alternatives and version choices, test conditions | **Your approval** | 2 h |
| C4 | Re-map and update test cases | with C3 | 1 h |
| C5 | Code corrections, one task per removed or changed feature, on a new branch | human code review | 3 h |
| C6 | Testing, defects, retest | — | 2 h |
| C7 | Release 2.0.0 | your acceptance | 0.5 h |

The times are estimates, not commitments, and exclude your review and human review.

**Order inside C5:** (1) two roles; (2) remove CSV import; (3) remove geofencing and local boundaries, add the Saudi outline; (4) remove history and deleted view, add security logs; (5) photo, name, date, category, nearby rules; (6) dashboard.

## 3. Improving the method, skills, agents and workflows
| Problem in this trial | Change | Where | Check that it works |
|---|---|---|---|
| The submitter approved as Business Owner | Named approvers file; an approval counts only as a comment or review from that account | `CLAUDE.md`, approval log | A script blocks the next phase without it |
| AI review, human review and approval mixed | Three separate record types; agents can never write "Approved by BO" | templates, agent definitions | Log audit |
| Ideas implemented without acceptance | `future-proposals.md` is mandatory; only accepted items enter requirements | BA agent, `user-stories-ac` skill | Every requirement traces to the brief or an approved decision |
| Specifications after the code | Project, feature and task specifications required before a task starts; changes during work recorded with reason and impact | task template, developer agent | Developer refuses a task without one |
| No human engineering review | A human reviews specifications and code before approval | workflow | Name and date recorded |
| Skills held project-specific business rules | Split into general skills and a per-project rules file | skills | Reuse on a second project |
| Planned dates used as record dates | Records use the real date; plans are labelled as plans | workflow | Compare with Git |
| Time and tokens not measured | Each task records start, end, active time, model, tokens and rework | task template | Report per phase |
| Design took long | See time and effectiveness report | designer agent | Rounds per screen |

## 4. Human involvement
Your approvals: Business Analysis, then Engineering Planning and Technical Specifications, then final acceptance. No approval per task.
