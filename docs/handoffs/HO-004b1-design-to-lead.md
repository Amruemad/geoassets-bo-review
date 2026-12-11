# HO-004b1: Design to Lead (Step B1: screens 02, 03, 04, 05, 13)

From: Designer   To: Lead   Ref: TASK-004 Step B1
Type: Handoff   Status: SUBMITTED

Nothing was rendered: this session had no browser or shell. Every check below is by reading the code against the brief. Please run the Playwright probe in both themes and send defects.

## Screens

| File | Stories | Roles | States (state bar) |
|---|---|---|---|
| `02-home-navigation.html` | US-001, US-002 (account menu, log out), US-003 (nav by role), US-046, US-052 | Admin, Data Entry, Viewer | default, more, account |
| `03-asset-list.html` | US-018 to US-022 (list, search, filters), US-046, US-052 | Admin, Data Entry, Viewer | default, filtered, filters, daterr, nobound, loading, empty, none, error |
| `04-asset-details.html` | US-023, US-015, US-045, US-039 AC4, US-043 (History link, Admin only), US-047, US-048, US-046, US-052 | Admin, Data Entry, Data Entry geofenced, Viewer | default, saved, photo, nophoto, delete, deleted, restore, restored, loading, notfound |
| `05-asset-form.html` | US-009 to US-014, US-016, US-017, US-038, US-039, US-041 (Could), US-046 AC2, US-052 | Data Entry, Data Entry geofenced, Admin | add, picker, pickerset, pickergps, locating, gps, denied, timeout, filled, photos3, photoerr, invalid, outside, geofence, nobound, nearby, saving, failed, nocat, discard, edit, nophoto, conflict |
| `13-no-permission.html` | US-003 AC4 and AC9 (`msg.forbidden`), US-052 | Viewer, Data Entry | default, typed (typed-URL case) |

## Pre-delivery checklist (by reading the code)

| Item | 02 | 03 | 04 | 05 | 13 |
|---|---|---|---|---|---|
| Same token block, light and dark; no raw hex in components | yes | yes | yes | yes | yes |
| Same `@font-face` as 06, self-hosted | yes | yes | yes | yes | yes |
| Phosphor sprite subset, no emoji | yes | yes | yes | yes | yes |
| State bar with lang, width, role, state, theme, transitions, text keys, hash params | yes | yes | yes | yes | yes |
| Glass on chrome only; solid lists, tables, forms; no glass on glass; opaque fallbacks | yes | yes | yes | yes | yes |
| Status by shape plus label | n/a | yes | yes | yes | n/a |
| Touch targets 44 px or more | yes | yes | yes | yes (map tools 38 px with a 44 px area, as in 06) | yes |
| Logical CSS only; directional icons mirror | yes | yes | yes | yes | yes |
| One primary action, start side | yes | yes | yes | yes | yes |
| `data-test` hooks | yes | yes | yes | yes | yes |
| Screen note in the 06 format | yes | yes | yes | yes | yes |

## Decisions I made (please confirm or change)

1. The list's status chips are a quick single choice synced with the multi-select in the filter sheet or panel; picking several statuses in the sheet leaves no chip pressed.
2. Phone detail page hides the tab bar (pushed page) and has a glass action bar; Edit first, History second, Delete as an icon button last.
3. Typed-URL 403 shows the same page for every refused case, keeps the address, reveals nothing about the page, and has one action (Back to home). No session goes to login, not to this page.
4. Phone form order is Location, Photos, Details (people are standing next to the asset). The location card shows a static preview that opens the full-screen picker; desktop shows the live map beside the form.
5. The account menu holds every theme option with icon, label and a check mark on the selected one (US-052 AC3: not colour alone).

## Proposed text keys (new or changed; glossary owner to confirm)

`forbidden.title` (لا يمكنك فتح هذه الصفحة / You can’t open this page), `action.go_home` (العودة إلى الرئيسية / Back to home), `loc.accuracy` (الدقة ±{m} م / Accuracy ±{m} m), `loc.tip` changed to «حرّك الخريطة أو المس نقطة لتضع الدبوس عليها.» / "Move the map or tap a point to put the pin on it.", `loc.none`, `loc.set_on_map`, `loc.use_this`, `loc.finding`, `loc.coords_hint`, `theme.label/system/light/dark`, `lang.switch` (as a group label), `action.logout`, `asset.outside_my_districts`, `asset.deleted_by_on`, `asset.delete_title/body`, `asset.restore_title/body`, `msg.asset_saved`, `msg.asset_restored`, `photo.open1-3`, `photo.count`, `photo.rules`, `photo.remove`, `nearby.title`, `nearby.m`, `form.discard_*`, `msg.check_fields`. All are shown red with "Show text keys".

## For Step B3 (shared tokens and patterns to put in design-system.md and the sitemap)

1. **Shell pattern** (used in 02, 03, 04, 05, 13): glass bars `position:absolute` over a scrolling solid `.page`; `--t` 56 px phone and 64 px desktop, `--b` 64 px with the tab bar and 0 without.
2. **Desktop top bar links**: padding 12 px, gap 4 px so the English Admin bar fits at 1366 px. 06-map should get the same.
3. **Account menu**: the full menu (who and role, three-way theme switch with icon, label and check, language switch, Log out) is on every screen. The `.acc` in 06 lacks Log out and the labels (US-002 AC3, US-052 AC3); needs aligning.
4. **Glass-shell sheet with a solid body** (the list's filter sheet), and the rule that bars under a scrim turn solid on a phone.
5. **Hash params** `theme` (besides `lang`, `w`, `role`, `state`) is added to cross-page links.
6. **Button order** in dialogs and form footers follows design-system.md section 7 (D-076): confirm first, Cancel second with initial focus; destructive confirm stays Forest.
7. **Fixed centre pin** (D-079): CSS-drawn head, stem and exact-point dot; muted until set; accuracy circle; see 05 (`.pin`, `.accr`, `.pinbox` with `--pt` and `--pb` as the visible-area padding).
8. **List status chips** behaviour (item 1 above) and the sitemap rule for the typed-URL page (decision 3).
9. **Known small item**: in 02 the cluster stand-ins carry an unused `data-g` attribute and no status donut (harmless).

## Open questions

None new. No story was unclear enough for a Q- entry.
