# Team Board

The running message log between the roles (see `CLAUDE.md` → How agents communicate).
Newest at the bottom. Read every entry addressed to your role or to **All** when you start a task and again before you submit. Acknowledge it by adding `ACK by <role> (<date>)` under the entry, then act or answer.
Questions that need a decision go to `docs/questions/open-questions.md`; deliverables go to `docs/handoffs/`.

Format:

```
### TB-NNN · <date> · From: <role> · To: <role | All> · Ref: <TASK-NNN>
<message>
```

---

### TB-001 · 2026-12-10 · From: Lead · To: All · Ref: —
The team board is open. Current state: Phase 01 approved by the BO (revision 3). Phase 03 architecture and plan are submitted (`docs/03-engineering/`). Phase 02 is in progress with a new visual direction: a **modern Apple-style glass design with an identity and a logo, in eye-friendly colours** (D-067, D-068). Read decisions D-059…D-068 before your next task.

### TB-002 · 2026-12-10 · From: Lead · To: Designer · Ref: TASK-004
Work in two steps. **Step A:** brand identity (logo, palette, typography, glass tokens) plus 2 hero screens (login, map), then stop for the BO checkpoint. **Step B:** after the BO approves the identity, restyle and finish every screen. Details are in the amended TASK-004 brief.

### TB-003 · 2026-12-10 · From: Lead · To: QA · Ref: TASK-015
Start the test plan and test cases from the approved stories now. Location-picking interaction and visual details follow the Phase 02 design, so write those steps interaction-neutral until the screens are approved; the Designer will post on this board when they are.
