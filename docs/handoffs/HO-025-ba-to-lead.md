# HO-025: Requirements revision 5 for release 1.1.0 (TASK-025)

From: Business Analyst   To: Lead   Ref: TASK-025   Type: Handoff   Status: SUBMITTED

Nothing committed. No app code changed. Behaviour described is the built and BO-signed-off behaviour of CR-01…CR-05 and CR-06/DEF-005 (D-091…D-094), read from `docs/tasks/TASK-022-cr-map-login-dashboard.md`, `docs/handoffs/HO-022-dev-to-lead.md`, the built code (`app/web/src/map/AssetMap.tsx`, `map/cluster.ts`, `pages/map/MapFilters.tsx`, `MapAssetCard.tsx`, `pages/dashboard/chartMath.ts`, `charts.tsx`, `dashboard.css`, `app/server/src/modules/dashboard/routes.ts`), the release notes (1.1.0), the English user guide (sections 2, 3, 7) and the i18n diff. Screenshots were not used as a source of text.

## 1. Files changed

| File | Change |
|---|---|
| `docs/01-business-analysis/requirements-spec.md` | Revision 5 header (Revision, Status, Date, Sources). FR-026, FR-028, FR-035 rewritten, marked "(rev 5, CR-0x)". New FR-059 (section 4.1, login layout), FR-058 and FR-060 (section 4.4, map). |
| `docs/01-business-analysis/user-stories.md` | Revision 5 header with Sources. Amended US-001, US-024, US-025, US-026, US-032 (traces line updated). New ACs added after the existing ones, each marked "(rev 5, CR-0x)" or "(rev 5, DEF-005)". US-024 AC2 kept as text and marked "replaced by AC8". No new stories. |
| `docs/01-business-analysis/traceability.md` | Revision 5 header. Rows FR-026, FR-028, FR-035 amended (Build task TASK-022 added, TC range added). Rows FR-058, FR-059, FR-060 added. Section 6 story-to-requirement check updated (still all 52 stories). New section 7: CR-01…CR-06 and DEF-005 mapped to FRs and story ACs. |
| `docs/06-release/glossary-additions.md` | New section "Revision 6 (release 1.1.0)" at the top: the 18 keys added in the i18n diff, AR and EN exactly as in the diff, with the story AC that uses each. The diff has no removed or changed keys. |
| `docs/questions/open-questions.md` | Q-076 to Q-079 added (see section 4). |
| `docs/handoffs/HO-025-ba-to-lead.md` | This note. |
| `docs/team/team-board.md` | TB-047 to Lead and QA. |

## 2. IDs added or amended

| ID | Status in rev 5 | What it says now |
|---|---|---|
| FR-026 | Amended | Clustering only at scales smaller than 1:50,000; at 1:50,000 or closer every asset is its own marker (CR-06, D-093). |
| FR-028 | Amended | Popup opened by a single-marker click (desktop anchored; phone bottom sheet), fields in fixed order, actions View details / Edit (if allowed) / Zoom to asset, close and Esc (CR-03, DEF-005). |
| FR-035 | Amended | Dashboard panel layout: KPI tiles, status donut, map panel, category bars, top 10 municipalities, monthly 12 months, recent 5 (CR-05). |
| FR-058 | New | Map Filters panel: toggle button, status chips inside the panel, shared filters, Clear filters, live count, close rules, desktop and phone placement (CR-01, CR-02). |
| FR-059 | New | Login page layout: split at 1024 px and wider (42% / 58%), centred 768–1023 px, image band below 768 px, tagline and credit, no asset data (CR-04). |
| FR-060 | New | Cluster and stacked-marker list with `popup.group_title`, names open the card, Back to the list (CR-06, D-093). |
| US-001 | AC8, AC9, AC10 added | Login layout at three widths; image and overlay per theme; only the session check request. |
| US-024 | AC7, AC8, AC9 added; AC2 replaced by AC8 | Clusters below 1:50,000; single markers at 1:50,000 and closer; cluster list. |
| US-025 | AC6 to AC14 added | Anchored popup; DEF-005 marker click; field order with values; role-aware actions; zoom and close; phone sheet; cluster list entries; Back to the list; AR/EN AC-UI. |
| US-026 | AC6 to AC13 added | Filter button opens and closes the panel on the map; aria-expanded; focus return; badge count; status chips in the panel; live update and Clear filters; layout; AR/EN; Viewer. |
| US-032 | AC8 to AC16 added | KPI tiles with shares; donut; category bars; top 10 municipalities; monthly columns; map panel; recent assets; deleted assets excluded and API fields; layout and AR/EN. |

Test cases: the TC column of the amended rows keeps the existing TC references and adds "TC-471–520 (release 1.1.0, see test-cases.md)". I appended instead of replacing, so the existing TC ranges stay visible until QA refines them.

## 3. Checks against the TASK-025 acceptance checklist

- [x] CR-01…CR-06 and DEF-005 each trace to at least one FR and to at least one story AC (traceability section 7).
- [x] Text follows the built behaviour and the 1.1.0 user guide. Numbers not changed from the sources: 1:50,000, 42% / 58%, 768 px, 1024 px, 30 days, top 10, 12 months, recent 5, 12 px stacking, as stated in the sources and the built code.
- [x] Given/When/Then ACs with message keys from the i18n diff (`popup.*`, `dash.*`, `login.*`, `map.filters*`). AR and EN strings are cited where a key is used.
- [x] Revision headers updated in all three files with the status "Revision 5 DRAFT — behaviour signed off by the BO in D-094".
- [x] Bilingual and RTL: AC-UI ACs in US-025 (AC14), US-026 (AC12), US-032 (AC16), US-001 (AC8) use the `bilingual-rtl` checklist.
- [x] Mobile: phone bottom sheet keeps the same fields and actions (US-025 AC11); phone filter panel (FR-058); phone login image band (US-001 AC9).
- [x] Permissions: Edit in the popup only when the server allows it (FR-028, US-025 AC9); dashboard admin only (US-032 AC15, existing AC6); the filter panel is open to all roles (US-026 AC13).
- [x] No edits to files owned by other roles. No app code changed. Nothing committed.

## 4. Open questions for the Lead (added to `open-questions.md`)

These are places where the built behaviour differs from, or is not covered by, a decision. The spec records the built behaviour and marks the question. Please decide before revision 5 is approved.

- **Q-076 (D-092 (4) vs build, FR-035, US-032 AC12).** D-092 says every dashboard figure links to the filtered list. The monthly columns are not links in the build (HO-022 item 5). Suggested default: keep as built and log it.
- **Q-077 (D-080 vs D-092, US-032 AC11).** D-080 (Q-062) removed the "by municipality" block. CR-05 brings back the top 10 municipalities, and the BO signed off the built app (D-094). Suggested default: D-092 supersedes D-080 for the dashboard only.
- **Q-078 (FR-060).** "Markers drawn on top of each other" has no number in the decisions. The built value is 12 screen pixels between marker centres (`STACK_RADIUS` in `AssetMap.tsx`). Suggested default: record 12 px as built.
- **Q-079 (FR-058, US-026 AC9). Conflict.** D-092 (1) and the TASK-022 brief ask for status chips "with their icons". D-077 (4), decided by the BO at the revision 4 review, says the status filter chips show names only. The signed-off build shows icons. Suggested default: keep icons (signed off, D-094); the BO confirms that D-077 (4) is superseded for the filter chips.

## 5. Assumptions and deviations (recorded, not invented)

- **Rule ID for DEF-005.** The brief asked for "(rev 5, CR-0x)" on every new AC. DEF-005 is a defect, not a CR, so its AC (US-025 AC7) is marked "(rev 5, DEF-005)".
- **Superseded AC.** US-024 AC2 ("zooming in to street level") is kept as text and marked "replaced by AC8", because "street level" has no measurable value. AC8 uses the 1:50,000 switch point.
- **Tolerance for the login split.** The spec states 42% and 58% of the page width. No tolerance is written; QA should measure the two columns against those values (a tolerance, if wanted, is for the Lead to set).
- **Percentages on the dashboard.** Rounded half up to whole percent, as built (`share()` in `chartMath.ts`). Stated in US-032 AC8 as "as built".
- **Popup empty values.** A missing district or municipality shows "—", as built (`MapAssetCard.tsx`). Stated in FR-028 and US-025 AC8.
- **Decision-log dates.** D-091 to D-095 are dated 2026-12-15, later than the date of this session (2026-12-12). I used the decision IDs and text as they are; the date in the revision header refers to the sign-off (D-094), not to today.

## 6. Quality gate (user-stories-ac, run on the changed set)

| Issue | Severity | Fix |
|---|---|---|
| Conflict between D-092 (4) and the monthly columns as built | High | Q-076 (Lead to decide). Spec records the built behaviour. |
| Conflict between D-077 (4) and the chip icons as built | High | Q-079 (Lead to BO). Spec records the built behaviour. |
| D-080 vs D-092 on the dashboard municipality block | Med | Q-077 (Lead). US-032 AC11 follows D-092. |
| "Markers drawn on top of each other" has no number in the decisions | Med | Q-078 (Lead). 12 px recorded as built. |
| "about" and "short" in two login ACs (not testable) | Low | Fixed: 42% / 58% and "an image band at the top". |
| US-026 AC9 said "label" only; FR-058 says label and icon | Low | Fixed: label and icon, Q-079. |
| Brief asked TC column to be replaced by the range; amended rows keep old TC refs | Low | Appended the range; QA refines in `test-cases.md`. |

Result: **Ready for Lead review**, with the two High items (Q-076 and Q-079) to be decided before approval. Neither changes a requirement's wording beyond what the build does; both change only which of two sources wins.

## 7. What QA can start on now

- FR-058, FR-059, FR-060 and every new or amended AC, with the message keys in `glossary-additions.md` (Revision 6).
- Exact values in the ACs: 1:50,000 (≤ 1:50,000 means single markers), 12 px stacking, 42% / 58%, 768 px and 1024 px, the dashboard sample data of US-032 AC1 (50%, 30%, 20%), and the popup field order of US-025 AC8.
- Test cases TC-471 to TC-520 are QA's (TASK-027).
