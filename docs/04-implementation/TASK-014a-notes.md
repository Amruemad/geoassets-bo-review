# TASK-014a: dashboard, import page, polish items

For QA and the next developer. Code: `app/web/src/pages/dashboard/`, `app/web/src/pages/import/`, `app/server/src/modules/dashboard/`.

## API added or changed

| Route | Answer |
|---|---|
| `GET /api/dashboard` (admin only; Data Entry and Viewer 403, no session 401; other methods 405) | `{ total, by_status: { good, maint, out }, categories: [{ id, name_ar, name_en, count }] }`. Soft-deleted assets are not counted. Every category is listed (count 0 included), highest count first. No percentages: the page computes them. |
| `GET /api/auth/me` and the `POST /api/auth/login` answer | `user.districts`: `[{ id, name_ar, name_en }]` for a Data Entry user with geofencing on, otherwise `[]`. `name_en` can be `null` (D-064: show the Arabic name). |

## Pages

- **08 Dashboard** (`/dashboard`). KPI cards and category rows are links into the list: `/assets#status=good|maint|out|all` and `/assets#category=<id>` (the list reads the hash on load, D-080). Percentages are rounded shares of the total (they can add up to 99 or 101). A status with 0 assets has no segment in the stacked bar.
- **09 Import** (`/import`, admin and Data Entry). Step 1 chooses the files and uploads them with `XMLHttpRequest` (the only way to get an upload percentage); the answer 202 starts step 2, which polls `GET /api/imports/:id` every second until the job is `done` or `failed`; step 3 is the report. The page sends nothing when the files together are over 500 MB (it shows the server's own message). Reasons and the asset numbers in the report are the server's text, and the page asks again when the language is switched. Report download is a plain link to `/api/imports/:id/report.csv`.
- **04 Asset details**: a small non-interactive map under the coordinates (`StaticMap`), which keeps the coordinates as text. The outside-districts note names the user's districts from `/me`.
- **05 Add or edit**: the geofence message names the user's districts from `/me` (not the server's text, which would not follow a language switch).

## Other changes

- `tokens.css` now holds `--st-ring`, `--maint-line`, `--maint-mark`, the `--map-*` and `--ph-*` map tokens, and the dashboard chart colours `--c1`...`--c4`, `--c-pat`, `--c-pat4`, in the light block, the dark block and the device-dark block (same values in both themes, as in the design). `map.css` no longer defines colours. Status shapes draw the white ring and the amber outline from the tokens.
- Clusters: the SDK's own clustering with aggregate fields (`n_good`, `n_maint`, `n_out`, one 0/1 flag per asset) and the `pie-chart` cluster renderer, so each cluster is a count inside a ring split by status share (`app/web/src/map/cluster.ts`).
- The filter store is cleared when the signed-in user becomes `null` (Log out, or a session that ended).
- English search placeholder: "Search number or name".
- The web text files now carry every server `msg.import_*` and `msg.upload_failed` key (the web test compares them with the server files).
- `vite.config.ts`: the dev proxy target can be set with `API_TARGET` (default `http://127.0.0.1:3000`), for a machine where another service holds port 3000.

## Tests

- Server: `app/server/test/dashboard.test.ts`, `app/server/test/me-districts.test.ts`.
- Web: `dashboard.test.tsx`, `import.test.tsx` (a fake `XMLHttpRequest`), `map-cluster.test.ts`, `statusShape.test.tsx`, `polish.test.tsx`, `pageStyles.test.ts`, and additions to `tokens.test.ts`, `assetDetails.test.tsx`, `asset-form.test.tsx`, `i18n.test.ts`.
- Browser: `tools/qa/smoke_014a.py` (`--perf` for the 10,000-asset map). Evidence in `docs/05-testing/evidence/p04/task-014a/`.
