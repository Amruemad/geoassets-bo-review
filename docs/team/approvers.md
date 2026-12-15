# Approvers and review types (effective 2026-12-15, D-104, D-105)

Three different records. They are never mixed.

| Record | Who | What it means | Where recorded |
|---|---|---|---|
| **AI review** | Technical Lead or another agent | Output checked against its checklist and tests | Review notes in the task brief |
| **Human engineering review** | A named engineer | Specifications and code read by a person | Review notes with name and date |
| **Approval** | The authorised person only | Decision on scope, phase gate or acceptance | `docs/approvals/approval-log.md` |

**Authorised person:** the Business Owner, the person who issued the brief, for business scope, the Business Analysis gate, the Engineering Planning & Technical Specifications gate and final acceptance. The project submitter relays messages but does not approve for the Business Owner. An approval is an explicit written statement from the Business Owner, quoted in the log with its date; it need not come through GitHub.

**Gates:** Business Analysis approved → Product Design may start. Product Design and Engineering Planning may run in parallel. Engineering Planning & Technical Specifications approved → code changes may start. No separate approval is needed for each task or routine step.

**An agent may never write "Approved by BO".** If no explicit Business Owner statement exists, the status is `SUBMITTED` or `AI REVIEWED`.
