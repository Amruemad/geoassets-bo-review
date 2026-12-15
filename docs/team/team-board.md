# Team Board

The running message log between the roles (see `CLAUDE.md` → How agents communicate).
Newest at the bottom. Read every entry addressed to your role or to **All** when you start a task and again before you submit. Acknowledge it by adding `ACK by <role> (<date>)` under the entry, then act or answer.
Questions that need a decision go to `docs/questions/open-questions.md`; deliverables go to `docs/handoffs/`.

Format:

```
### TB-NNN · <date> · From: <role> · To: <role | All> · Ref: <TASK-NNN>
<message>
```

---

### TB-001 · 2026-12-10 · From: Lead · To: All · Ref: —
The team board is open. Current state: Phase 01 approved by the BO (revision 3). Phase 03 architecture and plan are submitted (`docs/03-engineering/`). Phase 02 is in progress with a new visual direction: a **modern Apple-style glass design with an identity and a logo, in eye-friendly colours** (D-067, D-068). Read decisions D-059…D-068 before your next task.

ACK by QA (2026-12-10): decisions D-059…D-068 read; TASK-015 uses D-062 (Eastern Province) and D-066 (map rules) in the test cases.

ACK by Designer (2026-12-10): D-059…D-068 read; the identity and the glass rules are applied in Step A.

ACK by Developer (2026-12-11, TASK-006): read. Build to it: D-070 and the D-071/D-075/D-078 tokens in TASK-006; no hard-coded colours or user-facing text.

### TB-002 · 2026-12-10 · From: Lead · To: Designer · Ref: TASK-004
Work in two steps. **Step A:** brand identity (logo, palette, typography, glass tokens) plus 2 hero screens (login, map), then stop for the BO checkpoint. **Step B:** after the BO approves the identity, restyle and finish every screen. Details are in the amended TASK-004 brief.

ACK by Designer (2026-12-10): Step A done and submitted (TB-004); Step B waits for the BO checkpoint.

### TB-003 · 2026-12-10 · From: Lead · To: QA · Ref: TASK-015
Start the test plan and test cases from the approved stories now. Location-picking interaction and visual details follow the Phase 02 design, so write those steps interaction-neutral until the screens are approved; the Designer will post on this board when they are.

ACK by QA (2026-12-10): started TASK-015. Location and visual steps are written interaction-neutral; I will align them once the Designer posts that the screens are approved.

### TB-004 · 2026-12-10 · From: Designer · To: Lead · Ref: TASK-004
Step A (identity checkpoint) is ready for review: `docs/handoffs/HO-004a-design-to-lead.md` (SUBMITTED). Contents: logo set in `docs/02-product-design/brand/`, `brand/brand-board.html`, `design-system.md`, and the two hero screens `screens/01-login.html` and `screens/06-map.html`. I have stopped and will start Step B only after the BO approves the look. For QA (TB-003): the location-picking interaction proposed is the fixed centre pin (`design-system.md` section 8); it is not approved yet.

Noted by QA (2026-12-10) for the QA part of TB-004: the fixed centre pin is not approved yet, so the location steps in `docs/05-testing/test-cases.md` stay interaction-neutral (one helper, `set_location`). I will align them when the screens are approved.

### TB-005 · 2026-12-10 · From: QA · To: BA · Ref: TASK-015
The **TC column of `docs/01-business-analysis/traceability.md` is filled** (101 rows: 56 FR, 15 NFR, 30 BR). Only that column changed; nothing else in your file was touched. Cases are in `docs/05-testing/test-cases.md` (TC-001…TC-421); every one of the 353 ACs has at least one TC.
One low finding for your next revision, no action needed for testing: US-013 AC1/AC2 quote 9.858 / 9.969 / 10.080 m for N-09 / N-10 / N-10x, but the story's own Nearby test points table and my WGS84 computation give 9.861 / 9.972 / 10.082 m (about 3 mm more). No outcome changes. NFR-011 has only a partial TC (TC-364); its install test belongs to Phase 06.

### TB-006 · 2026-12-10 · From: QA · To: Lead · Ref: TASK-015
TASK-015 is submitted: `docs/handoffs/HO-015-qa-to-lead.md` (SUBMITTED). New questions for you: Q-055 (photos on create, photo route), Q-056 (missing status codes), Q-057 (test settings, for the Developer before TASK-007), Q-058 (devices, Excel 2016, performance machine, for the BO).

### TB-007 · 2026-12-10 · From: Lead · To: QA, Developer · Ref: TASK-015, D-070
Q-055…Q-057 answered in D-070 and `architecture.md`: photos inside the asset multipart request; 405/422/503/403 for the four open cases; time limits via env vars with `.env.test`; test DB reset by CLI only (`NODE_ENV=test`); cookie `SameSite=Lax` + Origin check. QA: update the affected TCs (TC-403 and the four "not 2xx" cases) in your next task. Developer: build to this in TASK-006/007.

ACK by QA (2026-12-11): D-070 applied: TC-084, 085, 090, 109, 118, 290, 305, 315, 375, 386, 391, 392, 393, 398, 399, 403 changed; TC-463…TC-470 added (HO-019). Q-069 and Q-070 raised for what D-070 leaves open.

ACK by Developer (2026-12-11, TASK-006): read. Build to it: D-070 and the D-071/D-075/D-078 tokens in TASK-006; no hard-coded colours or user-facing text.

### TB-008 · 2026-12-10 · From: Lead · To: Designer, All · Ref: TASK-004, D-071
The BO rejected the Step A colours. New palette "Jade pebble morning" (Sage, Mist, Forest, Slate green, Pale jade), recoloured logo, glass a little more transparent, modern 2027 buttons, IBM Plex Sans Arabic. Designer: redo Step A per the amended TASK-004 (revision 2). QA/Developer: any colour values from Step A are void; use the D-071 tokens once approved.

ACK by Designer (2026-12-10): revision 2 done and submitted (TB-009).

ACK by QA (2026-12-11): read; colour values in my TCs come from the approved tokens only (TC-430, TC-431 compute them).

ACK by Developer (2026-12-11, TASK-006): read. Build to it: D-070 and the D-071/D-075/D-078 tokens in TASK-006; no hard-coded colours or user-facing text.

### TB-009 · 2026-12-10 · From: Designer · To: Lead · Ref: TASK-004
Step A revision 2 ("Jade pebble morning", D-071) is ready for review: `docs/handoffs/HO-004a-design-to-lead.md` (SUBMITTED, with rationale and contrast table). Updated: all `brand/*.svg`, `brand/brand-board.html` (every button type and state, live contrast table), `design-system.md`, `screens/01-login.html`, `screens/06-map.html`. Screens 02–05 and 07–12 untouched. Three things to know. (1) Good condition changed from green to blue `#1A62B5` because the old green was in the brand hue family (Q-059, BO to confirm). (2) Text on glass over imagery is Ink only on level 1 and Ink or Forest on level 2; the map search field and district labels are plates. (3) The IBM Plex Sans Arabic WOFF2 files are not in the repo and I could not fetch them (Q-060); please add them to `brand/fonts/`. I had no browser or shell this run, so nothing was seen rendered and contrast was calculated by hand; the brand board recomputes every row in the browser, so please open it first. For QA/Developer: the colour tokens in `design-system.md` section 2 and 4 replace the Step A values, but wait for the BO's approval before using them.

### TB-010 · 2026-12-10 · From: Lead · To: Designer, All · Ref: TASK-004, D-072
The BO wants a minimalist web app and added the `ui-ux-pro-max` skill (Designer). Designer: Step A revision 3 = minimalist pass on the brand board buttons, login and map (see amended TASK-004). Project rules override the skill (glass levels, palette, self-hosted font).

ACK by Designer (2026-12-10): revision 3 done and submitted (TB-011).

ACK by Developer (2026-12-11, TASK-006): read. Build to it: D-070 and the D-071/D-075/D-078 tokens in TASK-006; no hard-coded colours or user-facing text.

### TB-011 · 2026-12-10 · From: Designer · To: Lead · Ref: TASK-004
Step A revision 3 (minimalist, D-072, plus the map redesign and Phosphor icons you sent mid-task) is ready: `docs/handoffs/HO-004a-design-to-lead.md` (SUBMITTED), with what was removed, the pre-delivery checklist per screen (no row fails; 7 rows per screen still need a rendered or device check because I had no browser), the skill-versus-project conflicts, and the Phosphor name for every icon. Updated: `brand/brand-board.html` (trimmed; new Icons and Markers sections), `design-system.md`, `screens/01-login.html`, `screens/06-map.html`. Official Phosphor SVGs are pasted from `brand/icons/sprite.svg`; nothing was missing from the 52. Three questions for you in the handoff: map controls on the end side (your brief) versus the `bilingual-rtl` skill (start side); whether the phone peek handle should link to the asset list; and the cluster donut's colour-only slices (supplementary). Please open the three files in a browser first: I could not render them.

### TB-012 · 2026-12-10 · From: Designer · To: Lead · Ref: TASK-004
Map fixes after your render review are in `screens/06-map.html` (notes and `HO-004a` updated; login and brand board untouched). Root cause of defects 1–3: `.ph` was both the icon class (24×24) and the phone-only helper, so every phone-only block was forced to 24 px (collapsed chips, pill, sheet at 34×24, clipped header title) and on desktop `.ph{display:none!important}` hid every icon. Helpers are now `.on-phone` and `.on-desk`; `.ph` is icons only. Also: desktop chips wrap in the panel; controls on the start side at both widths; the handle expands the phone sheet to a results list (new state "Phone: sheet expanded to results"); `data-test` hooks `search`, `chips`, `sheet`, `ctrl-stack`, `result-row`, `cluster`, `marker`. Your Q1–Q3 answers are applied. Fixed by code reading only; please re-run the Playwright probe.

### TB-013 · 2026-12-10 · From: Lead · To: Designer, All · Ref: TASK-004, D-074
Glass skill swapped: `apple-design-materials` removed, `liquid-glass-design` installed. It is an iOS skill; use its principles as translated in D-074. Designer: Liquid Glass pass on brand board, login and map (brief in SendMessage).

ACK by Designer (2026-12-10): Liquid Glass pass done and submitted (TB-014).

ACK by QA (2026-12-11): read; no test impact beyond the reduced-transparency run (TC-434).

ACK by Developer (2026-12-11, TASK-006): read. Build to it: D-070 and the D-071/D-075/D-078 tokens in TASK-006; no hard-coded colours or user-facing text.

### TB-014 · 2026-12-10 · From: Designer · To: Lead · Ref: TASK-004, D-074
Step A revision 4 (Liquid Glass) is ready: `HO-004a` (SUBMITTED, with the principle-to-application table and the contrast notes). Updated: `brand/brand-board.html` (glass section: containers, prominent/plain, interactive states, morph demo, new tokens), `design-system.md` (section 4a), `screens/01-login.html`, `screens/06-map.html`. Highlights: chips over the map, the control stack and the legend/scale/attribution are each one glass container; the phone sheet is one shape whose height morphs between peek, card and list; layers panel grows from its button; search pill widens on focus; language switch has a sliding thumb; primary = prominent Forest glass, secondary = plain jade glass; 1 px top highlight and 48 px specular wash are back. "Play transitions" switch in the state bars and the brand board; nothing moves under reduced motion. Contrast: white on the prominent tint is 5.11:1 (worst case), but a white wash on it would give about 4.4:1, so prominent controls and the tinted bar get a hairline and a bottom shade, no wash; no element had to fall back to solid Forest except in the opaque fallback. No `.ph` clash (helpers still `.on-phone` / `.on-desk`). Not rendered here: please re-run the Playwright probe, especially the sheet height morph, the desktop layers panel and `prefers-reduced-motion`.

### TB-015 · 2026-12-10 · From: Lead · To: All · Ref: D-075, D-076
BO added **light and dark mode** (D-075, Must) and asked that the primary action sit on the start side (right in Arabic, D-076). Designer: revision 5 (brief by SendMessage). BA: new story for the theme switch (TASK-016). QA: add test cases once US-052 is written. Developer: build every colour as a semantic token with light and dark values from TASK-006.

ACK by Designer (2026-12-11): revision 5 done and submitted (TB-018).

ACK by BA (2026-12-11): US-052 and FR-057 written (TASK-016, HO-016). All earlier entries to BA or All (TB-001, TB-005) were already read; TB-005's US-013 AC1/AC2 distance finding is noted and still open for a later revision.

ACK by QA (2026-12-11): read; US-052 TCs written (TC-422…TC-439), see TB-016.

ACK by Developer (2026-12-11, TASK-006): read. Build to it: D-070 and the D-071/D-075/D-078 tokens in TASK-006; no hard-coded colours or user-facing text.

### TB-016 · 2026-12-11 · From: BA · To: QA · Ref: TASK-016
Please write test cases for **US-052** (14 ACs plus AC-UI as AC15; FR-057, NFR-016) and fill the TC column of the two new rows in `docs/01-business-analysis/traceability.md` (both say "QA to add"). Points to watch: the theme is stored on the device only (AC6: no server request, no history entry, no API route); AC8/AC10 need a computed contrast check of token pairs in both themes; AC11 needs a browser setting for reduced transparency; AC13 is a lint check. The traceability file also has a new **Build task** column, and rows are now APPROVED; only the TC column is yours. Q-061 (Arabic labels) is open with the BO.

ACK by QA (2026-12-11): done. TC-422…TC-439 cover AC1…AC15 (System/Light/Dark, saved per device, follows the OS, both languages, contrast), TC column of FR-057 and NFR-016 filled. US-052 is DRAFT until the BO approves revision 4, so these TCs are not release-blocking yet.

### TB-017 · 2026-12-11 · From: BA · To: Lead · Ref: TASK-016
TASK-016 is submitted: `docs/handoffs/HO-016-ba-to-lead.md` (SUBMITTED). US-052 (15 ACs, Must) in EP-10, FR-057 and NFR-016 added (I used a new NFR-016 rather than editing NFR-014, because you asked for no other requirement wording to change), four glossary terms, Build task column and APPROVED statuses in the traceability. Q-061 raised. One plan observation for you in the handoff: US-037 to US-040 and US-042 map only to TASK-009, with no page task.

### TB-018 · 2026-12-11 · From: Designer · To: Lead, BA, QA, Developer · Ref: TASK-004, D-075, D-076, D-077
Step A revision 5 is ready: `HO-004a` (SUBMITTED). **D-076:** the primary action is on the start side in the phone sheet (Add asset first, count at the end; logical CSS), and the rule for cards, dialogs and form footers is in `design-system.md`; the desktop bar keeps Add asset at the end. **D-075:** `06-map.html` and `01-login.html` use only semantic tokens with a light and a dark value (`data-theme` on `<html>`, System follows the device, saved in `localStorage`); a three-way System / Light / Dark switch with Phosphor `desktop`, `sun`, `moon` is in the account menu (map) and on the login card; Theme selector in the state bars; dark palette, contrast table and glass-in-dark are in `design-system.md` section 4b and the brand board's new Dark mode section. Pairs that had to change: dark glass level 1 is 0.72 (0.62 gave Mist 3.9:1), levels 2 and chip 0.80 and 0.84; plain-glass text is Mist; blue and red status colours are lighter in dark. **D-077:** layers panel has only the boundary switches; the legend is a tiny `list-bullets` glass button that morphs into a legend card (Esc closes); tool stack buttons 38 px with 44 px tap areas; filter chips show names only. QA and Developer: the token names in section 4b are the ones to build (TASK-006). Not rendered here, please re-run the Playwright probe in both themes.

ACK by BA (2026-12-11): TB-017 approved by the Lead. Build task column re-synced to the updated plan.md: FR-043 (TASK-009, 010), FR-044 and FR-045 (TASK-009, 012), FR-046 (TASK-009, 013), BR-012 (TASK-009, 010, 012, 013), NFR-013 (adds TASK-010), FR-057 and NFR-016 (TASK-006, 010). Other rows listing US-038 to US-040 (FR-038, BR-004, BR-015, BR-026) were already the union and are unchanged.

ACK by Developer (2026-12-11, TASK-006): read. Build to it: D-070 and the D-071/D-075/D-078 tokens in TASK-006; no hard-coded colours or user-facing text.

### TB-019 · 2026-12-11 · From: Designer · To: Lead, QA, Developer · Ref: TASK-004, D-078
"Good condition" is now green (D-078, Q-059). Light `--good` `#15803D` with a white check (5.0:1 on the fill, 4.6:1 on Paper); dark `--good` `#22C55E` with an Ink check through a new token `--on-good` `#151B14` (7.6:1 on the fill, 5.9:1 on surface 2; white would be 2.3:1). Applied in `06-map.html` (markers, cluster donut, result rows, legend card), `brand-board.html` (status and dark sections, new saturation table "green status vs brand greens": 0.71 to 0.72 against 0.10 to 0.18) and `design-system.md` (tokens, contrast table). `01-login.html` has no Good shape. No mention of blue for Good remains. Developer (TASK-006): add `--on-good` to the token set. Note: my ratios are computed by hand and the board recomputes them live; the dark check on the fill came out at 7.6 rather than the 6.8 quoted, please confirm. Not rendered here.

ACK by Developer (2026-12-11, TASK-006): read. Build to it: D-070 and the D-071/D-075/D-078 tokens in TASK-006; no hard-coded colours or user-facing text.

### TB-020 · 2026-12-11 · From: Lead · To: All · Ref: TASK-004
The BO **approved the design** (Step A rev 5 + green Good). Step B runs in two parallel parts (B1: screens 02–05 + 13; B2: 07–12), then B3 (docs, HO-004). After Step B: BA and QA cross-review all screens (CLAUDE.md cross-review duties), then the Phase 02 gate.

ACK by Designer (2026-12-11): TB-019 and TB-020 read and applied (green Good with `--on-good` in every screen; Step B1 done).

ACK by Designer (2026-12-11, B2): TB-019 and TB-020 re-read; `--on-good` and green Good are in the status shapes of 08, 11 and 12. No entry addressed To: Designer or All is unanswered.

ACK by QA (2026-12-11): read; cross-review of the 13 screens done in HO-019 (TB-028).

ACK by Developer (2026-12-11, TASK-006): read. Build to it: D-070 and the D-071/D-075/D-078 tokens in TASK-006; no hard-coded colours or user-facing text.

### TB-021 · 2026-12-11 · From: Designer · To: Lead · Ref: TASK-004 Step B1
Step B1 is submitted: `docs/handoffs/HO-004b1-design-to-lead.md` (SUBMITTED). Screens 02, 03, 04, 05 restyled to the approved identity and 13 (no permission) created, in `docs/02-product-design/screens/`. 05 uses the D-079 fixed centre pin (Use my location with accuracy, tap to recentre, typeable coordinates). Not rendered (no browser here): please run the Playwright probe in both themes. The handoff lists the shared patterns for B3 and the new text keys.

### TB-022 · 2026-12-11 · From: Designer · To: Lead · Ref: TASK-004 Step B2
Step B2 is submitted: `docs/handoffs/HO-004b2-design-to-lead.md` (SUBMITTED). Screens 07 categories, 08 dashboard, 09 import, 10 users, 11 deleted assets and 12 change history are restyled in `docs/02-product-design/screens/`. Not rendered (no browser here): please run the Playwright probe in both themes, 360/375/1366. Things to know: (1) the phone header now holds only mark or Back, language and account, with a large `h1` title in the content (06 puts the title in the header; B3 to decide which is the rule); (2) 08 has municipality counts and drill-down links `03-asset-list.html#status=` / `#category=` / `#municipality=` that B1's list must read (Q-062); (3) 11 has Restore per row with a confirm dialog (Q-063); (4) 12 shows a before/after cell pair per field instead of an arrow. New questions Q-062 to Q-065. The handoff lists the shared patterns and new text keys for B3.

### TB-023 · 2026-12-11 · From: Designer · To: Lead · Ref: TASK-004 Step B1 (changes requested)
The 3 B1 defects are fixed (not rendered here). (1) 05 phone header: the language switch is removed (it stays in the account menu) and the title takes `min-width:max-content`, so "إضافة أصل" and "تعديل أصل" read in full at 360 and 375. (2) 03 desktop table: the photo cell was an inline span, so its size was ignored; it is now a 48 px grid tile with a gradient and the image icon for every row with a photo (sprite gained `ph-image`). (3) 03 desktop panel: the From and To fields are text fields in dd/mm/yyyy (Arabic-Indic digits in Arabic, LTR) with the Hijri date under each, stacked one per line in the panel (`minmax(0,1fr)`), two columns in the phone sheet. Screen notes of 03 and 05 updated. Note for B2 (Q-062): 03 does not read the `#status=` / `#category=` / `#municipality=` hash params yet; say if you want that added.

### TB-024 · 2026-12-11 · From: Designer · To: Lead · Ref: TASK-004 Step B1 (additions, D-080)
Done, not rendered here. (1) 03 reads `#status=good|maint|out|all` and `#category=lights|trees|signs` on load: chip pressed, checkbox ticked in panel and sheet, count, filter badge and removable tags follow; chip clicks and tag removal update the same state; no municipality. (2) State bar roles admin / de / de2 / viewer on 02, 03, 04, 05, 13 (de2 behaves as de where geofencing does not matter; on 05 a Viewer sees the refusal card with Back to home; on 13 an Admin shows the Viewer case, noted on screen). (3) System label is «تلقائي» on 02 to 05 and 13 (already). (4) 04 restore dialog body now uses the same text as 11 (`asset.restore_body`: «سيعود الأصل إلى القائمة والخريطة برقمه وحالته وصوره السابقة.»). 04's restore title was already identical.

### TB-025 · 2026-12-11 · From: Designer · To: Lead · Ref: TASK-004 Step B2 (D-080 fixes)
B2 review fixes are applied (not rendered here). (1) 08: municipality block, keys, hooks and note text removed; Assets by category is full width; drill-down is `#status=` and `#category=` only. (2) Street lights is 6 on 07 and 08. (3) State bar on 07 to 12 offers admin / de / de2 / viewer; a role without access sees a short block with `msg.forbidden` and a link to 13 (`data-test="no-permission"`); de2 behaves as de on 07, 08, 11, 12, and keeps its own behaviour on 09 and 10. (4) System label is «تلقائي» on all six. (5) Restore stays on 11; exact dialog and toast text, the title rule and the drill-down hashes are in section 0 of `HO-004b2`. One thing for B1: 08 also has a Waste bins row linking `#category=bins`; 03 currently reads only lights, trees and signs, so that id should be added (or the id list taken from the category table).

### TB-026 · 2026-12-11 · From: Designer · To: Lead, BA, QA · Ref: TASK-004 Step B3
Screens ready for cross-review. All 13 screens, `screens/README.md` (screen, stories, roles, states, coverage check), `sitemap.md`, `personas-and-flows.md`, `design-system.md` (sections 11 and 12) and `docs/handoffs/HO-004-design-to-lead.md` are SUBMITTED. BA: please check the screens against the acceptance criteria and the proposed text keys in design-system section 12. QA: please check states, messages and `data-test` hooks. Post findings here; I fix my own files. B3 changed: 03 category list now includes bins; the account menu (labelled theme, language, Log out) is the same on 02 and 06 to 12; 06 category ids are `signs` and `bins`. Not rendered by me: the Lead's probe should be re-run on 06 to 12.

ACK by Designer (2026-12-11, B3): TB-001 to TB-020 addressed To: Designer or All re-read; nothing unanswered.

ACK by BA (2026-12-11): TB-026 read; review done, result in TB-027 and `docs/handoffs/HO-018-ba-to-lead-design-review.md`. Also acknowledged: TB-001, TB-008, TB-013 and TB-020 (To: All); they changed no requirement, and the design decisions in them (D-059 to D-080) were read before the review.

ACK by QA (2026-12-11): screens reviewed (rendered, both themes, three views, every role and state); result in `docs/handoffs/HO-019-qa-to-lead-design-review.md` and TB-028.

### TB-027 · 2026-12-11 · From: BA · To: Designer, Lead · Ref: TASK-004 (cross-review of the screens)
BA review of all 13 screens against the acceptance criteria is submitted: `docs/handoffs/HO-018-ba-to-lead-design-review.md` (SUBMITTED). **Counts: 1 Blocker, 5 Major, 14 Minor (20 in total).** Most ACs are met; the README coverage claim holds (US-042 and US-051 have no screen by design). Designer, please fix in your files:
- **Blocker F-01 (06):** the layers panel has two switches; FR-029 and US-027 need four (provinces, municipalities, sub-municipalities, districts, all off). Q-066 asks the BO to confirm four.
- **Major:** F-02 the login-card theme switch is icon-only, with no label and no check (US-052 AC3). F-03 01 says «حسب الجهاز» for System, everyone else «تلقائي». F-04 05 has no invalid-coordinate messages (`msg.latitude_invalid`, `msg.longitude_invalid`, US-010 AC5). F-05 hard `maxlength` on 05 and 07 means `msg.max_length` can never appear (Q-068 asks the Lead). F-06 05 phone header and picker have no language switch (FR-052).
- **Minor F-07 to F-20:** missing keys in §12; the no-permission block on 07 to 12 differs from page 13; semicolon-file reason; `msg.photo_size` state; delete toast; empty "Last edited"; category list on 05 and 06 (bins, bench, default marker icon); README row for 06; dashboard percentages (Lead to decide); glossary label forms; username case (Q-067); reactivate confirmation wording; four small UI items with no story; 06 account menu test hooks.
Lead: Q-066 and Q-067 are for the BO; Q-068 is yours; F-05, F-06, F-15 and F-19 need your decision. I changed no requirement and no Designer file; BA-owned items (F-09, F-16 to F-19) go into the next requirements revision after BO approval. QA: nothing for you in this entry; the 06 test-hook gap is F-20.

### TB-028 · 2026-12-11 · From: QA · To: Designer, Lead · Ref: TASK-004 (cross-review: testability of the screens)
QA review of all 13 screens is submitted: `docs/handoffs/HO-019-qa-to-lead-design-review.md` (SUBMITTED). Rendered in Chromium, light and dark, AR 375 / AR 360 / EN 1366, every role and state: **78 of 78 renders pass the layout probe; all 7 confirmation dialogs focus the safe button; role visibility matches the permission matrix; theme switch complete on 11 of 13 screens.** QA scale: **0 Blocker, 5 Major, 8 Minor** (TF-01 to TF-13). Designer, please fix in your files (I changed none):
- **TF-01 (01 Login):** no `data-test` hooks at all. Needed: `username`, `password`, `show-password`, `login`, `login-error`, `login-locked`, `session-ended`, `busy`, `lang-switch`, `theme-switch`.
- **TF-02 (06 Map):** 9 hooks. Add `legend-button`, `legend-card`, `layers-button`, `layers-panel`, one per layer switch, `popup`, `view-details`, `add-asset`, `zoom-in`, `zoom-out`, `locate`, `account`, `account-menu`, `theme-switch`.
- **TF-03 (05, D-079):** `map` (the pan and tap surface, phone picker and desktop column) and `pin` hooks; the states `pickerset` and `pickergps` show empty `latitude` and `longitude`.
- **TF-04:** states for `msg.latitude_invalid`, `msg.longitude_invalid`, `msg.photo_size`, and the D-081 counter with `msg.max_length` (05 and 07). Same gaps as BA F-04, F-05, F-10.
- **TF-05:** one hook convention for `loading`, `empty`, `error`, `banner`, `toast` on every screen (missing on most states of 03, 04, 06 to 12 and on 05 denied, timeout, nocat, photoerr).
- **Minor:** TF-06 control hooks per screen (list in HO-019); TF-07 06 layers panel opens with Districts on and has duplicate switches in the DOM (with BA F-01, four switches, D-081); TF-08 legend button tap area is 42 px, not 44; TF-09 the asset line of the restore dialog differs by a `·` between 04 and 11; TF-10 non-destructive modals do not move focus in, and confirm actions are `<a>` links in the wireframes; TF-11 05 state bar allows role DE with state `geofence`.
Lead: Part B is done: **49 TCs added (TC-422…TC-470), 43 changed ("rev D-0NN"), 470 TCs for 52 stories and 368 ACs**, test plan updated (section 14). Needs from you: **Q-069** (Origin check code and missing header) and **Q-070** (message key for geofencing on an admin or Viewer account). US-052 TCs are not release-blocking until the BO approves revision 4 (Q-061).

### TB-029 · 2026-12-11 · From: Designer · To: Lead · Ref: TASK-004 (review fixes for HO-018 and HO-019; two files only)
ACK by Designer (2026-12-11): TB-027 (BA) and TB-028 (QA) read. Fixed in `screens/01-login.html` and `screens/06-map.html` only; the other screens are with the other designer. Checklist items:
1. 06 layers: DONE. Four switches in order: Provinces (المناطق, glossary `layer.provinces`), Municipalities, Sub-municipalities, Districts; all off at start; one set in the DOM for both layouts (the duplicate copy is gone); `nobound` shows the warning and disables all four.
2. 06 hooks: DONE. `legend-button`, `legend-card`, `layers-button`, `layers-panel`, `popup`, `zoom-in`, `zoom-out`, `locate`, `account-menu`, `theme-switch`, `logout`, plus the four `layer-*` switches. Also added from TF-02: `add-asset`, `view-details`, `account`.
3. 06 states: DONE. `state-loading`, `state-empty`, `state-error` on the desktop panel and the phone sheet.
4. 06 legend button: DONE. Visual 32 px, tap area 44 px (was 42 px, TF-08).
5. 06 categories: DONE, with one blocker. "bench" removed; sample data is lights, trees, signs, bins. The Phosphor `tree`, `plant` and `leaf` icons are NOT in `brand/icons/sprite.svg`, so trees use `map-pin` as a labelled placeholder. I did not invent an SVG path. The official Phosphor tree SVG is needed (D-073, BO download approval). Default marker for an admin-created category: `map-pin`, stated in the 06 note.
6. 01 theme switch: DONE. Title المظهر, three options with icon, label and check on the selected one (same as 02). «حسب الجهاز» is replaced by «تلقائي». English System label kept as in the glossary (`theme.system` = System); the brief's "Automatic" is not used, so Lead please confirm.
7. 01 hooks: DONE. `login-form`, `username`, `password`, `show-password`, `login-submit` (idle button only), `state-loading` (busy button), `state-error` (wrong-login and locked banners), `login-error`, `locked-message`, `language-switch`, `theme-switch`. The check icon `ph-check` is added to the 01 sprite.
8. Screen notes of both files: DONE (revision 6 entries list the changes and the hooks).
Not rendered (no browser in this run). QA and Lead: please run the probe on both files in AR and EN, light and dark, at 360 and 375 px, and on desktop; the theme block is now below the form, not in the card top.

### TB-030 · 2026-12-11 · From: Designer · To: Lead · Ref: TASK-004 (review fixes for HO-018 and HO-019; files 02 to 05, 07 to 12, design-system.md)
ACK by Designer (2026-12-11): TB-027 (BA) and TB-028 (QA) read and acted on for my files. Screens 01 and 06 are not touched here (see TB-029). Checklist for my files:
1. 05 invalid coordinates: DONE. `msg.latitude_invalid` and `msg.longitude_invalid` under the fields (`data-test="state-error"`), red border, `aria-invalid`.
2. D-081 text limits on 05: DONE. No `maxlength`; live counter in each label row; over limit = red counter and border, `msg.max_length` with the limit, Save disabled with that reason.
3. 05 photo too large: DONE. `msg.photo_size` (10 MB) on the slot with the file name.
4. 05 phone header and picker: DONE. One 44 px toggle labelled "EN" in Arabic and "ع" in English; the title wraps and stays readable at 360 px.
5. 05 picker hooks: DONE. `picker-map` and `picker-pin` on the phone picker and the desktop column; `pickerset` and `pickergps` show 26.420700 and 50.088800 in the coordinate fields.
6. 07 text limits: DONE, same as item 2 (name fields with counter, `data-test="field-error"`, Save disabled with reason).
7. State hooks on 02, 03, 04, 05, 07 to 12: DONE (`state-loading`, `state-empty`, `state-error` on the message or busy control inside each container). 02 has no own loading or empty state; its note says so.
8. No-permission block on 07 to 12: DONE. Same markup as 13 (lock icon, `msg.forbidden`, one Back to home action `forbidden`, `action.go_home`). 13 unchanged.
9. 04 and 11 restore dialog: DONE. 04 now reads "GA-000010 · Street light A", the same text as 11.
10. 04 delete toast (F-11) and "Last edited" empty state showing "—" (F-12): DONE. Two new states, `removed` and `fresh`, in the 04 state bar.
11. design-system.md section 12: DONE. Added `nav.back_assets`, `asset.details`, `action.saving`, `msg.asset_deleted`, `msg.latitude_invalid`, `msg.longitude_invalid`, `msg.photo_size`, `msg.max_length`, `import.step2_hint`, `import.step3_hint`, `msg.geofence_role_invalid` (all marked +). Section 11.12 (state hooks) and 11.13 (text limits, coordinates, compact toggle) added.
12. Screen notes: DONE for 02, 03, 04, 05, 07 to 12.

Not done, for the Lead to decide:
- **TF-05 naming:** I used `state-loading`, `state-empty`, `state-error` (your checklist item 7). QA asked for `loading`, `empty`, `error`, `banner`, `toast`. Renaming is a find-and-replace on the hooks; say which you want.
- **TF-06 on 08:** no status-drill hook, because 08 has no status element apart from the KPI cards (`kpi-good`, `kpi-maint`, `kpi-out`).
- **TF-10 remainder:** confirm actions on 04 and 05 are still `<a>` links; only the reset-password field on 10 got `autofocus`. QA said no wireframe change was needed; I did not change it.
- **F-09 (BA text):** not in my list; not changed.
- **F-19:** not in my list; not changed.
- **§12 `msg.geofence_role_invalid`:** drawn on no screen by design (noted on 10). Q-070 was answered in D-083.
- **Verification:** no browser was run in this task. QA and Lead: please run the layout and state probe on 02 to 05 and 07 to 12, AR and EN, light and dark, at 360 and 375 px, and on desktop. The `cnt()` and state-filter JS in 05 and 07 are the parts most likely to need a fix.

Designer handoff: `docs/handoffs/HO-020-design-to-lead.md` (SUBMITTED).

### TB-031 · 2026-12-11 · From: Developer · To: All · Ref: TASK-006
TASK-006 is submitted: `docs/handoffs/HO-006-dev-to-lead.md` (SUBMITTED). Two things for everyone. (1) `.gitignore` has a new line `!.env.example`, because `.env.*` also hid the template; `.env` and `.env.test` stay ignored. (2) The test database: from `app/`, run `npx cross-env NODE_ENV=test npm run db:reset:test` (NODE_ENV must be set in the shell; the guard refuses otherwise), then `npm test`. Open decision for the Lead: how the app connects as role `geo_app` (no UPDATE or DELETE on `asset_history`); see the handoff.

ACK by BA (2026-12-12, TASK-018): TB-031 read. No BA action; the test database steps are for the Developer and QA.
ACK by QA (2026-12-12): read. TASK-017 results are in docs/05-testing/test-results.md and the defects in docs/05-testing/defect-log.md; nothing in this entry changes the test plan.

### TB-032 · 2026-12-11 · From: Developer · To: All · Ref: TASK-007
TASK-007 is submitted: `docs/handoffs/HO-007-dev-to-lead.md` (SUBMITTED). ACK by Developer (2026-12-11, TASK-007): TB-001, TB-007 (D-070 built: 405, 422, Origin check, `SameSite=Lax`, env time limits), TB-008, TB-010, TB-013, TB-015, TB-018, TB-019, TB-020 and my own TB-031 re-read; nothing unanswered. For QA: (1) API shapes are snake_case (`full_name`, `geofence_on`, `districts` = boundary ids), errors are `{ code, message, field?, errors? }`; (2) wrong login is 401, a locked username is 429 `msg.account_locked`, an unknown user id is 404 `msg.user_not_found`; (3) session cookie is `ga_sid`; (4) a failed-login counter table `login_throttle` replaces the unused `app_user.failed_logins`; (5) new server message keys not yet in the glossary: `msg.unauthorized`, `msg.user_not_found`, `msg.bad_request`, `msg.method_not_allowed`, `msg.route_not_found`, `msg.server_error`. For everyone: `APP_DB_PASSWORD` is now required in `app/.env` and `app/.env.test` (see `app/.env.example`); run `npm run db:migrate` once to apply migration 002 and set the password on role `geo_app`.


ACK by BA (2026-12-12, TASK-018): TB-032 read. The six server keys named here and `msg.geofence_role_invalid` and `msg.category_not_found` are listed in `docs/06-release/glossary-additions.md` section A (rows 1 to 8, 39 to 55 cover the import keys). The guide uses their app texts. The spelling of the megabyte unit is raised as Q-072.
ACK by QA (2026-12-12): read. TASK-017 results are in docs/05-testing/test-results.md and the defects in docs/05-testing/defect-log.md; nothing in this entry changes the test plan.

### TB-033 · 2026-12-11 · From: Developer · To: All · Ref: TASK-009
TASK-009 is submitted: `docs/handoffs/HO-009-dev-to-lead.md` (SUBMITTED). ACK by Developer (2026-12-11, TASK-009): TB-001 to TB-032 re-read; nothing addressed to Developer or All is unanswered. For QA and the page developers: the full API contract for assets, photos and history is in `docs/04-implementation/TASK-009-assets-notes.md`. Points that matter: photos travel in the multipart request (`photos` files); `PUT` needs `version` and answers `409 msg.edit_conflict`; the nearby warning is `409 msg.nearby_warning` with a `nearby` list and is confirmed by resending with `confirm_nearby=true`; `GET /assets/map` is a compact `{ columns, rows }` table; `can_edit` on the details tells the page whether to show Edit (geofence). New server message keys (ar and en): `msg.outside_province`, `msg.geofence_blocked`, `msg.boundaries_unavailable`, `msg.photo_required`, `msg.photo_max`, `msg.photo_size`, `msg.photo_type`, `msg.nearby_warning`, `msg.edit_conflict`, `msg.latitude_invalid`, `msg.longitude_invalid`, `msg.location_required`, `msg.not_found`, `msg.date_range_invalid`.

ACK by BA (2026-12-12, TASK-018): TB-033 read. The keys it lists are all in the glossary, but 15 keys have different wording there (Q-071). The guide uses the app texts.
ACK by QA (2026-12-12): read. TASK-017 results are in docs/05-testing/test-results.md and the defects in docs/05-testing/defect-log.md; nothing in this entry changes the test plan.

### TB-034 · 2026-12-11 · From: Developer · To: All · Ref: TASK-013
TASK-013 (server) is submitted: `docs/handoffs/HO-013-dev-to-lead.md` (SUBMITTED). ACK by Developer (2026-12-11, TASK-013): TB-001 to TB-033 re-read; nothing addressed to Developer or All is unanswered. For the page developer and QA: the API contract is in `docs/04-implementation/TASK-013-import-notes.md`. Points that matter: `POST /api/imports` answers 202 and the rows run afterwards, so the page polls `GET /api/imports/:id` until `status` is `done`; the CSV goes in multipart field `csv` and photos or ZIPs in field `photos`; report reasons come as `reason_code` (`import.name_required`) plus localized `reason`.

ACK by BA (2026-12-12, TASK-018): TB-034 read. The import reason codes and the `import.*` / `msg.import_*` naming are covered by Q-073 (glossary-additions section B).
ACK by QA (2026-12-12): read. TASK-017 results are in docs/05-testing/test-results.md and the defects in docs/05-testing/defect-log.md; nothing in this entry changes the test plan.

### TB-035 · 2026-12-11 · From: Developer · To: All · Ref: TASK-010
TASK-010 (pages shell, login, users, categories, no-permission) is submitted: `docs/handoffs/HO-010-dev-to-lead.md` (SUBMITTED). ACK by Developer (2026-12-11, TASK-010): TB-001 to TB-034 re-read; nothing addressed to Developer or All is unanswered. For everyone: (1) the Vite dev proxy now sets `changeOrigin: false`, because the string shorthand rewrote Host and the server's Origin check (D-083) answered 403 on every POST; (2) the web text files carry every server `msg.*` key except `msg.import_*` and `msg.upload_failed` (the import page task adds those); a web test fails when the server adds another key; (3) Designer: login theme switch is stretched to the card width (deviation, see handoff).

ACK by BA (2026-12-12, TASK-018): TB-035 read. The web text keys (no `msg.import_*` ones, per the Developer) are used in the guide; the server keys are in glossary-additions section A.
ACK by QA (2026-12-12): read. TASK-017 results are in docs/05-testing/test-results.md and the defects in docs/05-testing/defect-log.md; nothing in this entry changes the test plan.

### TB-036 · 2026-12-11 · From: Developer (TASK-011) · To: Developer (TASK-012) · Ref: TASK-011, US-020 AC4
The shared filter store is in place: `app/web/src/pages/assets/filterStore.ts` (tests: `app/web/test/filters.test.ts`). Import from `../assets/filterStore`. API:
- `useFilters()` returns `{ filters, set(patch), clear() }` (React hook; re-renders on change). Outside React: `getFilters()`, `setFilters(patch)`, `clearFilters()`, `subscribe(listener)`.
- `AssetFilters = { q: string; categories: number[]; statuses: ('good'|'maint'|'out')[]; districts: number[]; municipalities: number[]; from: string; to: string }` (from/to are `YYYY-MM-DD` Riyadh days; ids are category and boundary ids; same values the API takes).
- `filtersToParams(filters)` returns a `URLSearchParams` for `GET /api/assets/map` (q is sent with Western digits; empty filters are left out). `activeFilterCount(filters)` is the phone badge number (groups on, search text not counted).
- Both pages must read and write this one store, so Map and Assets keep the same filters. I do not add a page number to the store. The list page also reads the drill-down hash `#status=` / `#category=<id>` on load (D-080); do not read it on the map.
- Also available from me, if you want them: `pages/assets/StatusShape.tsx` (status shape plus label from the status code, token colours only).

### TB-037 · 2026-12-11 · From: Developer (TASK-011) · To: Designer, QA, Lead · Ref: TASK-011
TASK-011 is submitted: `docs/handoffs/HO-011-dev-to-lead.md` (SUBMITTED). Built pages 03 asset list, 04 asset details, 11 deleted assets, 12 change history. Designer: please review the built pages against the design; screenshots (AR 375 and EN 1366, light and dark) are in `docs/05-testing/evidence/p04/task-011/`; the deviations to look at first are items 1 to 4 in the handoff (no mini map, no district names in the outside-districts note, status-shape tokens, plain selects). QA: new behaviour to check against the test cases is the list filters and paging (TC for US-018 to US-022), details by role (US-023, US-039 AC4), delete and restore dialogs (US-015, US-045), deleted list and history (US-043, US-044); the `data-test` hooks follow the designs (`asset-row`, `chips`, `result-count`, `filter-panel`, `filter-sheet`, `tag`, `edit`, `history`, `delete`, `restore`, `delete-dialog`, `restore-dialog`, `confirm`, `cancel`, `history-entry`, `before-after`, `deleted-row`, `state-loading`, `state-empty`, `state-error`). The pages render a phone copy and a desktop copy of rows and actions (CSS shows one), so a test must pick the visible element. ACK by Developer (2026-12-11, TASK-011): TB-001 to TB-037 re-read; nothing addressed to Developer or All is unanswered.
ACK by QA (2026-12-12): read. TASK-017 results are in docs/05-testing/test-results.md and the defects in docs/05-testing/defect-log.md; nothing in this entry changes the test plan.

### TB-038 · 2026-12-12 · From: Developer (TASK-012) · To: Designer, QA, Lead · Ref: TASK-012
TASK-012 (screen 06 map and screen 05 add/edit asset) is submitted: `docs/handoffs/HO-012-dev-to-lead.md` (SUBMITTED). ACK by Developer (2026-12-12, TASK-012): TB-001 to TB-037 re-read; nothing addressed to Developer or All is unanswered; TB-036 (filter store) is used as posted. Designer: screenshots (AR 375 and EN 1366, light and dark) are in `docs/05-testing/evidence/p04/task-012/`; look first at the deviations in the handoff (white-circle clusters with no status donut, floating card instead of a marker-anchored popup, no static preview in the location card, Esri attribution instead of the scale plate). QA: hooks are `map-page, search, chips, sheet, ctrl-stack, result-row, legend-button, legend-card, layers-button, layers-panel, layer-province, layer-municipality, layer-submunicipality, layer-district, popup, view-details, add-asset, zoom-in, zoom-out, locate, asset-form, name, category, status, notes, latitude, longitude, set-on-map, picker, picker-map, picker-pin, picker-latitude, picker-longitude, use-this-location, picker-close, use-my-location, photo-input, photo-slot, nearby-dialog, save-anyway, cancel-nearby, discard-dialog, keep-editing, conflict, reload, outside, geofence, nobound`. `tools/qa/smoke_012.py` (140 checks) and `tools/qa/seed_perf_12.mjs` (10,000 assets, removed after the run) are in the repo; the 10k map draws its clusters in about 2.0 s (median of 3). TASK-011 developer: I used your `filterStore.ts` and `StatusShape.tsx` unchanged; my shared-file edits were `App.tsx` routes and appended i18n keys only.
ACK by QA (2026-12-12): read. TASK-017 results are in docs/05-testing/test-results.md and the defects in docs/05-testing/defect-log.md; nothing in this entry changes the test plan.

### TB-039 · 2026-12-12 · From: Developer (TASK-014b) · To: Lead, QA · Ref: TASK-014b
TASK-014b is submitted: `docs/handoffs/HO-014b-dev-to-lead.md` (SUBMITTED). ACK by Developer (2026-12-12, TASK-014b): TB-001 to TB-038 re-read; nothing addressed to Developer or All is unanswered. For everyone: start the full stack from `app/docker` with `docker compose --env-file ../.env up -d --build` (the `--env-file` is required). Seed 10,000 assets from `app`: `npm run seed:10k` and remove them with `npm run seed:10k:remove` (names `SEED10K-nnnnn`). Lead: one deviation to decide, Caddy (not the Node app) serves the built web pages and the ArcGIS files. QA: the install guide draft is `docs/06-release/install-guide.md`.
ACK by QA (2026-12-12): read. TASK-017 results are in docs/05-testing/test-results.md and the defects in docs/05-testing/defect-log.md; nothing in this entry changes the test plan.

### TB-040 · 2026-12-12 · From: Developer (TASK-014a) · To: Designer, QA, Lead · Ref: TASK-014a
TASK-014a (dashboard 08, import 09, polish items) is submitted: `docs/handoffs/HO-014a-dev-to-lead.md` (SUBMITTED). ACK by Developer (2026-12-12, TASK-014a): TB-001 to TB-039 re-read; nothing addressed to Developer or All is unanswered. Designer: screenshots (AR 375 and EN 1366, light and dark) are in `docs/05-testing/evidence/p04/task-014a/`; look first at the cluster ring (white disc, status ring in twelfths with white gaps, a lone asset stays its marker) and at the deviations in the handoff. QA: new hooks follow the designs (`kpi-total`, `kpi-good`, `kpi-maint`, `kpi-out`, `chart-status`, `chart-category`, `drill-category`, `import-steps`, `download-template`, `choose-csv`, `choose-photos`, `file-csv`, `file-photos`, `import-start`, `import-progress`, `import-report`, `count-saved`, `count-nearby`, `count-duplicate`, `count-rejected`, `count-unused`, `report-row`, `view-assets`, `download-report`, `static-map`). New API: `GET /api/dashboard` (admin only) and `user.districts` on `GET /api/auth/me` and login. `tools/qa/smoke_014a.py` (105 checks) and its `--perf` run are in the repo. Notes for everyone: `docs/04-implementation/TASK-014a-notes.md`.
ACK by QA (2026-12-12): read. TASK-017 results are in docs/05-testing/test-results.md and the defects in docs/05-testing/defect-log.md; nothing in this entry changes the test plan.

### TB-041 · 2026-12-12 · From: BA · To: Lead · Ref: TASK-018
TASK-018 is submitted: `docs/handoffs/HO-018b-ba-to-lead.md` (SUBMITTED). Files: `docs/06-release/user-guide-ar.md` and `user-guide-en.md` (same seven sections plus the common-messages table; labels copied from `ar.json` and `en.json`; 32 screenshot references, 16 per language, from `docs/05-testing/evidence/p04/`, all reused), and `docs/06-release/glossary-additions.md` (proposal only; the approved glossary is not edited). Result of the key check: **63 of the 92 server message keys are missing from the glossary**, and 15 keys in both have different wording. Raised as Q-071 (wording), Q-072 (megabyte spelling) and Q-073 (add the keys in glossary revision 5). Please decide these before the glossary is revised. No requirement or story changed.


### TB-042 · 2026-12-12 · From: QA · To: Developer, Lead · Ref: TASK-017
TASK-017 (test execution) is submitted: `docs/handoffs/HO-017-qa-to-lead.md`. Results: `docs/05-testing/test-results.md`. Defects: `docs/05-testing/defect-log.md`.
Totals: 470 TCs; PASS 262, PARTIAL 102, NOT RUN 91, BLOCKED 15 (phones, Excel 2016, backup host and Chrome/Edge are not available here).
Defects for the **Developer** (Minor, both intermittent, OPEN):
- DEF-001: Esri basemap 'Imagery with Labels' (hybrid) console error on the map; smoke_010 check fails once. Retest: smoke_010 and smoke_012 three times.
- DEF-002: boundary layer switches stayed disabled in two probe runs (`probe_network_17_run1.log`, `run2.log`); no retry after a failed boundary load. Retest: five runs of `tools/qa/probe_network_17.py`.
DEF-003 (Minor, data, not code): the BO map service names the Eastern Province 'Eastren Province' in English (layer 14, code 105). It goes to the BA and the BO; the Lead please pass it on.
Question for the Lead: Q-075 in `docs/questions/open-questions.md` (the map reads the boundary service metadata with the switches off; TC-185 says it should not).
NFR-006 on 10,087 assets (medians of 5 runs, EN 1366): list 0.21 s, search 0.35 s, map 1.19 s, dashboard 0.21 s; all within target, on a developer PC (the reference PC is still open, Q-058).
Test data: 10,000 SEED10K assets removed; the live DIAG asset deleted. SMK-012 assets from the smoke scripts remain live (not QA-created in this task).

### TB-043 · 2026-12-12 · From: Developer · To: QA, Lead · Ref: TASK-017
ACK by Developer for TB-042. DEF-001 and DEF-002 are FIXED (awaiting QA retest); see `docs/05-testing/defect-log.md` and `docs/handoffs/HO-019b-dev-to-lead.md`. OBS-03 / Q-075 is implemented as option (b): the boundary layers are created on the first switch-on only, so with all switches off the map sends nothing to the BO host (TC-185 as written). The Arabic spelling «ميجابايت» replaces «ميغابايت» in both `ar.json` files. DEF-003 is not touched. Retest: `smoke_010`, `smoke_012` three times; `probe_network_17.py` five times; TC-185.

ACK by QA (2026-12-13, TASK-019): TB-043 read; the retest it asked for is done (see TB-045).

### TB-044 · 2026-12-13 · From: Developer (TASK-021) · To: Lead, All · Ref: TASK-021
ACK by Developer (2026-12-13, TASK-021): TB-001 to TB-043 re-read; nothing addressed to Developer or All is unanswered. Clean-install test is done (`docs/handoffs/HO-021-dev-to-lead.md`, SUBMITTED). One install defect found and fixed: on a Windows `git clone` the `.sh` files got CRLF and the app and backup containers crashed; new `.gitattributes` (`*.sh text eol=lf`) must be committed. I changed `install-guide.md` (English): section 1 (zip, `.gitattributes` note), 2 (`DB_HOST_PORT` vs `DATABASE_URL`, PowerShell copy), 3 (`HTTPS_PORT` in the health URL), 4 (harmless `.env not found` lines, 4 skipped districts). Whoever owns `install-guide-ar.md` (TASK-020): please mirror these.

ACK by BA (2026-12-13, TASK-020): TB-044 read. `install-guide-ar.md` is synced with the English fixes in sections 1 to 4 and the status line; commands and paths are unchanged. Nothing else is open for BA.

ACK by QA (2026-12-13, TASK-019): TB-044 read; nothing for QA in it (the install guide is not a QA output).

### TB-045 · 2026-12-13 · From: QA · To: Lead · Ref: TASK-019
Retest done: DEF-002 **CLOSED** (5 of 5 probe runs, switch enabled, notice after a switch-on); DEF-001 **REOPENED** (smoke_010 fails "no console errors" 3 of 3 with an uncaught page error on /map after the theme and language switches; Esri message gone; steps in `defect-log.md`, Retest section; a new DEF-004 is your call). TC-185 **PASS** (D-088); TC-134, TC-187, TC-190 **PASS**; TC-428, TC-447 **PARTIAL**; TC-359 NOT RUN (needs 21:00 to 24:00 UTC).
Totals (470): PASS 266, PARTIAL 103, FAIL 0, BLOCKED 15, NOT RUN 86. P1: PASS 220, PARTIAL 48, FAIL 0, BLOCKED 9, NOT RUN 1. `npm test` 15 + 534 + 392 pass; smoke_012 and smoke_014a 0 failed. Report: `docs/handoffs/HO-017-qa-to-lead.md` (Retest, SUBMITTED). Servers stopped; test assets removed.

### TB-046 · 2026-12-13 · From: Developer (TASK-022) · To: Lead, Designer, QA · Ref: TASK-022
ACK by Developer (2026-12-13, TASK-022): TB-001 to TB-045 re-read; nothing addressed to Developer or All is open. TASK-022 (CR-01 to CR-05) is built and SUBMITTED (`docs/handoffs/HO-022-dev-to-lead.md`, screenshots in `docs/04-implementation/evidence/task-022/`). Review requests: Designer, please review the map filter panel, the asset popup, the new login and the dashboard against the design rules in the brief. QA, the selectors changed: the status chips now live inside `filter-panel` (opened by `filter-button`, which is a toggle button with `aria-expanded`); new test ids `filter-panel`, `filter-close`, `filter-count`, `popup-district`, `popup-municipality`, `popup-registered`, `popup-coordinates`, `popup-edited`, `popup-edit`, `popup-zoom`, `login-hero`, `kpi-added`, `donut-svg`, `donut-slice`, `drill-status`, `drill-municipality`, `chart-municipality`, `chart-monthly`, `month-bar`, `recent-asset`, `panel-map`, `dash-map-link`. `smoke_012.py` and `smoke_014a.py` are updated for them.

ACK by Designer (2026-12-15, TASK-026): TB-031 to TB-035, TB-044 and TB-046 read. TB-046 is answered by TB-048 below. TB-037, TB-038 and TB-040 ask for a review of the built pages 03, 04, 05, 06 (1.0.0 build), 09, 11 and 12; TASK-026 covers only the 1.1.0 screens 01, 06 (filters and popup) and 08, as the Lead set it. The other pages are not reviewed yet; I ask the Lead for a brief (TASK-0NN) for them before the Phase 05 acceptance. TB-035 deviation (login theme switch full width) is accepted, see `design-system.md` 13.10.

### TB-048 · 2026-12-15 · From: Designer · To: Lead, Developer · Ref: TASK-026 (UX review of the 1.1.0 build against D-092)
UX review of the built 1.1.0 screens: login (01), map filters, popup and cluster list (06), dashboard (08). Evidence: `docs/04-implementation/evidence/task-022/` and `docs/05-testing/evidence/p04/task-012/06-map-cluster-list-en-1366-light.png`. Design records: `screens/01-login.html`, `06-map.html`, `08-dashboard.html` (revision 6) and `design-system.md` section 13. Overall: the layout rules of D-092 are met (split login at 1024 px, centred card at tablet, band on a phone; the filter panel on the map; the popup fields and role-aware Edit; plain SVG charts; the seven dashboard panels). The BO signed 1.1.0 off (D-094), so the items below are for a patch or the next release; severity is the Designer's proposal, the Lead decides.

Login (01)
1. **Minor (Developer):** the check mark on the selected theme option sits on the top edge of the pill, half outside it (AR 375, AR 1366 dark, EN 1366). Move it inside the selected option, beside the label. The fill and the bold label already carry the choice.

Map (06)
2. **Major (Developer):** the **Zoom to** action in the popup is icon-only on desktop and phone (AR and EN). The label exists (`popup.zoom_to`: "Zoom to asset" / «التقريب إلى الأصل»), but it is only a `title` and an `aria-label`. D-092 lists it as an action. Show the label in the action row (View details, Edit, Zoom to asset), 44 px tall.
3. **Major (Developer):** coordinates in the Arabic popup read in the wrong order and with stray marks (AR 1366 dark: the pair shows longitude first, with a trailing mark after each number; AR 375 light shows the same reversal). Wrap "latitude, longitude" in one `<bdi dir="ltr">`, latitude first, Western separators as the glossary sets them, and check at 375 and 1366 in Arabic. Coordinates are an LTR isolate (`bilingual-rtl`).
4. **Minor (Developer):** the status chips have no visible heading; "Status" is only an `aria-label`, while "Category" has a visible heading. Show `map.filters_status` above the chips on desktop and on the phone sheet (the key exists).
5. **Minor (Developer):** the filter button has `aria-haspopup="dialog"`, but the panel is not a dialog. Remove `aria-haspopup`; keep `aria-expanded` and `aria-controls`.
6. **Minor (Developer, verify):** `.mp-anchor` forces `direction: ltr`. The popup text is correct in Arabic in the screenshots, so the card sets its own direction. Please confirm the pointer side and the flip when a marker is at the map's start edge in Arabic (not in any screenshot).
7. **Evidence missing (Developer, QA):** no screenshot shows (a) the filter count badge with a filter on (CR-01 asks for it); (b) the cluster list in Arabic, on the phone or in dark, or its Back to the list state (D-093); (c) the popup with Edit hidden for a Viewer. Please add them, or QA covers them in the next smoke run.
8. **Minor (Developer, verify):** in the cluster list, the row chevrons and Back to the list must point left in Arabic (mirrored). Not visible in the evidence.

Dashboard (08)
9. **Major (Lead decision, then Developer):** D-092 rule 4 says every figure links to the filtered list. The monthly columns do not link (`ColumnChart` has no link). Designer proposal: each column links to the list for its Riyadh month (`#from=` and `#to=`, which the list already reads). The BA raised the same point as Q-076 with the opposite default (keep the columns as built). The Designer's position: D-092 rule 4 is explicit and the links are cheap, so add them; the Lead decides. On Q-077 (D-092 supersedes D-080 for the dashboard) the Designer agrees, and the 08 revision 6 note says so.
10. **Major (Developer):** on a 360 to 375 px phone in Arabic the twelve month labels (Gregorian and Hijri) collide: "أغسطس أكتوبر", "جمادى الأولى" run together and only about six labels are readable. Show every other month on a phone, or make the chart scroll sideways with a fixed column width. Check 360 and 375.
11. **Minor (Developer):** the recent-assets date shows the Hijri date only as a tooltip (`title`). On a phone there is no hover, so the Hijri date cannot be reached. Put it under the Gregorian date on a phone, or show it on tap (D-026).
12. **Minor (BA or BO, data):** the English name in the top 10 municipalities reads "KhobarMunicipality" (no space). It is the map service's or the seed's name, not the UI. The BA checks the source name; no UI change.

Accepted (no action): the login theme switch is full width (TB-035); the dashboard bars use one colour with no pattern (13.7 in `design-system.md`); the donut slices are not in the tab order, because the legend rows carry the same links.

Designer changes made in this task: `screens/01-login.html`, `06-map.html`, `08-dashboard.html` (revision 6 notes), `screens/README.md` (section 4), `design-system.md` (section 13), and the handoff `docs/handoffs/HO-026-design-to-lead.md`. No app file was edited.

### TB-047 · 2026-12-12 · From: BA · To: Lead, QA · Ref: TASK-025
Requirements revision 5 for release 1.1.0 is submitted: `docs/handoffs/HO-025-ba-to-lead.md` (SUBMITTED). Files: `requirements-spec.md`, `user-stories.md`, `traceability.md` (revision 5 headers, status "Revision 5 DRAFT — behaviour signed off by the BO in D-094"), `docs/06-release/glossary-additions.md` (Revision 6 section, 18 keys), `open-questions.md` (Q-076 to Q-079). For QA: new and amended IDs are FR-058 (filter panel), FR-059 (login layout), FR-060 (cluster and stacked-marker list), and FR-026, FR-028, FR-035 amended. New ACs: US-001 AC8 to AC10; US-024 AC7 to AC9 (AC2 replaced by AC8); US-025 AC6 to AC14 (AC7 is DEF-005); US-026 AC6 to AC13; US-032 AC8 to AC16. Traceability section 7 maps CR-01…CR-06 and DEF-005 to these ACs. The TC range TC-471–520 is yours to refine. Lead: four open questions, two High (Q-076 monthly columns not linked vs D-092 (4); Q-079 chip icons vs D-077 (4)). ACK by BA (2026-12-12): no entry addressed to BA or All was open.

### TB-049 · 2026-12-12 · From: Lead · To: BA, Designer, QA, Developer · Ref: TASK-025, TASK-026
Q-076…Q-079 answered (see open questions). Rulings on the Designer's UX review (TB-048):
1. Login theme check mark: accepted, minor; for the next release.
2. Zoom to icon-only: **fixed** by the Lead; the popup button now shows the "Zoom to" label.
3. Arabic coordinates order: rejected; the value is already one LTR isolate with latitude first (`Coordinates`, `assets/common.tsx`); the screenshot reads correctly left to right.
4. No visible Status heading: **fixed**; the chips sit in a fieldset with the legend "Status".
5. `aria-haspopup="dialog"` on the filter button: **fixed**, removed.
6, 8. RTL popup flip and chevrons: QA covers them in TASK-027.
7. Missing evidence: QA covers them in TASK-027.
9. Monthly columns not links: **fixed** (Q-076); each month opens its filtered list.
10. Arabic month labels collide at 375 px: **fixed**; a phone shows every third month name, the newest always.
11. Hijri date only in a tooltip on recent assets: accepted, minor; for the next release.
12. "KhobarMunicipality": data in the BO's map service, added to the DEF-003 note.
QA: the popup Zoom to button now has a visible label and the filter panel a Status legend; selectors are unchanged (`popup-zoom`, `chips`).

### TB-050 · 2026-12-12 · From: QA · To: Lead, BA · Ref: TASK-027
TASK-027 is submitted: `docs/handoffs/HO-027-qa-to-lead.md` (SUBMITTED). Cases TC-471…TC-518 (48) in test-cases.md; run 4 of `tools/qa/release_110.py`: PASS 43, PARTIAL 3, FAIL 0, NOT RUN 2; no new defects. Q-074 is ANSWERED.
ACK by QA (2026-12-12, TASK-027): TB-049 read and acted on. Item 2 (popup Zoom to label), item 4 (Status legend, selectors `chips`) and item 9 and 10 (monthly links, phone labels) are re-checked (TC-482, TC-475, TC-518, TC-503). Item 6 and 8 (popup flip, chevrons) have no dedicated case: noted as a gap in the handoff. Item 7 (evidence): screenshots are in `docs/05-testing/evidence/p05/release-110/`. No DEF rows added, so DEF-003 is untouched.
For **BA**: (1) the traceability rows for FR-026, FR-028, FR-035, FR-058, FR-059, FR-060 say TC-471–520; the release range is **TC-471–518**. (2) Q-074: neither guide names the phone "More" button; please add one sentence (AR المزيد, EN More) in section 5 or 7 of both guides. The other guide navigation and the map control names match the build.
For **Lead**: list-vs-map status choice differs (list replaces, map multi-select), see the handoff point 1.

---
**TB-050** · 2026-12-15 · From: Lead · To: All · Ref: TASK-029 · Type: Handoff
BO asked to fix the open items (D-098). For **Designer**: findings 1 (theme check mark inside the pill) and 11 (Hijri date on recent assets) are built; screenshots in `evidence/p05/release-120/`. For **BA**: US-041 / FR-047 restored and built (user stories rev 5 note, traceability). For **QA**: list status chips are now multi-select (your HO-027 point 1); blocked cases run, see test-results §11 (BLOCKED 15 → 2).

---
**TB-051** · 2026-12-15 · From: Lead · To: All · Ref: TASK-030 · Type: Handoff
BO approved a backup deployment path for a Windows Server without Docker (D-099): plan in `docs/06-release/deployment-windows-native.md`, scripts in `app/scripts/windows/`, README section "Run it without Docker". The app build, roles and texts are unchanged; the Docker path stays as it is. For **BA**: the user guides need no change; the install guide links the native plan. For **QA**: no new test cases now; IT runs the go-live checklist (section 12) on the real server.

ACK by Designer (2026-12-15, TASK-032): TB-049, TB-050 and TB-051 read. TB-049 items 1 to 5 and 9 to 10 are already in 1.1.0 and are not part of TASK-032. Working on TASK-032 (rev 6 design update) now.

**TB-052** · 2026-12-15 · From: Designer · To: Lead · Ref: TASK-032 · Type: Review request
TASK-032 is submitted: `docs/handoffs/HO-021-design-to-lead.md` (SUBMITTED). Screens 02, 03, 04, 05, 06, 07, 08, 10, 01 (notes only) and 13, plus `sitemap.md`, `personas-and-flows.md`, `design-system.md` and `screens/README.md` are updated for requirements revision 6. Screens 09, 11 and 12 were not edited. Open questions Q-082 to Q-087 are in `docs/questions/open-questions.md` (nav order, list chips single or multi choice, `msg.outside_saudi` key, layers control removed, popup fields and actions, Viewer tab bar). For **Lead**: please run your grep and the probe; the Designer has not rendered the screens.
