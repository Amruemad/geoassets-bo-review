# TASK-034-T6: Categories cleanup and unique indexes (V2-T6)

| Field | Value |
|---|---|
| Phase | 04 (correction cycle) |
| Assignee | FDE (Antigravity) |
| Branch | `release/2.0.0` |
| Depends on | V2-T5 (done and committed — `0f998e4`) |
| Specification | `docs/03-engineering/v2/task-specifications-v2.md` section V2-T6; `project-specification.md` sections 3, 4; `feature-design-v2.md` F5 |
| Status | AI REVIEWED – ACCEPTED 2026-12-21 (not an approval) |

## Goal
Remove `nearby_distance_m` from category code (API, rules, web UI), and replace category unique indexes with `btrim(name_ar)` (Arabic as typed) and `lower(btrim(name_en))` (English case-insensitive) only after verifying zero duplicate collisions. Column `nearby_distance_m` stays until V2-T10.

## Acceptance checklist
- [x] Precondition: `npm run categories:duplicates` returns zero collisions
- [x] Migration `006_category_unique_expand.sql` aborts on collision, replaces indexes cleanly, keeps `nearby_distance_m`
- [x] `grep -rn "nearby_distance_m" app/server/src app/web/src` returns zero code references
- [x] Tests: `Trees`/` trees ` rejected, Arabic trimmed-as-typed (`أحمد` vs `احمد` allowed, ` أحمد ` rejected), `arabic-sql` search test kept
- [x] Lint, build, targeted tests pass; key parity passes
- [x] Handoff `docs/handoffs/HO-031-developer-to-lead.md`, status SUBMITTED

## Review notes
Lead, 2026-12-21: **AI REVIEWED – ACCEPTED (not an approval).** Lint, build, server (98/98), and web (31/31) tests clean on first run; migration `006_category_unique_expand.sql` applied to test and dev DBs after read-only duplicate check confirmed 0 collisions. Rework: 0.
