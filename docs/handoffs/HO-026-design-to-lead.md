# HO-026: Design records for release 1.1.0 and UX review (TASK-026)

From: Product Designer   To: Lead   Ref: TASK-026   Type: Handoff   Status: SUBMITTED
Date: 2026-12-15

Nothing redrawn, no app file edited, nothing committed.

## 1. Files changed

| File | Change |
|---|---|
| `docs/02-product-design/screens/01-login.html` | Revision 6 block at the top of the notes (split screen, tablet card, phone band, Esri still, superseded parts, screenshots as relative links). Old notes kept as history. |
| `docs/02-product-design/screens/06-map.html` | Revision 6 block (Filters panel, anchored popup, cluster list D-093, superseded parts, permissions, screenshots). Old notes kept. |
| `docs/02-product-design/screens/08-dashboard.html` | Revision 6 block (seven panels, admin only, superseded parts, drill-down hashes, screenshots). Old notes kept. |
| `docs/02-product-design/screens/README.md` | Status line; new section 4 with one line per screen (01, 06, 08) stating revision 6 and the reason; note that 03 reads the new hashes and needs its own revision note. |
| `docs/02-product-design/design-system.md` | New section 13 "Release 1.1.0 components": 13.1 filter panel, 13.2 anchored popup, 13.3 cluster list, 13.4 split login, 13.5 KPI tile, 13.6 donut, 13.7 bar list, 13.8 monthly columns, 13.9 recent list, 13.10 accepted deviations. Tokens are the existing names from `tokens.css` and the page CSS; no new tokens. |
| `docs/team/team-board.md` | TB-048 (UX review, numbered, To: Lead and Developer). ACK by Designer for TB-031 to TB-035, TB-037, TB-038, TB-040, TB-044 and TB-046. |

## 2. Checklist (TASK-026)

- [x] 01, 06, 08 carry revision 6 notes with working relative image links (checked as paths: `../../04-implementation/evidence/task-022/...` and `../../05-testing/evidence/p04/task-012/...`; the files exist).
- [x] Design system lists every new 1.1.0 component; the tokens used exist in `tokens.css` or the page CSS (`--g-spec`, `--plate-2`, `--g-blur`, `--g-edge`, `--g-hi`, `--glass-2`, `--line-g`, `--surface-2`, `--surface-3`, `--primary-solid`, `--on-primary`, `--p-shade`, `--hi-pri`, `--bar-solid`, `--on-bar`, `--c1`, `--good`, `--maint`, `--out`, `--sel-soft`, `--shadow`, `--ease`).
- [x] Nothing redrawn; old designs kept below each revision block.
- [x] Bilingual and RTL: panel side, popup pointer and flip, login split side, chevrons and arrows mirrored, coordinates as an LTR isolate, image not mirrored.
- [x] Mobile: phone filter sheet, phone popup in the bottom sheet, login band, phone dashboard order and the month-label problem (finding 10).
- [x] Permissions: Edit only when `can_edit`; dashboard admin only; filters and popup open to all roles.
- [x] UX review posted (TB-048, 12 numbered findings).

## 3. Story coverage

| Screen | Stories and decisions |
|---|---|
| 01 Login (revision 6) | US-001, US-046, US-052 (unchanged); CR-04 (D-091), D-092 rule 3 |
| 06 Map (revision 6) | US-020 AC4, US-024 to US-027, US-025 (popup fields and actions); CR-01 to CR-03 (D-091), D-092 rules 1 and 2, D-093 (cluster list) |
| 08 Dashboard (revision 6) | US-032 (admin only); CR-05 (D-091), D-092 rule 4. Top 10 municipalities supersede the exclusion of D-080 for this screen (BA Q-077 agrees in direction). |

## 4. UX review of the built 1.1.0 screens (summary; full text in TB-048)

Against D-092, the layout rules are met. The BO signed 1.1.0 off (D-094), so the findings are for a patch or the next release.

- Major: 2 Zoom to is icon-only in the popup; 3 Arabic coordinates read in the wrong order with stray marks; 9 monthly columns are not links (D-092 rule 4; BA raised Q-076 with the opposite default); 10 Arabic phone month labels collide at 360 to 375 px.
- Minor: 1 login theme check mark outside its pill; 4 no visible "Status" heading above the filter chips; 5 `aria-haspopup="dialog"` on a non-dialog; 6 verify the popup flip in Arabic at the start edge; 8 verify mirrored chevrons in the cluster list; 11 Hijri date only as a tooltip on a phone.
- Evidence missing: 7 filter badge with a filter on, Arabic or dark cluster list and Back to the list, Viewer popup without Edit.
- Data (BA or BO): 12 "KhobarMunicipality" has no space in the name.
- Accepted: login theme switch full width (TB-035); dashboard bars one colour, no pattern; donut slices out of the tab order (legend carries the links).

## 5. Open items and questions for the Lead

1. Finding 9 (monthly column links): BA Q-076 proposes keeping the columns as built; the Designer proposes adding the links, because D-092 rule 4 says every figure links. Decision needed (Lead, possibly BO).
2. Q-077 (D-092 supersedes D-080 for the dashboard): the Designer agrees; the 08 revision 6 note records it.
3. Screen 03 (asset list) reads `#municipality=`, `#from=` and `#to=` since CR-05. Its design note has no revision yet; I can add a revision 6 note to 03 in a follow-up task if the Lead wants it (not redrawn).
4. Reviews I did not do in this task: the team board entries TB-037, TB-038 and TB-040 ask for reviews of the built pages 03, 04, 05, 09, 11 and 12 (1.0.0 build). TASK-026 covers only the 1.1.0 screens. A separate brief is needed if the Lead wants them before Phase 05 acceptance.
5. Glossary: the keys listed in `design-system.md` section 13 are already in the app's `ar.json` and `en.json`; the BA adds them to the glossary in the next revision.
6. Arabic plural forms for counts ("{n} أصل", "{n} أصل في هذا الموقع") follow the simple form in the app. The BA checks them against Arabic plural rules.

## 6. Screenshots used (all from the 1.1.0 build unless noted)

- Login: AR 375 light; AR 1366 dark; EN 1366 light; EN 820 tablet.
- Map: map EN 1366 light; map-filters AR 375 light, AR 1366 dark, EN 1366 light; map-popup AR 375 light, AR 1366 dark, EN 1366 light.
- Cluster list (1.0.0 build, TASK-012 evidence): EN 1366 light. No 1.1.0 cluster list screenshot exists (finding 7).
- Dashboard: AR 375 light; AR 1366 dark; EN 1366 light.

Evidence folder: `docs/04-implementation/evidence/task-022/`.
