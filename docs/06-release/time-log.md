# Measured time log (from 2026-12-15, D-105)

Real clock times taken when work starts and ends. **Human** time, **AI working** time, **tools and tests** time and **total** are separate columns. Tokens and cost are recorded when the tool reports them. Estimates are marked "est.".

| Date | Step | Who/model | Start | End | Total | AI working | Tools/tests | Human review | Tokens (context) | Rework |
|---|---|---|---|---|---|---|---|---|---|---|
| 2026-12-15 | C1b: apply answers, fix leftovers, record approval | Lead (Sonnet 5.5) | 13:00:13 | 13:01:04 | 51 s between first and last command | not separable | n/a | — | context 285k at start | 0 |

Note: start and end are the clock times of the first and last command of the step. Time spent reading and writing between commands is not separated; this will be improved with a per-step timer from the next step.
| 2026-12-15 | C2: Product Design update (TASK-032) | Designer agent (Haiku) | 13:02 | (running) | | | | | | |
| 2026-12-15 | C3: Engineering Planning drafts (project, feature, task specs, method changes) | Lead (Sonnet 5.5) | 13:02:00 | 13:03:45 | 1 min 45 s between first and last command | not separable | n/a | — | context ~300k | 0 |

