# HO-019 · QA → Lead · Phase 02 testability review of the 13 screens, and test-case updates

```
From: QA Engineer   To: Lead   Ref: TASK-004 (cross-review duty: "QA checks that screens are testable") and TB-007, TB-016, TB-026
Type: Review request / Handoff
Status: SUBMITTED
Date: 2026-12-11
```

## 1. Scope and method

- Reviewed: the 13 screens in `docs/02-product-design/screens/`, rendered in headless Chromium (Playwright, project venv), not only read. Inputs: decisions D-070 and D-075 to D-081, the screen notes, `screens/README.md`, `HO-004`, the test plan and TC-001…TC-421.
- Nothing in `docs/02-product-design/` or in the BA's files was edited. Only the TC column of `traceability.md` was touched.
- Scripts (kept in `tools/qa/`): `probe_screens.py` (existing layout probe), `probe_states.py` (every role × every state-bar state × AR/EN: visible hooks, dialogs, focus, raw keys), `probe_i18n.py` (lang/dir, Western digits in Arabic, dates), `probe_theme_switch.py`, `probe_contrast.py`. Output is saved in `docs/05-testing/evidence/p02/review/`.
- The BA's review (HO-018, TB-027) overlaps on message and story gaps; I refer to its F-numbers instead of repeating them. My findings are numbered **TF-nn**.

## 2. Result in one paragraph

The designs are testable in most places: **78 of 78 renders pass the layout probe** (13 screens × light/dark × AR 375 / AR 360 / EN 1366: no overflow, no tiny or missing icons, no console errors); all 7 confirmation dialogs focus the safe button; the role visibility of all 13 screens matches the permission matrix; both languages set `lang` and `dir` correctly; the Arabic views show no Western digits except user-entered names and usernames; the theme switch is complete (3 options, check and label, AR and EN) on 11 of 13 screens. The gaps are mostly **missing `data-test` hooks and missing states** (Login has none, the map has 9) and **messages that tests assert but no screen draws**. **0 Blockers (QA scale), 5 Major, 8 Minor.** The BA's Blocker F-01 (four map layers, now D-081) also stops TC-197 and TC-199 until the Designer fixes it.

## 3. Part A: result table (screen | check | result | finding)

Checks: **S** every state a TC needs is reachable from the state bar · **M** every message key a TC asserts appears · **H** `data-test` hooks exist for what the TCs drive · **D** destructive dialogs focus Cancel · **R** roles that see the screen match the 36-route matrix. PASS, FAIL, PART (partly), n/a.

| Screen | S | M | H | D | R | Finding |
|---|---|---|---|---|---|---|
| 01 Login | PASS (default, busy, failed, locked, session) | PASS | **FAIL**: 0 hooks | n/a | n/a (not signed in) | TF-01; BA F-02, F-03 (theme switch icon-only, System label) |
| 02 Home | PASS (default, more, account × 4 roles) | PASS | PART (10 hooks; no per-menu-item hook) | n/a | PASS (Admin 7 items + Add; DE 4 + Add; Viewer Map and Assets only) | TF-06 |
| 03 List | PASS (9 states) | PASS | PART | n/a (filter sheet is not destructive) | PASS (A, DE, DE-g, V; Add asset hidden for V) | TF-05, TF-06, TF-10 |
| 04 Details | PASS (10 states) | PASS | PART (`loading` has no hook) | PASS (delete and restore: Cancel focused, Restore/Delete first on the start side) | PASS (Edit A and DE; History, Delete, Restore A only; a DE-g outside asset has no Edit; a deleted asset is `not-found` for DE and V) | TF-05, TF-09 |
| 05 Add / edit | PASS (23 states) | **FAIL**: `msg.latitude_invalid`, `msg.longitude_invalid`, `msg.photo_size`, `msg.max_length` never appear | **FAIL** for D-079: no hook on the map surface or the pin; `pickerset` and `pickergps` show empty coordinates | PASS (nearby: Cancel focused; discard: Keep editing focused) | PASS (V gets the refusal card with `back-home`; A, DE, DE-g) | TF-03, TF-04, TF-05, TF-11; BA F-04, F-05, F-06, F-10 |
| 06 Map | PASS (12 states) but the layers state has 2 of 4 switches | PASS | **FAIL**: 9 hooks only | n/a | PASS (A, DE, DE-g, V; Add asset hidden for V) | TF-02, TF-07, TF-08, TF-10; BA F-01, F-20 |
| 07 Categories | PASS (12 states) | PART (`msg.max_length` cannot appear) | PART (no `cancel`, no error or empty hook) | PASS (delete: Cancel focused) | PASS (A, DE; V gets `no-permission` block) | TF-04, TF-05, TF-06, TF-10 |
| 08 Dashboard | PASS (default, zero, loading, error) | PASS | PART (no state hooks; no status drill hook) | n/a | PASS (A only; DE, DE-g, V get the block) | TF-05, TF-06 |
| 09 Import | PASS (7 states); no semicolon-file reason (BA F-09) | PART (6 row reasons in the glossary are not drawn: sample report shows 5; no TC blocker) | PART (no hook for the invalid and failed banners) | n/a | PASS (A, DE; DE-g report shows `import.outside_districts`; V blocked) | TF-05, TF-06; BA F-09 |
| 10 Users | PASS (12 states); no reactivate confirmation (BA F-18) | PASS | PART (no hook for username, full name, password, role, new password) | PASS (deactivate: Cancel focused) | PASS (A only; geofence switch only on a Data Entry target) | TF-06, TF-10; BA F-18 |
| 11 Deleted | PASS (8 states) | PASS | PART (no `search`, `cancel`, error, loading hook) | PASS (restore: Cancel focused) | PASS (A only) | TF-05, TF-06, TF-09 |
| 12 History | PASS (6 states) | PASS | PART (no loading or error hook) | n/a | PASS (A only) | TF-05 |
| 13 No permission | PASS (default, typed URL) | PASS (`msg.forbidden`) | PASS (5 hooks) | n/a | PASS (shown to DE and V on any page they may not use) | none |

Permission match, route group to screen (from the 36-route matrix): `GET /dashboard` A only to 08 A only; `GET /users`, `PUT /users/:id`, `POST /users/:id/password` A only to 10; `POST/PUT/DELETE /categories` A and DE to 07 (V gets the block); `POST/PUT /assets` A and DE (DE-g by geofence) to 05 (V refused); `DELETE /assets/:id`, `POST /assets/:id/restore`, `GET /assets/deleted`, `GET /assets/:id/history` A only to 04, 11, 12; `POST /imports` and the template A and DE to 09; reads of list, map and details A, DE, V to 03, 04, 06. No mismatch found.

Other probe results (evidence in `docs/05-testing/evidence/p02/review/`):

| Check | Result |
|---|---|
| `<html lang dir>` per language, 13 screens | PASS (ar/rtl, en/ltr) |
| Western digits in Arabic views | PASS: only user-entered names (`Light Pole 12`, `Tree 01`), usernames (`admin1`, `de1`) and file column names (`photo_1`) |
| Hijri and Gregorian together | PASS on 03, 04, 11, 12 (`١ رجب ١٤٤٨ هـ — ١٠ ديسمبر ٢٠٢٦`; EN `1 Rajab 1448 AH — 10 December 2026`) |
| Theme switch: 3 options, check and label, AR and EN, account menu | PASS on 02 to 05 and 07 to 13; 06 cannot be located (no hook, TF-02); 01 icon-only (BA F-02) |
| Contrast of text on solid surfaces, light and dark (1,300+ texts) | 0 real failures. Two flagged items are not defects: the disabled Import button (2.7:1, disabled controls are exempt) and the sliding thumb of the language switch (a pseudo-element). Text on glass cannot be computed without pixels (about 15 texts per phone view on the map): sampled in TC-431 |
| Phone sheet, restore dialog 04 versus 11 | Same title, body, button order and focus; only the asset line differs (TF-09) |
| Filter chips on 06 | Names only, no icon (D-077 point 4): PASS |
| Legend and layers on 06 | Separate; legend is a 32 px button that opens a card and closes with Esc, focus returns to the button: PASS |

## 4. Findings by severity

QA scale for a design review: **Blocker** = a Must AC cannot be tested at all; **Major** = a group of TCs cannot be driven or asserted without a change; **Minor** = a workaround exists or the issue is small.

### Blocker
None from QA. (The BA's Blocker F-01, four boundary switches, also blocks TC-197 and TC-199: see TF-07.)

### Major

**TF-01 · 01 Login · no `data-test` hooks.** The probe finds 0 hooks in all 5 states. TC-001…TC-011, TC-051…TC-055 (lock) and the login-card theme switch (TC-422, TC-424, TC-425, TC-429, TC-438) need them. Request: `username`, `password`, `show-password`, `login`, `login-error`, `login-locked`, `session-ended`, `busy`, `lang-switch`, `theme-switch`. Owner: Designer.

**TF-02 · 06 Map · 9 hooks, most controls unreachable.** Present: `search`, `chips`, `sheet`, `ctrl-stack`, `result-row`, `cluster`, `marker`, `legend`, `logout`. Missing: `legend-button` (the `legend` hook wraps the button and the card), `legend-card`, `layers-button`, `layers-panel`, one switch hook per layer, `popup` (the popup is a dialog with no hook), `view-details`, `add-asset`, `zoom-in`, `zoom-out`, `locate`, `account`, `account-menu`, `theme-switch` (BA F-20 names only the account menu). The states `layers`, `nobound`, `empty`, `loading` and `error` expose no hook of their own. Affects TC-183…TC-204, TC-424, TC-440…TC-445. Owner: Designer.

**TF-03 · 05 Form · D-079 picker cannot be driven or read.** The pin carries `data-pin` and `data-pin-pk`, not `data-test`; the map surface that is panned and tapped has no hook. In the states `pickerset` and `pickergps` the fields `latitude` and `longitude` are empty although the note says the coordinates show under the map (the `gps` state does show `٢٦٫٤٢٠٧٠٠`). TC-446…TC-449 and TC-453…TC-455 need `map` (pan and tap surface, phone picker and desktop column), `pin`, and sample values in the two picker states. Owner: Designer.

**TF-04 · Messages that TCs assert but no screen draws** (with the BA's F-04, F-05, F-10). Probe: of 47 message keys used in the TCs, these never appear on any screen: `msg.latitude_invalid`, `msg.longitude_invalid` (TC-071, TC-449), `msg.photo_size` (TC-085), `msg.max_length` (TC-059, TC-061, TC-210). D-081 chose a live counter and an inline `msg.max_length` with Save blocked: that state is still to be drawn on 05 (name, notes) and 07 (category names). `msg.photo_max` has no UI by design (Add photo is hidden at 3). Owner: Designer.

**TF-05 · Loading, empty and error states have no common hook.** The probe lists, per state, the hooks that appear. No hook distinguishes `loading` on 03, 04, 06, 07, 08, 11, 12; `error` on 06, 07, 08, 11, 12; `empty` or `zero` on 06, 07, 08; the banners of 09 `invalid` and `failed`; and on 05 the states `denied`, `timeout`, `locating`, `nocat`, `photoerr`, `nobound`. TC-417 (translated error, empty and loading states on every screen), TC-195, TC-230, TC-338, TC-128 and TC-129 would have to match on text. Request one convention on all screens: `data-test="loading"`, `"empty"`, `"error"`, `"banner"`, `"toast"`. Owner: Designer.

### Minor

**TF-06 · Control hooks missing, by screen.** 02: one hook per menu item (TC-001…TC-003 count items). 03: `category`, `status`, `district`, `municipality`, `date-from`, `date-to`, `result-count`, `tag` (TC-155…TC-174). 07: `cancel`, field-error hooks (TC-209…TC-216). 08: a status drill hook next to `drill-category` (TC-457). 10: `username`, `full-name`, `password`, `role` choice, `new-password`, `confirm-reset`, `cancel` (TC-025…TC-050). 11: `search`, `cancel`. Labels and roles work as a fallback, so these are not blocking. Owner: Designer.

**TF-07 · 06 layers panel (with BA F-01 and D-081).** Besides having 2 of 4 switches, the panel opens with **Districts on** (`checked`), while US-027 AC1 and TC-197 expect all off when the map opens; and the switches exist twice in the DOM (a phone and a desktop copy: 4 `role=switch` inputs), which breaks strict role locators. Owner: Designer.

**TF-08 · 06 legend button tap area is 42 × 42 px** (32 px box, `::before` of 42 px at -6 px). D-077 and the touch-target rule say every tap area is 44 px or more. The tool stack buttons are 44 × 44 (pass). TC-442. Owner: Designer.

**TF-09 · Restore dialog, 04 versus 11.** Title, body, buttons, order and focus are identical (D-080), except the asset line: `GA-٠٠٠٠١٠ Street light A` on 04 and `GA-٠٠٠٠١٠ · Street light A` on 11. TC-458 compares the text. Owner: Designer.

**TF-10 · Modal focus and confirm buttons.** The 7 confirmation dialogs focus the safe button (pass). The non-destructive modals leave focus on the page although they are `role=dialog` with `aria-modal`: 03 filter sheet, 04 photo viewer, 05 picker, 06 popup and layers panel, 07 category dialog, 10 reset dialog. In the wireframes the confirm actions of 04 (delete, restore), 05 (Save anyway, Discard) are `<a href>` links; the build must use buttons. For the Developer, no wireframe change needed.

**TF-11 · 05 state bar allows an impossible case.** Role Data Entry (not geofenced) with the state `geofence` shows the geofence block. E2E uses `de2` for every geofence TC. Owner: Designer (hide the state for DE, or note it).

**TF-12 · Sample data and seed.** The seed has 3 categories (D-046) while 03, 07, 08 show a fourth, Waste bins (BA F-14 covers 05 and 06). TC-228 and TC-209 already treat Waste bins as added during the test; no TC change. Info.

**TF-13 · Contrast on glass.** The solid-surface probe has no failures, but glass text (map chips, tool stack, sheet, dialogs, login card) is not computable without sampling pixels; TC-431 does it on the build. Info.

## 5. Part B: test-case update

| Item | Result |
|---|---|
| **TCs added** | **49**: TC-422…TC-470. US-052 theme 18 (TC-422…TC-439, all 15 ACs, FR-057 and NFR-016); map tools D-077 6 (TC-440…TC-445); location picker D-079 10 (TC-446…TC-455); D-080 7 (TC-456…TC-462); status codes and server rules D-070 8 (TC-463…TC-470) |
| **TCs changed (rev)** | **43**, each marked "(rev D-0NN)" in `test-cases.md`: D-079 12 (TC-067, 068, 069, 073, 074, 127, 128, 129, 130, 131, 132, 134); D-077 5 (TC-183, 186, 197, 199, 204; TC-197 also D-081); D-081 4 (TC-059, 061, 210, 353); D-070 16 (TC-084, 085, 090, 109, 118, 290, 305, 315, 375, 386, 391, 392, 393, 398, 399, 403); D-080 6 (TC-179, 234, 336, 341, 343, 346) |
| **Conventions changed** | "Set location X" now defines the D-079 picker; AC-UI is run in **both themes** (screenshots named `TC-NNN-<view>-<theme>.png`); a Hooks row (hooks marked † are requested here) |
| **D-070 points** | 405 for unsupported methods (TC-386, 391, 463); 422 geofence on admin or Viewer (TC-290, 375, 464); 503 `msg.boundaries_unavailable` (TC-305, 465); 403 for another user's import report (TC-398, 399, 466); Origin check and `SameSite=Lax` only (TC-403, 467); photos inside the multipart request, so the two photo routes are 404 (TC-084, 085, 090, 315, 392, 393, 468); env limits and the guarded reset (TC-469, 470) |
| **D-077 / D-079 / D-080** | Layers panel separate from the legend, legend as a small button, tap areas (TC-440…TC-445); centre pin, tap-to-recentre, Use my location with accuracy, typed coordinates, no marker dragging (TC-446…TC-455); no municipality block, restore on 04 and 11 with one dialog, no past-imports list, read-only name and username, one `h1` (TC-456…TC-462) |
| **New coverage** | **470 TCs** for **52 stories and 368 ACs**; every AC has at least one TC. Priorities: **P1 278** (242 + 36 matrix rows), **P2 177**, **P3 15**. `test-plan.md` updated: scope counts, rule 4 and 5, the theme matrix, section 6 (Q-057 answered), run order, section 11 coverage rows, section 12 screen list, risks, new section 14 (numbers) |
| **Traceability** | TC column only: FR-057 and NFR-016 filled (they said "QA to add"); added TC references to FR-004, 012, 013, 015, 017, 026, 029, 035, 041, 043, 044, 045, 050, 051, 052 and NFR-003, 007, 014, 015 |

Open dependencies for the new TCs:
- **US-052 is DRAFT** until the BO approves requirements revision 4; Q-061 (Arabic labels) is open. The 18 theme TCs are written and run, but not release-blocking until then.
- **Q-069** (new): Origin check response code and the case of a missing `Origin` header (TC-467). **Q-070** (new): message key for 422 "geofencing on an admin or Viewer account" (TC-290, TC-464). Defaults are in `open-questions.md`.
- TC-434 needs a browser that can emulate `prefers-reduced-transparency`; where Chromium cannot, the TC adds a manual run with the OS setting.

## 6. What the Designer should do (also posted on the team board)

1. TF-01 and TF-02: add the hooks listed. 2. TF-03: `map`, `pin`, sample coordinates in `pickerset` and `pickergps`. 3. TF-04: draw the four missing message states (with BA F-04, F-05, F-10). 4. TF-05: a common loading, empty, error, banner and toast hook. 5. Minor items as time allows. Nothing here needs a decision from the BO.

Lead decisions needed: none of the findings contradicts a decision; Q-069 and Q-070 need an answer before TASK-007/009 tests are written by the Developer.

## 7. Checklist against the task

| Item | Done |
|---|---|
| Part A table for 13 screens, numbered findings by severity | Yes (section 3, 4) |
| States reachable, message keys, hooks, destructive focus, roles checked on every screen | Yes (probes, saved in evidence) |
| US-052 TCs (System/Light/Dark, saved per device, follows OS, both languages, contrast) | TC-422…TC-439 |
| D-070, D-077, D-079, D-080 TCs updated | Yes (section 5) |
| IDs stable, changed marked "(rev D-0NN)" | Yes |
| Coverage numbers in the test plan | Yes (section 14) |
| TB entry To: Designer and To: Lead | TB-028 |
| No Designer file edited | Yes |
