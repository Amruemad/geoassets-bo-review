# Measured time log (from 2026-12-15, D-105)

Real clock times taken when work starts and ends. **Human** time, **AI working** time, **tools and tests** time and **total** are separate columns. Tokens and cost are recorded when the tool reports them. Estimates are marked "est.".

| Date | Step | Who/model | Start | End | Total | AI working | Tools/tests | Human review | Tokens (context) | Rework |
|---|---|---|---|---|---|---|---|---|---|---|
| 2026-12-15 | C1b: apply answers, fix leftovers, record approval | Lead (Sonnet 5.5) | 13:00:13 | 13:01:04 | 51 s between first and last command | not separable | n/a | — | context 285k at start | 0 |

Note: start and end are the clock times of the first and last command of the step. Time spent reading and writing between commands is not separated; this will be improved with a per-step timer from the next step.
| 2026-12-15 | C2: Product Design update (TASK-032) | Designer agent (Haiku) | 13:02:00 | ~13:17:40 | 15 min 40 s | 15 min 43 s (agent report: 942,833 ms, 447 tool calls, 234,116 tokens) | n/a | — | 234k subagent tokens | Lead found 2 defects (undefined icons on 5 screens; script error on map); Lead fixed in ~3 min |
| 2026-12-15 | C2b: Lead review, probe run (108 renders), fixes | Lead (Sonnet 5.5) | 13:17:47 | 13:21:30 | 3 min 43 s | not separable | probe about 2 min | — | n/a | 0 |
| 2026-12-15 | C3: Engineering Planning drafts (project, feature, task specs, method changes) | Lead (Sonnet 5.5) | 13:02:00 | 13:03:45 | 1 min 45 s between first and last command | not separable | n/a | — | context ~300k | 0 |
| 2026-12-16 | C3b: apply 8 BO corrections, version check, skills and records | Lead (Sonnet 5.5) | 13:46 | 13:51 | ~5 min | not separable | 4 web searches | n/a | n/a | 0 |
| 2026-12-16 | C3c: apply BO points 1-4 (photos, category duplicates, simplified boundary, method consistency), fix two missing paragraphs | Lead (Sonnet 5.5) | 14:25 | 14:35 | ~10 min | not separable | n/a | n/a | n/a | 1 omission of mine corrected (two paragraphs of the project specification were not saved the first time; found by search) |
| 2026-12-20 | V2-T0 environment: Docker Desktop start, Node 24 install, image pull | Lead | 15:21 | in progress | | | | | | |
| 2026-12-20 | V2-T0 safety net, Node 24, versions (TASK-034-T0) | Developer agent (Sonnet) | 15:24 | (running) | | | | | | |

