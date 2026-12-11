# HO-004b2: Design to Lead (TASK-004 Step B2)

From: Designer   To: Lead   Ref: TASK-004 Step B2
Type: Handoff   Status: SUBMITTED   Date: 2026-12-11

Six screens restyled to the approved identity (Step A rev 5, green Good). Files are in `docs/02-product-design/screens/`. Nothing was rendered (no browser or shell in this run): everything below is by code reading, and the rows marked "needs render" are for your Playwright probe in both themes and both languages.

## 0. Revision after Lead review (D-080), 2026-12-11

Applied:
1. 08 dashboard: the "Assets by municipality" block, its keys, test hooks and note text are removed. Assets by category now takes the full width on desktop. KPI cards and category rows still drill down via `03-asset-list.html#status=` and `#category=` (B1's list must read them).
2. Mock data: Street lights is 6 on 07 (list row and table) and on 08.
3. State bar roles: all six screens offer admin, de, de2 and viewer. A role without access sees a short "no permission" block (`msg.forbidden`, link to `13-no-permission.html`, `data-test="no-permission"`). On 07, 08, 11 and 12 de2 behaves as de (07: `ok()` maps de2 to de where a list has no de2; the `#role=de2` hash is no longer rewritten). 09 and 10 keep de2 behaviour (09 geofenced report rows; 10 is admin only).
4. Theme label for System is "تلقائي" in all six (Q-061 recommended answer, until the BO answers).
5. Restore (Q-063): kept on 11; B1 owns 04. Exact text B3 must use on both screens:
   - Dialog title `asset.restore_title`: AR "استعادة هذا الأصل؟", EN "Restore this asset?"
   - Body `asset.restore_body`: AR "سيعود الأصل إلى القائمة والخريطة برقمه وحالته وصوره السابقة.", EN "The asset returns to the list and the map with its old number, status and photos."
   - Buttons: primary first "استعادة" / "Restore" (icon `arrow-counter-clockwise`), then "إلغاء" / "Cancel" (Cancel has the focus). Dialog line above the body shows asset number (LTR) and name.
   - Toast `msg.asset_restored`: AR "تمت استعادة الأصل.", EN "Asset restored."
6. Title rule (D-080), for B3: content screens use a large `h1.ttl` in the content with a header holding only mark or Back, language and account; the map keeps its title in the header.
7. Drill-down hashes for B1's 03: `#status=all|good|maint|out`, `#category=<id>` (ids used: lights, trees, signs, bins). 03 must read them as its own filters.

Older text below that mentions municipality counts, Q-062, or the "de2 mapped to de" parser is superseded by this section.

## 1. Screens, stories, roles

| Screen | Stories covered | Roles |
|---|---|---|
| 07-categories | US-028 to US-031 (add, edit, delete with in-use rule, distance), US-032 note below | System Administrator, Data Entry |
| 08-dashboard | US-032 (total, by category, by status), plus by municipality and drill-down (not in US-032: Q-062) | System Administrator |
| 09-import | US-033, US-034, US-035, US-036 (Should), US-040 (geofenced rows), US-049, US-050 | System Administrator, Data Entry (geofenced or not) |
| 10-users | US-004, US-005, US-006, US-007 (Must, D-065), US-037 (geofencing switch and districts) | System Administrator |
| 11-deleted-assets | US-044, US-045 (restore, also added on the list: Q-063), US-048 | System Administrator |
| 12-change-history | US-042, US-043, US-048 | System Administrator |

Viewer has no item for any of these six and gets screen 13 by URL.

## 2. What each screen has (all six)

- Semantic token block, light and dark, copied from 06-map; no raw hex in components (hex appears only in the token blocks, the brand mark symbols and the wireframe-tool bar).
- Same `@font-face` rules including the Arabic and Latin unicode-range split.
- Hidden Phosphor sprite with only the icons the screen uses, pasted from `brand/icons/sprite.svg`; no emoji.
- State bar: language, width 360/375/1366, role, state, theme, Play transitions, Show text keys; hash params `lang`, `w`, `role`, `state`, `theme`.
- Glass only on chrome (headers, tab bar, desktop bar, save bar, dialogs, account popover, search band); tables, lists, forms, charts, steps and entry cards are solid; bars turn solid while a dialog scrim is open; opaque fallbacks for no backdrop-filter and reduced transparency.
- One primary action per view, first in DOM so it sits on the start side (D-076). Dashboard, deleted list and history have none (read-only); this is stated in their notes.
- `data-test` hooks, bilingual keys (proposed keys marked +), screen note in the 06 format.

## 3. Pre-delivery checklist per screen

Legend: OK = satisfied by construction in the code; R = needs a rendered check (I could not render).

| Check | 07 | 08 | 09 | 10 | 11 | 12 |
|---|---|---|---|---|---|---|
| Tokens only, light and dark | OK | OK | OK | OK | OK | OK |
| Status never by colour alone (shape + label) | OK | OK (chart rows: pattern + label) | OK (result pills: icon + label) | OK (active/deactivated: icon + label; switch: thumb + text) | OK | OK (before/after labels, strike-through) |
| Touch targets 44 px or more | R | R | R | R | R | R |
| Logical CSS only, RTL first, `.flip` on directional icons | OK | OK | OK | OK | OK | OK |
| Mixed-direction text isolated (names, usernames, numbers, coordinates) | OK | OK | OK | OK | OK | OK |
| 360 / 375 / 1366 layouts, no horizontal scroll | R | R | R | R | R | R |
| Text contrast AA both themes (token pairs reused from 06) | OK | R (chart outlines) | OK | OK | OK | OK |
| Focus rings (double ring) on every control | OK | OK | OK | OK | OK | OK |
| Empty / loading / error states | OK | OK (zero, loading, error) | OK (invalid, failed) | n/a (50 users) | OK | OK (loading, error) |
| Reduced motion and reduced transparency | OK | OK | OK | OK | OK | OK |
| Dark mode charts and shapes | n/a | R | n/a | n/a | OK | OK |

Known rendering risks to look at first: 09 stepper line on a 360 px width; 10 district chips wrapping in Arabic; 12 desktop 3-column before/after grid (`display:contents` on `.pair`); 08 pattern fills in dark.

## 4. Open questions (added to `open-questions.md`)

- Q-062: municipality counts and drill-down are not in US-032 (needs a story; how an asset's municipality is derived).
- Q-063: restore on both 04 and 11, one dialog text.
- Q-064: no list of past imports (A-01 says an admin may open any report).
- Q-065: user full name and username are read-only on edit.

## 5. Shared tokens and patterns for B3 (`design-system.md`)

New, shared:
- **Chart tokens** `--c1..--c4`, `--c-pat`, `--c-pat4` (light: Forest, Sage, Slate green, Pale jade; dark: Pale jade, Sage, Slate green, Mist). Bars use a pattern plus a 1.5 px `--text-accent` outline; stacked status bar `.sgm` uses status tokens with shapes.
- **Page shell**: `.app` with an absolute `.pg` scroller and glass `.hdr` / `.tnav` / `.bnav` over it; `--t` 56/64 px, `--b` 64 px or 0 (`.app.nob` for pushed pages without a tab bar).
- **Large-title phone header**: the header holds only mark or Back, language switch and account; the page title is an `h1.ttl` in the content. This differs from 06 (title in the header) because a long Arabic title clipped at 360 px.
- **`.dlg` dialog**: bottom sheet on phone, 480 px centred on desktop; confirm first, Cancel second with autofocus; destructive confirm is Forest with the consequence in its label; `.scrim`; `.toast`.
- **`.swt` switch** (52 x 32, thumb moves, visible On/Off text) used for geofencing.
- **Import stepper** `.stp` (numbered, check on done) and **result pills** `.res` (icon + label; check, map-pin, stack, x-circle, image).
- **Before/after grid** (`.fr.d3`, `.cell.old/.new`): 3 columns on desktop, stacked with labels on phone.
- **Role card radios** `.ro`, **district chips** `.dchip`, **district list** `.dlist`.
- **Drill-down hash convention** (proposal; B1's 03 must read it): `03-asset-list.html#status=good|maint|out`, `#category=<id>`, `#municipality=<id>`.
- Layout helpers remain `.on-phone` / `.on-desk`; `.ph` is icons only.

New text keys (all marked + in the screens): `category.delete_body`, `dash.by_municipality`, `dash.share`, `dash.view`, `import.step_upload/check/report`, `import.template`, `import.template_hint`, `import.csv_label`, `import.photos_label`, `import.size_mb`, `import.photos_chosen`, `import.photos_hint`, `import.total`, `import.total_label`, `import.need_csv`, `import.uploading`, `import.rows_done`, `import.keep_open`, `import.saved_nearby_label`, `import.duplicate_label`, `import.unused_label`, `import.rows_to_check`, `import.row`, `import.col_row/result/reason`, `import.go_assets`, `import.another`, `user.state`, `user.new`, `user.edit`, `user.new_password`, `user.reset_hint`, `user.deactivate_title`, `user.deactivate_body`, `role.*_desc`, `geofence.on_n`, `geofence.toggle`, `geofence.hint`, `geofence.search`, `msg.user_saved`, `action.restore`, `asset.restore_title`, `asset.restore_body`, `msg.asset_restored`, `deleted.by`, `deleted.on`, `deleted.by_on`, `hist.*` (including `hist.before`, `hist.after`), `list.count`, `action.retry`, `msg.load_failed`, `theme.*`, `lang.switch`, `nav.*`.

Notes for the glossary owner: the theme labels in these screens read "حسب الجهاز" for System, while Q-061 proposes "تلقائي"; align once the BO answers. Role handling: 07 and 08 map the `de2` role param to `de`; 09 keeps `de2` (it has that option) and 10, 11 do the same mapping as 07.

## 6. Small known inconsistencies

- 07 shows Street lights with 5 assets, the dashboard shows 6 (US-032 AC1 sample data); one of them should be aligned in the test data.
- 02 and 03 (B1) must accept the `#state=more` and the drill-down hashes used by links in B2 pages.
