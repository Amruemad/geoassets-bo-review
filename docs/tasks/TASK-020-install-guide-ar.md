# TASK-020: Arabic install guide

| Field | Value |
|---|---|
| Phase | 06 |
| Assignee | business-analyst (Haiku, D-082) |
| Depends on | `docs/06-release/install-guide.md` (TASK-014b, Lead-approved) |
| Can run in parallel with | TASK-019, TASK-021 |
| Status | APPROVED (Lead, 2026-12-13) |
| Time spent | agent ~2 min + sync; Lead review ~5 min |

## Goal
An Arabic version of the install guide for the BO's System Administrator, same structure and same commands as the English one.

## Inputs
`docs/06-release/install-guide.md`; glossary `docs/01-business-analysis/glossary.md` + `docs/06-release/glossary-additions.md` (revision 5 appendix, D-089); skill `bilingual-rtl`; `docs/06-release/user-guide-ar.md` for the house style (role names: مدير النظام، مستخدم إدخال البيانات، مستخدم الاستعراض).

## Outputs
- `docs/06-release/install-guide-ar.md`: sections 1–10 as in the English file. Commands, file names, paths, environment variable names, ports and URLs stay **exactly** as in English, in code blocks or backticks, left-to-right. Only prose and table text are translated. Plain, short Modern Standard Arabic.
- Add one line at the top of each file linking to the other language (`install-guide.md` ↔ `install-guide-ar.md`); you may edit only that line in the English file.
- Handoff `docs/handoffs/HO-020b-ba-to-lead.md` (SUBMITTED).

## Note
The Developer may correct the English guide during TASK-021 (clean-machine install test). Before you submit, re-read `install-guide.md` and carry over any changed step; say in the handoff which version you translated (the `git log -1 --format=%h -- docs/06-release/install-guide.md` hash).

## Rules
Do not change commands. Do not edit any other file. Commit nothing.

## Acceptance checklist
- [ ] All 10 sections present, same order and same commands as English.
- [ ] Every command and path identical to English (code is LTR in backticks/blocks).
- [ ] Terms match the glossary; numbers in prose use Arabic-Indic digits, numbers inside commands stay Latin.
- [ ] Cross-links between both files.
