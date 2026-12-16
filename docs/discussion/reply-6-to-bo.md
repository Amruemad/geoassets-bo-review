# Your corrections are applied to the specifications; one human review remains before code

Thank you. Your answers are recorded as D-106. The three specification documents are now revision 2:
[project](../03-engineering/v2/project-specification.md) · [features](../03-engineering/v2/feature-design-v2.md) · [tasks](../03-engineering/v2/task-specifications-v2.md).

## Your eight corrections
1. **Backup and restore before destructive migrations:** a backup script, a restore drill on a scratch database with count and checksum comparison, rollback by restore, a runbook; nothing is deleted or converted before it passes (task V2-T0, section 11).
2. **Dependencies:** "code first, schema last". Migrations are split into expand (003) and contract (004). A column, table or component is dropped only in V2-T10, after a search proves nothing uses it. The asset task now removes the last use of the category distance before the category task, and the category task before the drop.
3. **Photos:** new image to a temporary file, then the database transaction, then the move; the old file is deleted only after commit; failures leave the database consistent; an orphan sweep cleans leftovers and reports missing files.
4. **No duplicate assets on retry:** a client request id, unique per user; a repeat returns the same asset; the confirmation request re-runs session, role, validation, photo and the nearby check.
5. **Administrator recovery:** server command only; password from a hidden prompt or generated once; argon2id; all sessions revoked; must-change at next login; one security log line, never the password.
6. **Definition of done:** all mandatory tests pass, defects retested, regression of every affected area, traceability checked by script, evidence attached, migration verified twice, the Business Owner accepts in writing (not just "no P1").
7. **Boundary source:** selection and verification in task V2-T3 (validity, comparison between sources and with your map service, a stratified test of at least 2,000 points including border and coast, licence), no margin; the report is committed.
8. **Growth:** GiST and trigram indexes, an ordered bounded map query ready for viewport loading, stable pagination; an information-only run at 50,000 assets; nothing extra built.

## Versions (checked 2026-12-16, public sources)
Node 22 enters end of life on 30 April 2027, so we will upgrade to **Node 24 LTS** in task V2-T0 and re-run all tests. PostgreSQL 16 is supported to November 2028; Fastify 5 is current; React 18 gets only critical fixes (kept for 2.0.0, with 19 as a future maintenance item); for ArcGIS 4.34 we found no published retirement date and will re-check Esri's page in V2-T0. Your company's stack (ASP.NET Core, Oracle, SQL Server, IIS) is noted in the technology review; no change is planned.

## Method
The rules are now inside the skills and agents, not only in documents. The role and spatial skills were rewritten for version 2.0.0 ([role-permissions](../method/skills/role-permissions.md), [geo-postgis](../method/skills/geo-postgis.md)); Hijri and removed features are out of the language skill; the agents carry the hard rule "never write Approved by BO" ([project rules](../method/CLAUDE.md)). Task states and the approval log are updated; Q-080 to Q-087 are answered.

## Still open (no code starts until the first is done)
- **Human engineering review** of the specifications by the project submitter, recorded in TASK-033. The Lead's AI review does not replace it.
- **A person's visual review** of the updated screens, recorded separately.
Then we start V2-T0 (backup, restore drill, Node 24) and continue task by task, with measured time and tokens for each.
