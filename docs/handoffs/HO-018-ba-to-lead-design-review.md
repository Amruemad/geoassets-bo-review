# HO-018 · BA to Lead · Phase 02 cross-review of the screens (TASK-004)

```
From: BA   To: Lead   Ref: TASK-004 (Phase 02 cross-review, CLAUDE.md "BA checks screens against acceptance criteria")
Type: Review request / Handoff
Status: SUBMITTED
Date: 2026-12-11
```

## 1. Scope and method

- Reviewed: all 13 screens in `docs/02-product-design/screens/` (markup, text dictionary and screen note of each), `screens/README.md`, `HO-004`, `design-system.md` sections 11 and 12, against `user-stories.md` (revision 4, US-052 DRAFT), `requirements-spec.md`, `glossary.md` and decisions D-067 to D-080.
- Read by code only (no rendering, as agreed). Layout, contrast and RTL pixel checks are the Lead's Playwright probe and QA's review, not mine.
- Nothing in `docs/01-business-analysis/` or `docs/02-product-design/` was edited. No requirement was changed; changes that need a BO-approved revision are listed as suggestions.
- Team board: TB-026 (and the earlier To: BA / To: All entries) acknowledged; result posted as TB-027.

## 2. Verdict

**Not ready for the Phase 02 gate until the Blocker and the 5 Majors are fixed.** Most acceptance criteria are met: all roles, permission hiding, empty/loading/error states, bilingual text, digits and dates are well covered. The gaps are few and specific.

| Severity | Count |
|---|---|
| Blocker (an AC cannot be met) | 1 |
| Major | 5 |
| Minor | 14 |
| **Total** | **20** |

## 3. Result table (screen | story / AC | result | finding | suggested owner)

OK rows are grouped when a whole story passes. `F-nn` points to the numbered findings in section 4.

| Screen | Story / AC | Result | Finding | Owner |
|---|---|---|---|---|
| 01 Login | US-001 AC2 to AC5, AC7; US-008 AC2/AC5 (locked); US-046 AC1; US-006 help line | OK | Wrong login, locked, session-ended states; Arabic first; language switch before login | n/a |
| 01 | US-052 AC3 (switch on the login card: three options with label and check) | GAP | F-02: the card switch is three icon-only buttons, no visible label, no check | Designer |
| 01 | US-052 AC3 / glossary `theme.system` | CONFLICT | F-03: Arabic System is «حسب الجهاز»; glossary and every other screen use «تلقائي» | Designer |
| 02 Home | US-001 AC1; US-002 AC3; US-003 AC6; US-046; US-052 AC3; NFR-015 | OK | Menu per role, hidden not greyed; Log out in 2 taps; account menu has labelled theme switch with check | n/a |
| 03 List | US-018 AC1 to AC7; US-019; US-020 AC1 to AC6; US-021 AC5, AC7, AC8; US-022; US-048 AC4 | OK | Rows, table, filters, badge, tags, date range and Hijri under fields, boundaries-unavailable state | n/a |
| 03 | US-021 AC1 "(list and map)", US-020 AC4 | OK, see F-13 | District and municipality filters live only on the list; map carries status chips only | Designer |
| 04 Details | US-023 AC1 to AC5; US-043 AC4; US-039 AC4; US-045 AC1 to AC3, AC6 | OK | Actions by role correct; deleted asset shows Restore and no Edit; same restore text as 11 | n/a |
| 04 | US-015 AC1, AC2, AC6, AC7 | OK | Delete dialog shows number and name, Cancel focused | n/a |
| 04 | US-015 AC3 (after Delete the asset leaves the list) | GAP | F-11: note says "returns to the list with a toast", but no delete toast is drawn and `msg.asset_deleted` does not exist | Designer, BA (key) |
| 04 | US-009 AC1 "Last edited by/on empty" | GAP | F-12: no state for an asset that has never been edited | Designer |
| 05 Form | US-009 AC1, AC5, AC7, AC9; US-011; US-013 AC1 to AC8, AC12, AC13; US-014 AC1 to AC8; US-016 AC1 to AC5; US-017 AC1 to AC5; US-038 AC4, AC10; US-039 AC3, AC7; US-041 | OK | Location, photos, nearby dialog (5 nearest, Save anyway first, Cancel focused), edit read-only block, conflict, save failed, geofence and boundaries messages | n/a |
| 05 | US-010 AC5 (`msg.latitude_invalid`, `msg.longitude_invalid`) | GAP | F-04: no state and no text for an invalid coordinate | Designer |
| 05 | US-009 AC4 / AC6 (151 characters gives `msg.max_length`) | CONFLICT | F-05: `maxlength` stops typing, so the message can never appear | Designer, Lead |
| 05 | US-012 AC4 (`msg.photo_size`) | GAP | F-10: only the file-type refusal is drawn | Designer |
| 05 | FR-052, US-046 AC7 (language switch on every screen) | CONFLICT | F-06: phone header has no language switch (also not in the picker) | Designer |
| 05 | US-029 AC1 (new category appears in the form drop-down) | GAP | F-14: the drop-down lists 3 categories, 03/07/08 list 4 | Designer |
| 06 Map | US-024 AC1 to AC4, AC6; US-025 AC1 to AC5; US-026 AC1 to AC5; US-046 | OK | Clusters, status shapes, legend, popup card (no photo case), search, chips, empty, error | n/a |
| 06 | US-027 AC1 to AC8, FR-029 (four layers, independent switches) | GAP | F-01 (Blocker): only Districts and Municipalities switches exist; no Sub-municipalities, no Provinces | Designer; BO question Q-066 |
| 06 | US-021 AC1, US-020 AC4 (filters on the map) | OK, see F-13 | README row for 06 does not list US-020 AC4 / US-021 | Designer |
| 07 Categories | US-028 AC1, AC2, AC4; US-029 AC1, AC3, AC4, AC5; US-030; US-031 AC1 to AC3, AC5 | OK | List with both names, distance, count; add/edit dialog; exists, range, in-use refusal, confirm delete | n/a |
| 07 | US-029 AC2 (61 characters gives `msg.max_length`) | CONFLICT | F-05 (same cause: `maxlength="60"`) | Designer |
| 08 Dashboard | US-032 AC1 to AC7 | OK | Sample matches AC1 (10; 6/4/0; 5/3/2); zero state; admin only; Arabic digits | n/a |
| 08 | US-032 scope | OK, see F-15 | Share percentages are shown; US-032 asks for counts only | Lead |
| 09 Import | US-033 AC1, AC7; US-034 AC1, AC4, AC7; US-035; US-049 AC3, AC4, AC6, AC7; US-050 AC1 to AC3, AC6; US-036; US-040 AC1, AC4 | OK | Steps, meter to 500 MB, progress, report counts and rows, geofence reason, unused photos | n/a |
| 09 | US-034 AC8 (semicolon file: refusal explains how to save as CSV) | GAP | F-09: no text in the glossary or on the screen | BA (text), Designer (sample) |
| 10 Users | US-004 AC1, AC3 to AC9; US-005 AC1 to AC5; US-006; US-007 AC1 to AC7; US-037 AC1 to AC8 | OK | Create, role cards, last-admin lock, reset, deactivate, geofence switch only on Data Entry, district picker, empty and boundary states | n/a |
| 10 | US-004 AC2 (`SARA.K` gives `msg.username_taken`) | CONFLICT | F-17: uppercase vs the "a to z" rule (a requirements wording point, not a design fault) | BA, Q-067 |
| 10 | US-007 AC7 (reactivate confirmation) | CONFLICT | F-18: story says confirmation for deactivate/reactivate; design confirms deactivate only | BA |
| 11 Deleted | US-044 AC1 to AC3, AC5; US-045 AC1 to AC3, AC6 | OK | Table/cards, search, empty, no-match, restore dialog and toast | n/a |
| 12 History | US-043 AC1, AC2, AC3, AC5; US-042 AC1 to AC3, AC5, AC6 | OK | Newest first, Hijri and Gregorian with time, before/after cells, photo added/removed, nearby confirmed, created by import | n/a |
| 13 No permission | US-003 AC4, AC8, AC9; US-002 AC3 | OK | One message, one action, saved language, typed URL state | n/a |
| 07 to 12 | US-003 AC4, AC9 (typed URL shows the no-permission page) | CONFLICT | F-08: these screens show their own short block with a link labelled "Assets" to 13, not page 13 | Designer |
| README | Coverage claim | OK with notes | Every story with a UI is on a screen; US-042 and US-051 have none by design (agreed). US-027 is on 06 but incomplete (F-01); US-052 is on 01 but incomplete (F-02) | Designer |
| Design system §12 | Keys vs glossary | OK with notes | No hard clash except F-03; see F-07 and F-16 | Designer, BA |

## 4. Findings, by severity

### Blocker

**F-01 · 06 Map · US-027 AC1, AC3, AC4 and FR-029 cannot be met.**
FR-029 and US-027 require four independent boundary switches (province, municipality, sub-municipality, district), all off at start, and AC4 expects "Provinces on shows 13 provinces including Al-Baha". Screen 06 has a layers panel with only **Districts** and **Municipalities** (`layer.districts`, `layer.municipalities`). There is no Sub-municipalities switch and no Provinces switch, so AC3 (sub-municipalities and provinces toggle the same way) and AC4 cannot be done. The glossary already has `layer.provinces` and `layer.sub_municipalities`; D-077 mentions only "District / Municipality boundary switches", which reads as an example, not a scope cut (D-060/D-061 approved four layers).
Fix: add the two switches (four in total, order province, municipality, sub-municipality, district, all off) to the layers panel and the "boundaries unavailable" state. Raised as Q-066 for the BO with that default; if the BO wants only two layers, FR-029 and US-027 need a revision first.

### Major

**F-02 · 01 Login · US-052 AC3 and AC15.** The theme switch on the login card shows only three icons (desktop, sun, moon); the accessible name is set but there is no visible label and no check on the selected option. AC3 requires the selected option to be marked "with a check and the label (not by colour alone)" on the login card as well as in the account menu. The account menu on 02 to 13 does this correctly. Fix: reuse the account-menu switch (icon, label, check) on the card, or a stacked layout at 360 px if width is a concern.

**F-03 · 01 Login · glossary `theme.system` and US-052 AC3.** 01's dictionary has `theme.system` = «حسب الجهاز» (Arabic) while the glossary, US-052 AC3, D-080 and TB-024 use «تلقائي»; all other screens use «تلقائي». Fix: change 01 to «تلقائي» (Q-061 still open with the BO; the glossary label is the default until answered).

**F-04 · 05 Form · US-010 AC5.** Invalid coordinates (`abc`, latitude 95, longitude 181) must show `msg.latitude_invalid` / `msg.longitude_invalid` under the field. Neither key is in 05's dictionary and no state draws it; the `invalid` state shows only red borders and `msg.location_required`. Fix: add a state (or extend `invalid`) with the field message under each coordinate field, on the phone picker bar and on the desktop form. Both glossary texts already exist.

**F-05 · 05, 07 · US-009 AC4, AC6; US-029 AC2; US-030 AC4.** The name (150), notes (1,000) and category-name (60) fields have an HTML `maxlength`, so the 151st / 1,001st / 61st character can't be typed or pasted, and `msg.max_length` appears nowhere. The ACs say 151 characters gives `msg.max_length` (and the API test already covers it). QA can't see the message in the UI. Fix (default): remove the hard `maxlength`, show a live counter near the limit, and show `msg.max_length` under the field when over; or the Lead decides the hard limit is intended and the BA rewrites those three ACs as API-level in the next revision. Raised as Q-068.

**F-06 · 05 Form (phone) · FR-052 and US-046 AC7.** FR-052: "A language switch is visible on every screen." On 05 the phone header holds close, title and account only; the switch is reachable only through the account menu (2 taps), and the full-screen location picker has none. The Designer did this on purpose so the Arabic title never clips ("إضافة أصل", "تعديل أصل"). Every other screen keeps the switch in the header. Fix (default): keep the switch visible on 05 (for example title on its own line under a slim header, or a compact toggle in the footer area); if that is impossible at 360 px, the Lead logs a BO-approved exception to FR-052 for the form and picker, because it is a requirement change. The picker, being a modal that is closed with one tap, can be excepted by the same decision.

### Minor

**F-07 · Design system §12 vs the screens.** §12 says it is the complete key list, but the screens also use `asset.details`, `import.step2_hint` and `import.step3_hint`, which are in neither §9 nor §12 (the keys `app.name_other`, `login.*`, `msg.session_ended`, `nav.back_assets`, `action.saving` are in §9 only). §12 also repeats keys the glossary already has (`action.logout`, `action.restore`, `theme.label/system/light/dark`), which is harmless but should be one definition. Owner: Designer (complete the list).

**F-08 · 07 to 12 · US-003 AC4 and AC9.** For a role without access these screens show a stripped block (heading `msg.forbidden`, one button labelled "Assets" that links to 13), whereas 05 and 13 show the real page (lock badge, `forbidden.title`, `msg.forbidden`, "Back to home"). The product has one no-permission page; the label "Assets" on a link to a 403 page is also confusing. Fix: show the same component as 13 (or label the stand-in as a wireframe device in the note and use "Back to home"). Owner: Designer.

**F-09 · 09 Import · US-034 AC8.** A semicolon-separated file must be refused with a message that explains how to save as CSV (D-057). The glossary list of reasons for `msg.import_file_invalid` has no such reason, and 09's `invalid` state shows only "missing column latitude". Owner: BA to add the reason text to the glossary in the next revision (suggested: «الملف مفصول بفاصلة منقوطة؛ احفظه بصيغة CSV (Comma delimited) أو CSV UTF-8» / "The file is separated by semicolons; save it as CSV (Comma delimited) or CSV UTF-8"), then Designer shows it as a second sample.

**F-10 · 05 Form · US-012 AC4.** `msg.photo_size` (over 10 MB) has no drawn state; only `msg.photo_type` is shown in the refused slot. Same slot component, so a second sample is enough. Owner: Designer.

**F-11 · 04 and 03 · US-015 AC3.** Note says Delete "returns to the list with a toast", but 03 has no toast state and no key such as `msg.asset_deleted` exists (the toast keys are `msg.asset_saved`, `msg.asset_restored`). Owner: Designer (state), BA (proposed text: «تم حذف الأصل.» / "Asset deleted.").

**F-12 · 04 Details · US-009 AC1, US-023 AC1.** A newly created asset has empty "Last edited by" and "Last edited on". The screen shows only the filled case. Fix: show the empty case as "—" (or hide the two rows) and say which in the note. Owner: Designer.

**F-13 · 06 and README · US-020 AC4, US-021 AC1.** On the map the only filters are search and the status chips; category, district and municipality are set through the filter button, which opens the list's filter sheet (03). That meets the "same filters on map and list" rule only if the filter state is shared, which the 03 note states but the 06 note and README row 06 do not. Fix: add US-020 AC4 and US-021 to the 06 README row and say in 06's note that the state is shared and the badge shows the active count. Owner: Designer.

**F-14 · 05, 06 · US-029 AC1, US-024.** (a) The 05 category drop-down lists lights, trees, signs; 03, 07 and 08 list four (with Waste bins), so a new category does not appear in the form (US-029 AC1). (b) 06's sample data still has a "bench" category that does not exist, and the marker icon for a user-created category is undefined (US-029 lets users add any category). Fix: one category list on every screen (as §11.9 says) and a default marker icon for categories without their own (for example `tag` or `map-pin`). Owner: Designer.

**F-15 · 08 Dashboard · scope.** US-032 asks for totals by category and status. The screen also shows the share of each status in percent (stacked bar and legend). The drill-down links are approved (D-080); the percentages are not in any story. Recommend the Lead keeps them as an approved display detail or removes them, and tells the BO at the gate. Owner: Lead.

**F-16 · Glossary vs screens (new and clashing terms).** No clash with a term used in an AC, apart from F-03. Differences the BA will settle in the next revision (no screen change needed unless the BO objects): (1) `district` / `municipality` as filter labels are «الحي» / «البلدية» (with the article); the glossary has «حي» / «بلدية», so the glossary needs the label form; (2) `import.saved_nearby_label` (AR «حُفظ مع وجود أصل قريب») is not the glossary wording of `import.saved_nearby` («تم الحفظ – يوجد أصل قريب»): align the short label to «تم الحفظ – أصل قريب»; (3) `deleted.by_on` (11) and `asset.deleted_by_on` (04) say the same thing with different English («Deleted by X on» / «by X on»); (4) `action.retry` (Try again, إعادة المحاولة) next to the glossary's `action.reload` (إعادة التحميل) are two actions with different meanings: keep both and define both; (5) `photo.remove` overlaps `action.remove`, `nearby.m` overlaps `unit.m`.
New glossary terms I would add (not added now): product name الأصول الجغرافية / GeoAssets (`app.name`, name still open in Q-053); navigation الخريطة, الأصول, المزيد, الحساب, القائمة الرئيسية; actions رجوع / Back, إغلاق / Close, إعادة المحاولة / Try again, السابق / Previous, التالي / Next, العودة إلى الرئيسية / Back to home, تجاهل / Discard, متابعة التعديل / Keep editing; location picker دبوس / Pin and الدقة / Accuracy, تحديد الموقع على الخريطة / Set location on map, استخدام هذا الموقع / Use this location; import steps الرفع / الفحص / التقرير and result labels مكرر, صور غير مستخدمة; history actions إنشاء, تعديل, حذف, استعادة, إنشاء بالاستيراد, and قبل / بعد; messages `msg.session_ended`, `msg.asset_saved`, `msg.asset_restored`, `msg.category_saved`, `msg.user_saved`, `msg.check_fields`, `msg.load_failed`, `forbidden.title`; the five texts in `asset.delete_*`, `asset.restore_*`, `category.delete_*`, `user.deactivate_*`, `form.discard_*`. Owner: BA (next revision).

**F-17 · US-004 AC2 vs FR-005 / BR-025 (BA-owned).** AC2 creates `SARA.K` and expects `msg.username_taken`, but the username rule allows only a to z (lowercase), and `msg.username_rule` says "small letters". Design 10 follows the AC. The business rule needs one line: accepted case, and whether the server lowercases. Raised as Q-067 with a default.

**F-18 · US-007 AC7 (BA-owned).** AC7 requires "the deactivate/reactivate confirmation". Design 10 confirms Deactivate only; Reactivate is one tap and shows a toast. Reactivation is reversible and harmless, so I would change the AC to "the deactivate confirmation" in the next revision unless the BO wants a confirm. No design change.

**F-19 · Scope: UI with no story.** Not in any story, all small: (a) show/hide password button on 01; (b) "Discard your changes?" dialog on cancelling a form with input (05; keys `form.discard*`); (c) previous/next arrows in the photo viewer (04; US-023 AC2 only needs open and close); (d) "Import another file" button (09). Restore on 11 and the dashboard drill-down are approved (D-080) and not repeated here. Recommend the Lead keeps (a) to (d) as accepted UX and lets the BA add a one-line AC for (b) in the next revision; nothing is removed unless the Lead says so.

**F-20 · QA hooks on 06 (for QA, listed for completeness).** The account menu on 06 has no `data-test="account-menu"` and the theme switch is marked `data-theme-seg` instead of `data-test="theme-switch"`; 02 to 05 and 07 to 13 have both. Owner: Designer (QA may add it to the testability review).

## 5. README coverage claim

Confirmed: every story with a UI appears on at least one screen; US-042 (audit write) and US-051 (nightly backup) have none, by design. Two stories are mapped but only partly delivered by the screen: **US-027 on 06 (F-01)** and **US-052 on 01 (F-02, F-03)**. The 06 row should also list US-020 AC4 and US-021 (F-13). The claim "no feature without a story" holds apart from the small items in F-15 and F-19.

## 6. Open questions raised (in `docs/questions/open-questions.md`)

| ID | To | Question | Suggested default |
|---|---|---|---|
| Q-066 | BO (via Lead) | Boundary layers on the map: the design offers two switches; FR-029 / US-027 need four. Confirm four? | Four switches, all off at start (province, municipality, sub-municipality, district). |
| Q-067 | BO (via Lead) | Usernames: are capital letters accepted on input? | Accept any case, store lowercase, check uniqueness on the lowercase value; `msg.username_rule` keeps "a to z, case ignored". |
| Q-068 | Lead | Over-length text in name, notes and category fields: block typing, or accept and show `msg.max_length`? | Show `msg.max_length` with a live counter (no hard `maxlength`), so AC4/AC6 are testable in the UI. |

## 7. Assumptions
No new `ASSUMPTION` was introduced. Suggested defaults above are proposals for the Lead and BO, not applied.

## 8. Next
Designer fixes F-01 to F-14, F-20 in their own files and re-posts on the team board; BA will take F-09, F-16, F-17, F-18 and the F-19 AC line into the next requirements revision after BO approval; the Lead decides F-05 (Q-068), F-06 (exception or fix), F-15 and F-19. On request I will re-check the changed screens against the same ACs.
