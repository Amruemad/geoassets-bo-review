# TASK-031: BO retest of 1.2.0 — photo preview, map popup buttons, blank map (DEF-006…008) and 2,000 KSA test assets

| Field | Value |
|---|---|
| Phase | 04 Implementation (defect fixes) + test data |
| Assignee | Technical Lead (separate Lead session; no agent relaunched, D-085). Fixed by the Lead as DEF-004/DEF-005 were |
| Depends on | TASK-028, TASK-029 (release 1.2.0) |
| Can run in parallel with | none |
| Release | 1.2.1 (D-100) |
| GitHub | #106 (sub-issue of EP-04 #55), defects DEF-006 #107, DEF-007 #108, DEF-008 #109 (sub-issues of #106); milestone Release 1.2.1 |
| Status | BUILT, Lead-approved; BO retest pending |
| Time spent | ~2.5 h (debugging the blank map ~1 h, CSS fixes and tests ~0.5 h, seed ~0.5 h, records and GitHub ~0.5 h) |

## Goal
Fix the three defects the BO found while retesting release 1.2.0, each with a regression test, and load about 2,000
test assets spread over real Saudi cities into the Docker stack, so the map can be tried with realistic volume.

## Approved inputs
- BO report in chat (2026-12-15) with three screenshots: asset details photo cut off; map popup "View details"
  squeezed to "w det…" with a sideways scrollbar; map page showing only the beige background and the cluster after
  moving between pages.
- Earlier map decisions: D-051 (client-side clustered layer), D-059 (hybrid base map), DEF-001 (base map retry),
  D-062 (locations limited to the Eastern Province), D-063 (Al-Baha boundary), D-095 (GitHub linking).
- Seeder `tools/seed/seed-10k.mjs` (NFR-006).

## Expected outputs
- `app/web/src/pages/assets/assets.css` — DEF-006
- `app/web/src/pages/map/map-page.css` — DEF-007
- `app/web/src/map/AssetMap.tsx` — DEF-008
- `app/web/test/release-121-defects.test.ts`, `app/web/test/asset-map-basemap.test.tsx` — regression tests
- `tools/seed/seed-10k.mjs` (`seed-ksa` mode), `app/package.json` (`npm run seed:ksa`)
- `tools/qa/probe_def008_blank_map.py`, `tools/qa/release_121_shots.py` — browser checks on the Docker stack
- Evidence: `docs/05-testing/evidence/p04/task-031/`
- Records: defect log DEF-006…008, D-100, approval log, `HANDOFF.md`, GitHub issues

## Acceptance checklist (Lead reviews against this)
- [x] DEF-006: the large preview shows the whole photo (contain), thumbnails unchanged; AR + EN, desktop + phone
- [x] DEF-007: View details, Edit and Zoom to are whole and work; they wrap when needed; no sideways scroll in the
      desktop popup or the phone sheet; AR + EN
- [x] DEF-008: root cause found and fixed (not a resize workaround); the base map is drawn after every in-app move
      to the map page in a 20-round browser probe
- [x] Each defect has a regression test that fails on the old code and passes on the fix
- [x] About 2,000 assets in real KSA cities, on land, mixed categories and statuses; removable with
      `npm run seed:10k:remove`; the 10k seed and the KSA seed replace only their own assets
- [x] Web 448/448, server 548/548, typecheck and lint clean
- [x] Bilingual and RTL considered (all checks run in Arabic and English)
- [x] Mobile considered (390 × 844 phone checks)
- [x] Permissions considered: no change; Edit in the popup still shows only when `can_edit`
- [x] Traceable: DEF-006 → US-023 (asset details, screen 04), US-012 (photos); DEF-007 → US-025 (popup, screen 06, CR-03); DEF-008 → US-024 (map by status, screen 06), DEF-001; D-100

## Review notes (Lead)

**DEF-008 root cause (systematic debugging).** Reproduced on the Docker stack with `probe_def008_blank_map.py`:
blank in 7 of 10 and 11 of 20 returns to the map; once blank it usually stayed blank. Evidence in a blank round: the
base map's service descriptions loaded but no tile was requested. Since the DEF-001 fix, `AssetMap` creates the view
first and puts the base map on the map only after `basemap.load()` resolves. An ArcGIS view takes its projection and
zoom levels from the first layer it gets. On a cold start the base map wins; after a move between pages the SDK and
the assets are already in memory, so the asset layer (WGS 84, no tiling scheme) wins and the Web Mercator tiles can
never be drawn. First hypothesis (fix the view to Web Mercator) was tested and rejected: tiles were then requested but
the view sat at world scale (zoom 0), because the zoom levels still came from no tiled layer. Fix: the view is made
only after the base map has loaded (or failed twice, DEF-001), with the base map already on the map. Result: 0 blank
in 20 rounds. `PickerMap` and `StaticMap` give the base map to the map at construction and were not affected.

**DEF-007 cause.** `.mp-acts .btn:not(.ic) { flex: none }` kept Edit and Zoom to at full width while View details had
`min-width: 0` and shrank to nothing. Buttons now never shrink below their label and wrap. A second cause of the
phone sheet's sideways scroll was found by the check script: the close button's −8 px end margin stuck out of the
sheet card (no side padding there); fixed.

**DEF-006 cause.** The preview `<img>` used `object-fit: cover` in a 4:3 box capped at 300 px high, so portrait and
wide photos were cropped. Now `contain`, centred, on a neutral surface; the 64 px thumbnails keep `cover`.

**KSA seed.** 2,000 assets in 23 cities (Riyadh 280, Jeddah 220 … Al-Baha, Yanbu 40), drawn inside a circle round each
city and inside the province polygons (land; the polygons follow the coast). Al-Baha has no province polygon
(D-063), so its 5 km circle is used as is (80 km inland). Statuses about 70 % good, 20 % maintenance, 10 % out; three
categories. **Known effect (D-100):** outside the Eastern Province these assets are display test data: opening and
viewing works, but saving an edit is refused by the province rule (D-062), as designed.

**Verification.** `release_121_shots.py`: 40 passed, 0 failed (desktop 1440 × 900 and phone 390 × 844, Arabic and
English). `probe_def008_blank_map.py 20 fixed`: blank 0 of 20. Unit: web 448/448 (7 + 3 new), server 548/548.
