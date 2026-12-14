# Time record and effectiveness review

**2026-12-14.** Built from Git commit times and task records. Human and AI time were not recorded separately, so the figures are estimates.

## 1. Active time
| Phase | Estimate from commit gaps | Earlier report |
|---|---|---|
| Setup and analysis | ~3.8 h | ~6.5 h |
| Product Design | ~4 h (about 24 h calendar, in two working windows of about 5 h) | ~11 h |
| Engineering Planning | ~0.5 h | ~1.5 h |
| Implementation | ~4.4 h | ~4.5 h |
| Testing | ~2.5 h | ~5.5 h |
| Release | ~2.6 h | ~3 h plus later changes |

Method for the first column: time between commits, counting a gap of more than 1 hour as 15 minutes; work on parallel phases is attributed to the phase of the commit. Neither column is a measurement.

## 2. Why Product Design took so long
1. The visual identity was revised about five times (colours rejected, minimalist direction, new glass guidance, light and dark).
2. Screens were drafted before the identity was agreed, then redone.
3. Design skills and direction changed during the phase.
4. Waiting for decisions and usage limits added calendar time.
5. Cross-review came after all screens were built.

**Improvements:** agree identity on two sample screens first; fix the design guidance before starting; review each batch of screens, not all at the end; limit revision rounds and record each reason.

## 3. Models, agents and skills
| Choice | What we observed | Not measured | Recommendation |
|---|---|---|---|
| Haiku for Analyst, Designer, QA | Lower cost per run; outputs needed Lead review and fixes (for example the design reviews found 1 blocker and 10 major issues) | No Sonnet comparison, so the issues cannot be attributed to the model | Keep for checklists and test cases; compare on one design task and one analysis task during C2 and C4 |
| Sonnet for Developer | Build tasks passed their tests | No Haiku comparison | Keep |
| Specialist agents | Parallel work and clear ownership | Cost of repeated context | Keep; short briefs; do not relaunch finished agents |
| Skills | Applied shared rules consistently | Effect on tokens | Separate general from project rules |

**Tokens and cost:** not recorded per task. From C2 each task will record them, so this assessment will be made from the correction work itself, without extra studies.
