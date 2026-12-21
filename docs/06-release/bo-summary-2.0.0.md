# GeoAssets 2.0.0 — Business Owner Summary

- **Date:** 2026-12-21
- **Release:** `2.0.0` (package `dist/geoassets-2.0.0.zip`, branch `release/2.0.0`)
- **Status:** **Ready for the BO's acceptance**

## What was delivered

All approved correction-release tasks (**V2-T0 through V2-T11**) are complete on branch `release/2.0.0`:

1. **Simplified permissions & scope (T1, T2, T4):** Two roles (`admin` and `viewer`); CSV import, geofencing, change history, and deleted-asset/restore screens removed; deleted assets return `404` for all users.
2. **Kingdom-wide offline boundary (T3, T8):** Single bundled Saudi Arabia boundary file (`saudi-arabia-adm0.geojson`, no internet needed for validation); map opens on the Kingdom view.
3. **Asset reliability & Gregorian dates (T5):** 1 photo max (5 MB), atomic disk writes with orphan sweep (`photos:sweep`), fixed 10 m nearby warning, duplicate-safe idempotent creation, Gregorian-only dates (`DD/MM/YYYY`), no user names exposed on asset views.
4. **Categories & Dashboard (T6, T7):** Removed per-category radius; clean Arabic/English unique indexes; simplified Dashboard open to both `admin` and `viewer`.
5. **Security & Recovery (T4, T9):** Structured JSON request logs and security audit events (secrets redacted); `npm run reset-admin` CLI with mandatory password change on next sign-in.
6. **Clean schema & verified upgrade (T10):** `007_contract_drops.sql` drops obsolete tables/columns while preserving all active data (verified on clean DB, dev DB, and a 10,001-asset scratch copy of release 1.2.1).
7. **Verification & Documentation (T11):**
   - Full test suite #2: **70/70 test files, 890/890 tests passed** (`lint` & `build` clean).
   - DEF-006, DEF-007, DEF-008 regression tests passed.
   - Performance benchmark: **10,000 assets** well within all targets (list 37 ms E2E, search 67 ms, map 430 ms, dashboard 25 ms); **50,000 assets** informational run also completed cleanly.
   - All 34 approved stories traced to automated tests / pending physical-phone check.
   - Updated EN/AR install & user guides, native Windows deployment doc, restore runbook, glossary, release notes, QA report, and `start.ps1`.

## Pending human items before final sign-off / go-live

- **Visual design review (human only):** Review the 40 screenshots in `docs/02-product-design/screenshots-v2/`.
- **Real-phone HTTPS check (physical device required):** Complete the 9-step checklist in `docs/05-testing/qa-report-2.0.0.md` §6 on iOS and Android over office Wi-Fi.
- **Written BO acceptance:** Review this summary and QA report to formally accept release `2.0.0`.
