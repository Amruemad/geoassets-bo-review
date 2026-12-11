# TASK-009 implementation notes: assets API

## Where things are
| Path | What |
|---|---|
| `app/server/src/modules/assets/rules.ts` | Field rules (name, category, status, notes, coordinates), `normalizeDigits`, half-up rounding to 6 decimals without floating point |
| `.../assets/place.ts` | `checkPlace()`: step 2 (Eastern Province) and step 3 (geofence, 503 when no boundaries). Meant to be reused by the CSV import (TASK-011), so form and CSV share one rule (BR-015) |
| `.../assets/nearby.ts` | `findNearby()`: the nearby query (same category, not deleted, not itself, 5 nearest) |
| `.../assets/service.ts` | `createAsset`, `updateAsset`, `setDeleted` (delete and restore). One transaction each; check order is the order of the statements |
| `.../assets/list.ts` | Filters, list, deleted list, compact map payload |
| `.../assets/view.ts` | The details shape, including `can_edit` |
| `.../assets/form.ts` | Reads multipart (fields + `photos` files) or plain JSON |
| `.../assets/routes.ts` | Routes. `registerAssets` also calls the photo and history route functions (one line in `app.ts`) |
| `.../photos/` | `process.ts` (sharp), `store.ts` (disk), `routes.ts` (`GET /api/photos/:file`) |
| `.../history/` | `write.ts` (`recordHistory`, the only writer), `routes.ts` (admin read) |

## API contract (all under /api, JSON, snake_case)
- `POST /assets` (admin, data_entry): multipart fields `name`, `category_id`, `status` (`good|maint|out`), `notes`, `latitude`, `longitude`, `confirm_nearby` (`true`), files `photos` (1 to 3). Reply 201 `{ asset }`.
- `PUT /assets/:id`: same fields, all optional (a field not sent keeps its value), plus **`version` (required)** and `keep_photos` (comma list or repeated field of photo ids to keep; not sent = keep all; empty = keep none). Reply 200 `{ asset }`. Sending nothing new changes nothing: no history entry, version unchanged.
- `:id` is the numeric id or the asset number (`GA-000123`).
- `409 msg.nearby_warning` body: `{ code, message, nearby: [{ id, asset_no, name, distance_m }] }`, nothing saved. Resend with `confirm_nearby=true` to save. `409 msg.edit_conflict`: stale `version`.
- `422` field errors: `{ code, message, field, errors: [{ field, code, message, params? }] }`. Fields: `name`, `category_id`, `status`, `notes`, `latitude`, `longitude`, `location`, `version`, `photos`. Province: `422 msg.outside_province`. Geofence: `403 msg.geofence_blocked` (message names the districts in the user's language). No boundaries for a geofenced user: `503 msg.boundaries_unavailable`.
- `GET /assets?q&category&status&district&municipality&from&to&page`: `{ assets, total, page, page_size: 25 }`. Several values per filter: comma list or repeated. Dates are `YYYY-MM-DD` Riyadh days, inclusive. `district` and `municipality` are boundary ids.
- `GET /assets/map` (same filters, no paging): `{ columns, rows, total }`, one array per asset in column order `id, asset_no, name, category_id, status, longitude, latitude`.
- `GET /assets/:id`: `{ asset }` with `category {id,name_ar,name_en}`, `created_by`, `updated_by`, `photos [{id, position, width, height, url}]`, `deleted`, `can_edit`. Admins also get `deleted_at`, `deleted_by` for a deleted asset; everyone else gets 404 for it.
- `DELETE /assets/:id`, `POST /assets/:id/restore`, `GET /assets/deleted?q&page`, `GET /assets/:id/history` (all admin only).
- History entry: `{ id, at, action, user {id, full_name}, changes, nearby_confirmed [asset numbers] }`. `changes` is `field: { old, new }` for `name`, `category_id` (names added by the read route), `status`, `notes`, `latitude`, `longitude`, plus `photos_added` and `photos_removed` (arrays of stored file names). Actions written here: `create`, `edit`, `delete`, `restore`.
- `GET /photos/:file`: any logged-in role; 404 for a deleted asset unless admin.

## Decisions
- **Nearby test**: `ST_DWithin` alone returned false for a radius equal to `ST_Distance` of the same pair on PostGIS 3.4.3 (last-digit difference). The query uses `ST_DWithin(..., radius + 0.01)` for the index and `ST_Distance <= radius` to decide, so "exactly at the radius" is nearby (D-053).
- **Nearby on edit** runs only when the location or the category changed (US-014 AC3, AC5).
- **Photos** are written to disk after all checks pass and removed again if the transaction fails; photos removed by an edit are deleted from disk after the commit. Stored name is `<uuid>.jpg`; the route accepts only that shape, so a path cannot leave `PHOTO_DIR`.
- **PHOTO_DIR** (env) is the photo folder; default `../data/photos` relative to the server's working directory (`app/data/photos`).
- Search uses `ga_norm_ar(name)` on the fly (no stored normalized column): 10,000 rows list and search in about 15 ms, so no migration 003.
- A missing Eastern Province polygon refuses every location with `msg.outside_province`.
