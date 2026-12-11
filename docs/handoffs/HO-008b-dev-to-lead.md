# HO-008b: Categories API and boundaries API

From: Developer   To: Lead   Ref: TASK-008b   Type: Handoff   Status: SUBMITTED

Traceability: US-028, US-029, US-030, US-031, US-021 (lists), US-037 (district picker list), FR-030…FR-034, FR-029, BR-006, BR-007, BR-017, BR-022, BR-023, BR-024, D-040, D-045, D-046, D-064, D-070, D-083, D-087; TC-205…TC-227, TC-377…TC-380, TC-400, TC-401, TC-202 (no other boundary write route).

## What changed
- `app/server/src/modules/categories/` (`rules.ts`, `service.ts`, `routes.ts`) and `app/server/src/modules/boundaries/routes.ts` (new). TASK-008a's loader and checks are unchanged (only imported).
- `src/app.ts`: two lines added (`registerCategories`, `registerBoundaries`) plus their imports. Re-read just before editing.
- `src/core/messages/ar.json` and `en.json`: added `msg.category_exists`, `msg.category_in_use`, `msg.distance_range`, `msg.category_not_found` (new key). See deviation 1 for `msg.boundaries_unavailable`.
- Tests: `test/categories.test.ts` (26), `test/boundaries-routes.test.ts` (16).

## API
| Route | Roles | Notes |
|---|---|---|
| `GET /api/categories` | all logged in | `{ categories: [{ id, name_ar, name_en, nearby_distance_m, asset_count }] }`; the count leaves out soft-deleted assets |
| `POST /api/categories` | admin, data_entry | 201 `{ category }`; distance defaults to 10 when not sent |
| `PUT /api/categories/:id` | admin, data_entry | 200 `{ category }`; names required, distance kept when not sent; assets and history untouched |
| `DELETE /api/categories/:id` | admin, data_entry | 200 `{ ok }`; 409 `msg.category_in_use` with `params.count` (soft-deleted assets count) |
| `GET /api/boundaries?layer=province\|municipality\|sub_municipality\|district` | all logged in | `{ boundaries: [{ id, layer, code, muni_code, name_ar, name_en, parent_code }] }`, no geometry; `name_en` falls back to `name_ar` (D-064); missing or bad layer is 400 `msg.bad_request` |
| `GET /api/boundaries/status` | all logged in | `{ loaded, counts: { province, municipality, sub_municipality, district }, loaded_at }`; `loaded` is TASK-008a's `boundariesLoaded` (province 105 and at least one district) |
| `POST /api/boundaries/refresh` | admin | runs the loader; 200 returns the load report; map service unreachable is 503 `msg.boundaries_unavailable` and the loaded copy is unchanged |

Errors are `{ code, message, field?, params?, errors? }` as in TASK-007. Field errors are 422 (`msg.required`, `msg.max_length` with `n: 60`, `msg.distance_range`, `msg.category_exists` on `name_ar` or `name_en`). Unknown or malformed id is 404 `msg.category_not_found`.

## Behaviour worth knowing
- Uniqueness is decided by the existing unique indexes (`ga_norm_ar(name_ar)`, `lower(btrim(name_en))`), so two simultaneous creates cannot both win (tested). The 23505 error is mapped to `msg.category_exists` on the clashing field.
- Delete counts all assets of the category, soft-deleted included (BR-023); a 23503 from a race with a new asset is mapped to the same 409.
- Distance accepts a number or text in any digit form (`١٥` saves as 15); 2.5, `'2.5'`, empty, null, booleans, 0 and 101 give `msg.distance_range`. Name length is counted in characters, not bytes.
- No audit-log entry is written for category changes (the stories ask for none; the history is per asset).

## Test results (from `app/`)
- `npm test`: shared 3 files / 15 tests passed; server 19 files / 279 tests passed; web 2 files / 70 tests passed. No failures.
- `npm run lint`: clean (no output after `eslint .`).
- `npm run build`: server `tsc --noEmit` clean; web `tsc --noEmit && vite build` passed.
- The server count includes TASK-009's files present in the working tree at the time of the run; none broke a shared command.

## Deviations and limits
1. **`msg.boundaries_unavailable` text.** TASK-009 had already added this key to `ar.json`/`en.json` with different text ("District boundaries are not loaded. Try again later or contact the System Administrator."). The glossary says "District and municipality boundaries are not available." I did not overwrite their entry; my test compares against `message(...)` rather than a literal. Lead: pick one text; the glossary should win.
2. `msg.category_not_found` is a new key that is not in the glossary (BA to add).
3. The `msg.category_in_use` count is returned as a Western-digit number in `params`; the web layer shows it in Arabic-Indic digits (D-025).
4. Tests that touch `boundary` empty the table in the dedicated test database (`geoassets_test`), and the refresh tests stub `fetch` with the TASK-008a fixture, so no network is used.
5. The brief's "Data Entry per the permission matrix": categories are open to admin and data_entry for writes, as in the matrix (D-014).

## Checklist
- [x] `npm test`, `npm run lint`, `npm run build` pass in `app/`.
- [x] All server ACs of US-028…US-031 tested; permission rows pass (TC-377…TC-380, TC-215, TC-221, TC-226, TC-400, TC-401).
- [x] Names unique after Arabic normalization; distance 1–100 enforced; error responses use message keys.
- [x] Traceable (see above).

## Team board
Not posted: I did not edit `docs/team/team-board.md` (the brief names no board entry; the glossary key questions are in deviations 1 and 2).
