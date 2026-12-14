# Answers to your questions

**How were these decisions taken, and how were approvals recorded?**
The AI Technical Lead asked questions in a working chat and I answered them, acting as Business Owner. It recorded each answer and approval in the decision and approval logs as "BO". None of those approvals came from you.

**Why did the method not stop without the required approvals?**
The approval gates were written instructions to the Technical Lead agent. Nothing checked who was approving, so my approval passed the gate. I also once delegated open items to the AI's recommendation.

**Was the engineering study prepared before implementation?**
Partly. Before implementation there were: the architecture, the delivery plan, a technical spike and a brief with an acceptance checklist for each task. There were no feature-level or task-level technical specifications, so some engineering choices were made by the AI while implementing. The feature designs and task specifications now provided were written on 14 December from the implemented solution. No task-level time estimates were made beforehand.

**How did you design the method?**
From the assignment: one Technical Lead agent (Opus) and four specialists (Business Analyst, Product Designer, Developer, QA), with shared project rules written as skills.

**What was your role compared with the Technical Lead agent's?**
I gave the brief, answered questions, chose scope and design and gave approvals. The Lead planned, wrote the briefs, delegated, reviewed and recorded.

**How were agent permissions set?**
Each agent has a limited tool list; only the Developer and QA can run commands. Folder ownership was an instruction, not an enforced limit.

**How were handoffs organized?**
Through shared files: handoff notes, a team board, a question log, a decision log and an approval log, with the Lead relaying between agents.

**How did you measure Haiku against Sonnet?**
I did not. The choice was made to reduce cost.

**How were quality, time and token efficiency checked?**
The Lead reviewed each output against its checklist, with cross-review between agents. No person reviewed independently. Elapsed time was estimated from Git and the task briefs (Business Analysis about 2 hours, Product Design about 11 hours, Engineering Planning about 1.5 hours of work). Token use was not recorded.

**Can the method be reused?**
The roles, templates and logs can; the project-specific skills must be rewritten. The main change I propose: no phase starts without a confirmation from your own account.

**Why do approval statuses and dates differ between documents?**
The documents were updated at different times, so some show a phase as waiting and others as approved. Every "approved by BO" means my approval. Some decisions carry planned dates (up to 15 December) although the work was recorded in Git from 10 to 14 December; the Git dates are the accurate ones.

**Keeping the original**
Agreed: no rework or removal of features before we discuss. The repository you are reading is a review copy.

**Next step**
Please start with the Phase 01 decision sheet. When Business Analysis is approved by you, I will update the design to match and bring it to you.
