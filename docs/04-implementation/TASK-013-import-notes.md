# TASK-013 (server): CSV import, Excel template, import report API

For the page developer and QA. Code: `app/server/src/modules/imports/`. Tests: `app/server/test/imports-*.test.ts`.

## Routes (all under `/api`, all need role admin or data_entry; Viewer 403, logged out 401)

| Route | Answer |
|---|---|
| `GET /imports/template.xlsx` | The Excel template (`.xlsx`), in the user's language. |
| `POST /imports` | Multipart upload. `202 { import: { id, status: 'running', total, processed: 0 } }`, or a whole-file refusal (below). |
| `GET /imports/:id` | `200 { import: { id, file_name, status, started_at, finished_at, total, processed, counts, rows } }` for the importer or an admin; others 403; unknown or non-numeric id 404. |
| `GET /imports/:id/report.csv` | The full report as a CSV, UTF-8 with BOM. Same access rule. |

There is no list of past imports (D-080).

## Upload

`multipart/form-data`:

- field `csv`: the CSV file (one).
- field `photos`: any number of image files and/or ZIP files (a ZIP is recognised by its `.zip` name or its `PK` header). Folders inside a ZIP are ignored; names are matched case-insensitively, without folders.
- Total of all files at most 500 MB (env `IMPORT_MAX_UPLOAD_BYTES` overrides it, for tests only). CSV at most 10 MB and 10,000 data rows.

The CSV header is matched by name: `name, category, status, latitude, longitude` (required), `notes, photo_1, photo_2, photo_3` (optional). Extra columns and blank lines are ignored, values are trimmed. UTF-8 with or without BOM; a file that is not valid UTF-8 is read as Windows-1256.

The rows run **after** the 202 answer, one transaction per row, in file order. The page polls `GET /imports/:id` until `status` is `done` (or `failed`); `processed` and `total` give the progress. Nothing is saved before the whole upload has arrived and the file has passed the whole-file checks.

### Whole-file refusal

`422` (`413` for a file that is too large) `{ code: 'msg.import_file_invalid', message, field: 'csv', errors: [{ code: <reason>, message, params }] }`. Nothing is saved and no job is created. Reasons: `msg.import_reason_too_large`, `_upload_too_large`, `_too_many_rows`, `_no_rows`, `_semicolon`, `_missing_column` (`params.column`), `_unreadable`, `_no_csv`, `_zip_invalid` (`params.file`).
Other answers: `400 msg.upload_failed` when the upload is cut short; `503 msg.boundaries_unavailable` when a geofenced user imports and no district is loaded.

## Report

`counts`: `saved` (no flag), `saved_nearby`, `duplicate`, `rejected`, `no_photo` (saved rows without a photo, including nearby ones), `unused_photos` (uploaded names no row used). These four result counts add up to `total`.

`rows` lists only the rows that need a look: `saved_nearby`, `duplicate`, `rejected`. Each: `{ row, result, reason_code, reason, asset_no, nearby_asset_nos, name }`. `row` counts the header as row 1 (blank lines count). `reason_code` is the code of the stories (`import.name_required`, `import.outside_districts`, `import.duplicate`, ...). `reason` is the text in the reader's language. Its message key is the code with the dot replaced by an underscore under `msg.` (`msg.import_name_required`).

Reasons: `name_required`, `name_too_long`, `notes_too_long`, `category_required`, `unknown_category`, `status_required`, `unknown_status`, `location_required`, `invalid_latitude`, `invalid_longitude`, `outside_province`, `outside_districts`, `photo_missing`, `photo_type`, `photo_size`, `duplicate`, `saved_nearby`, `row_error` (an unexpected error on that row).

The CSV download lists every row with the columns row number, result, reason, asset number and name. Cells that start with `=`, `+`, `-` or `@` get a leading `'`.

## How the rules are shared with the form

`createAsset()` in `modules/assets/service.ts` has an optional `mode` argument (`ImportMode`). Without it nothing changes for the form API. With it, the same function runs the same checks in the same order (fields, province, geofence, **duplicate**, photos, nearby) and the same insert, with these differences: a row may have no photo (D-034); an exact duplicate is skipped and reported; a nearby asset is reported instead of asking for confirmation; the history action is `import` and `nearby_confirmed` stays empty. Duplicate means: same category, same stored 6-decimal place and same normalized name (`normalizeArabic`, case and repeated spaces ignored), not deleted. The duplicate check runs before the photos, so a skipped row never costs photo processing.

## Template

Sheets: data sheet (header, three sample rows in Dammam, Al Khobar and Dhahran, one with `photo_1 = street-light-01.jpg`; drop-downs for category and status over rows 2 to 10,001), instructions (English and Arabic side by side), hidden `Lists`. Drop-downs are "warning" style because the import also accepts the other language. No formulas.

## Limits to know

- A job that was running when the server stopped stays `running` (no restart recovery). Rows saved before the stop are kept.
- The upload is held in a temporary folder until the job ends, then removed.
- The ZIP reader refuses a ZIP with an entry name that goes outside its folder (`../x`, `/x`, `C:\x`); stored photos always get random UUID names.
