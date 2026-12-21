# HO-033: Developer to Lead — TASK-034-T8 (Pages aligned to updated design)

| Field | Value |
|---|---|
| Task | [TASK-034-T8-pages-design.md](../tasks/TASK-034-T8-pages-design.md) |
| Status | SUBMITTED |
| Start | 2026-12-21 11:34:30 |
| End | 2026-12-21 11:38:36 (~4 min) |
| Branch | `release/2.0.0` |

## Summary
- Updated `app/web/src/map/AssetMap.tsx` initial map view from `EASTERN_PROVINCE_VIEW` to `KINGDOM_VIEW` (`[45.0, 24.0]`, zoom `5`). Kept `PickerMap` city-zoom fallback per D-079 (`map-coords.test.ts` verified).
- Updated `docs/02-product-design/screens/03-asset-list.html` to reflect multi-select status chips (Q-083, US-020 AC2).
- Removed leftover `action.download_template` key from both `app/web/src/i18n/ar.json` and `en.json` (key parity verified).
- Captured **40 Playwright screenshots** of all 10 screens (`01`..`13`) in AR 375 px light/dark and EN 1366 px light/dark under `docs/02-product-design/screenshots-v2/`.

## Verification
- `npm run lint` & `npm run build` (`shared`, `server`, `web`) → passed.
- Web targeted tests (9 files: `map-coords`, `asset-map-basemap`, `map-page`, `i18n`, `styles`, `assetStyles`, `pageStyles`, `tokens`, `theme`) → 146/146 passed (after restoring D-079 city-zoom picker fallback).
- Playwright screenshot capture → 40 PNGs generated.

## Pending (human only)
- **Visual design review of the 40 screenshots in `docs/02-product-design/screenshots-v2/`** — PENDING submitter review (never marked done by AI).
