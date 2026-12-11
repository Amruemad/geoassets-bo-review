# HO-011: TASK-011 pages 2, asset list, details, deleted assets, change history (Developer to Lead)

From: Developer   To: Lead   Ref: TASK-011   Type: Handoff   Status: SUBMITTED

## What changed (`app/web/**` only, plus `tools/qa/smoke_011.py`)
- **03 Asset list** `src/pages/assets/AssetList.tsx`: phone dense rows and desktop table, search (Arabic-Indic digits are sent as Western digits), status chips (single choice), filter sheet on a phone and side panel on desktop (category, status, district, municipality, registration date as dd/mm/yyyy with the Hijri date under each), removable tags, badge, Clear filters, 25 per page with Previous and Next, totals, and all states (loading, no assets, no match, error with Try again, boundaries unavailable). Reads the drill-down hashes `#status=` and `#category=<id>` on load (D-080).
- **Shared filters** `src/pages/assets/filterStore.ts`: one small module-level store (hook `useFilters`, plus `getFilters`, `setFilters`, `clearFilters`, `subscribe`, `filtersToParams`, `activeFilterCount`, `readHashFilters`). API posted to TASK-012 as TB-036. The list keeps its filters when the user goes to Map and back (US-020 AC4).
- **04 Asset details** `AssetDetails.tsx`: photos with a full-size viewer (previous/next, Esc), status shape and label, category, number, coordinates, notes (literal text), Hijri + Gregorian registration date, created by, last edited by and on (a dash when never edited), actions by role: Edit (links to `/assets/:id/edit`, only when the server says `can_edit`), History (admin), Delete (admin, not deleted), Restore (admin, deleted), the geofenced "outside your districts" note, a deleted banner for the admin, not-found page, `msg.asset_saved` toast when the form navigates here with `state: { saved: true }`. Delete goes back to the list with a toast (`state: { deleted: true }`).
- **Dialogs** `dialogs.tsx`: one Delete and one Restore dialog. Cancel has the focus, confirm actions are buttons (D-084), the restore text is the same on 04 and 11 (D-080), a server refusal shows inside the dialog.
- **11 Deleted assets** `src/pages/deleted/DeletedAssets.tsx`: list with search, who and when (Hijri + Gregorian + time), Restore per row (phone cards, desktop table), paging, states.
- **12 Change history** `src/pages/history/ChangeHistory.tsx`: one entry per change, newest first; created, imported, edited (before and after per field, photo added or removed, confirmed nearby warning), deleted, restored. Read only.
- Shared: `common.tsx` (types, `useLoad`, rows, paging, error banner), `dates.ts`, `StatusShape.tsx`, `assets.css`.
- Router: four route lines in `src/App.tsx` (list, details, history, deleted) plus four imports. i18n: 69 keys appended to `ar.json` and `en.json` (all keys the designs use; none were present before).

## How to run
From `app/`: `npm run dev:server`, `npm run dev:web`, open http://localhost:5173/assets. Smoke: `.venv/Scripts/python.exe tools/qa/smoke_011.py` (needs `PYTHONIOENCODING=utf-8` on a Windows console; reads SMOKE_USERNAME and SMOKE_PASSWORD from git-ignored `app/.env`; `smoke_de` and `smoke_viewer` use the same password, created by smoke_010).

## Results
- `npm test` (from `app/`): shared 15, server 523, **web 308 passed**, 0 failed. New web tests: `assetList` (18), `assetDetails` (15), `deleted` (6), `history` (6), `filters` (7), `assetDates` (5), `assetStyles` (2).
- `npm run lint`: clean. `npm run build`: passes.
- Smoke `tools/qa/smoke_011.py`: **98 passed, 0 failed** (AR 375 and EN 1366, light and dark: list, search, chip, sheet and panel, date range error, details, photo viewer, delete and restore dialogs with Cancel focused, a real restore, history before and after, deleted list, not found; roles Viewer and Data Entry: actions, no-permission pages, API 403 and 404; no horizontal overflow; no console errors).
- Screenshots: `docs/05-testing/evidence/p04/task-011/` (`list-*`, `list-filtered-*`, `list-sheet-AR-375-*`, `list-daterr-AR-375-*`, `list-panel-EN-1366-*`, `list-viewer-EN-1366`, `details-*`, `details-photo-*`, `details-delete-*`, `details-notfound-AR-375`, `deleted-*`, `deleted-restore-*`, `history-*`, `history-edits-*`; each in AR-375 and EN-1366, light and dark).

## Deviations and limits (please decide)
1. **Details: no small map.** The brief allowed "small static map or location text"; I show the coordinates only. The design's mini map needs map tokens (`--map-bg`, `--map-mk`) that are not in `tokens.css`.
2. **"Outside your districts" note has no district names** (`asset.outside_my_districts`). The design names them, but no API gives a Data Entry user their district names (`/api/auth/me` has none, `/api/users` is admin only). The text drops the "(districts)" part. If you want names, TASK-009's `me` or details reply needs them.
3. **Status shape colours** use existing tokens (`--good`, `--maint`, `--out`, `--on-good`, `--on-inv`), not the design's `--st-ring`, `--maint-line`, `--maint-mark`, which are not in `tokens.css`. Result is the same shape with no white ring. Thumbnails use a token gradient (`--sel` to `--line-strong`) instead of `--ph-1/--ph-2`. Say if the missing tokens should be added to `tokens.css` (it is TASK-006's file; I did not touch it).
4. **District and municipality are plain selects** (single choice, 433 and 23 options), as the design draws them; the design note says the build "uses a type-to-filter combobox". A native select supports type-ahead; a real combobox is a later polish.
5. **Filters apply as you change them**, also in the phone sheet. The design's "Show N results" button therefore only closes the sheet (it shows the live count). Invalid dates (bad range or format) are never sent.
6. **List thumbnails** show the image icon tile for "has a photo", as the design does; the list API returns `has_photo` only, no thumbnail URL. Create-by-form always needs a photo, so "No photo" rows only come from CSV import (covered by a unit test, not in the smoke).
7. **No-results versus no assets**: "no assets yet" is shown when no search or filter is on.
8. **Page titles**: the phone header keeps the mark (TASK-010 shell); the title sits in the content. Details and history use the shell's Back header and hide the tab bar (`useFormChrome`), as the design says for pushed pages.
9. **Filters are kept in memory only** (lost on reload, and kept across logout in the same tab). Say if the store should be cleared on logout; that needs a one-line call in the shell, which is TASK-010's file.
10. **Seed data left in the dev database**: assets named `SMK-011 ...` (five) and several extra deleted `SMK-011 delete me` rows from my first two runs. There is no delete API for assets that removes them for good.
11. The history entry type `status` (a status-only change) is shown as "Edited" like `edit`.

## Team board
TB-036 posted to the TASK-012 developer (filter store API). No entry addressed to the Developer or All was open when I started or finished.
