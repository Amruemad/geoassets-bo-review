# TASK-013 (server part): CSV import with photos, Excel template, import report API

| Field | Value |
|---|---|
| Phase | 04 |
| Assignee | developer (Sonnet, D-085) |
| Depends on | TASK-009 APPROVED |
| Can run in parallel with | TASK-010 (web; different folders) |
| Status | APPROVED (Lead, 2026-12-11) |
| Time spent | start 2026-12-11 |

## Goal
Server side of US-033…US-036, US-040, US-049, US-050. The import page itself comes later with the other pages.

## Approved inputs
Those stories; BR-015 (CSV rows obey the same rules as the form); D-018 (Excel 2016-safe template), D-048 (UTF-8 with Windows-1256 fallback), D-055 (ZIP of photos), D-070, D-080 (no list of past imports; a report is opened by its id, importer or admin only — 403 otherwise), D-083; architecture §2 (csv-parse, iconv-lite, yauzl, exceljs) and §5 `import_job`; screen `docs/02-product-design/screens/09-import.html` (report counts: saved, saved-nearby, duplicate, rejected, unused photos; row numbers with the header as row 1); `checkPlace()` in `app/server/src/modules/assets/place.ts` and the create logic of TASK-009 (reuse, don't copy).

## Files you own
`app/server/src/modules/imports/*`, migration `003_*.sql` only if needed, their tests, one `register` line in `src/app.ts`, new `msg.import_*` keys in `src/core/messages/*.json` (re-read before editing). Do not touch `app/web/**`.

## Expected outputs
- `GET` Excel template (headers in AR and EN as the story says).
- `POST` import: CSV + optional photos (several images or one ZIP), total ≤ 500 MB; whole-file refusal with `msg.import_file_invalid` and reason; per-row checks in the form's order; duplicates skipped, nearby rows saved and flagged (US-035), geofence for Data Entry (US-040); runs to completion without a time-out (US-050); history entries "Created by import".
- `GET` report by id (counts + non-plain rows with reasons) and report download (US-036 Should).
- Tests first, with small fixture files (UTF-8, Windows-1256, semicolon file refused, bad row, duplicate, nearby, outside province, outside district, photo missing / wrong type / too big, ZIP); a 1,000-row import timing reported in the handoff.
- Handoff `docs/handoffs/HO-013-dev-to-lead.md` (SUBMITTED).

## Acceptance checklist
- [ ] `npm test`, `npm run lint`, `npm run build` pass.
- [ ] Every server AC of the listed stories tested; permission rows for import routes pass.
- [ ] Same validation as the form (shared code path); report counts correct.
- [ ] No path traversal from ZIP entries; file size limits enforced; parameterized SQL.
- [ ] Traceable.
