From: Product Designer   To: Technical Lead   Ref: TASK-032
Type: Handoff
Status: SUBMITTED

Body:

## 1. What was done

Design update to requirements revision 6 (D-103 to D-105). Scope was removal only, plus the two additions that the approved stories require on screen 06 (popup fields and actions, US-025 AC8 and AC9). Identity, palette, glass style, icons, components and the light and dark themes are unchanged. Screens 09, 11 and 12 were not edited (you retire them).

Roles in every file: System Administrator (`admin`) and Viewer (`viewer`). The Data Entry role keys (`de`, `de2`) are gone.

## 2. Files changed

| File | Change |
|---|---|
| `docs/02-product-design/screens/02-home-navigation.html` | Role select admin/viewer. Desktop nav: Map, Assets, Categories (admin), Dashboard (admin, viewer), Users (admin), Add asset (admin). Import and Deleted links removed. Phone tab bar: admin Map, Assets, More; viewer Map, Assets, Dashboard. More panel: Categories, Dashboard, Users. Account menu roles updated. Keys `action.import`, `deleted_assets`, `role.data_entry` removed. Notes, tap counts and permission table updated. |
| `docs/02-product-design/screens/03-asset-list.html` | Role select admin/viewer. District and municipality filter selects removed; the no-boundaries banner and the Hijri span removed. Dates are Gregorian DD/MM/YYYY only; the table date cell has no Hijri tooltip. Empty photo tile has no text. Empty-state Import button removed. Nav and phone tab bar as in 02. Note rewritten (no district, no Data Entry, no Hijri). Variable `de` in the filter code renamed `dr` (daterr state). Keys removed: `action.import`, `import_csv`, `deleted_assets`, `district`, `municipality`, `data:d.*`, `import.no_photo`, `msg.boundaries_unavailable`, `role.data_entry`. |
| `docs/02-product-design/screens/04-asset-details.html` | Role select admin/viewer. States `deleted`, `restore`, `restored` removed; "Imported asset, no photo" now "Asset without a photo". Action bar: Edit (admin) and Delete icon (admin) only; History and Restore removed. Deleted and district banners removed. Gallery is one hero photo (no thumbs, no counter, no prev/next). Created by, Last edited by and the fresh rows removed. Restore dialog and restored toast removed. Dates Gregorian only. Delete body text: "It will disappear from lists, the map, search and the dashboard." Note updated. |
| `docs/02-product-design/screens/05-asset-form.html` | Role admin only. States `photos3`, `geofence`, `nobound` and the boundaries message removed; `nophoto` is "Edit asset without a photo". Photo section is one optional slot ("One optional photo, JPG or PNG, up to 5 MB."); no count and no required-photo banner. Name limit 100 characters (`data-max="100"`, live counter). Photo refused message: 5 MB. Location outside Saudi Arabia uses `msg.outside_saudi` (was `msg.outside_province`). District shapes and labels removed from the map and picker. Created by row removed. Nearby warning stays with the fixed 10 m (per US-013 AC14). Notes and test hooks updated. |
| `docs/02-product-design/screens/06-map.html` | Role admin/viewer. Layers button, layers panel and boundary outline and labels removed (no switch remains). States `layers` and `nobound` removed. Popup (desktop and phone) adds registration date and coordinates, a Zoom to asset action (both roles) and Edit (admin only). Phone peek Add asset admin only. Phone tab bar as in 02. Keys removed: `data:d.*`, `layer.*`, `boundary_layers`, `msg.boundaries_unavailable`, `import.no_photo` (replaced by `photo.none`), `action.import`, `deleted_assets`, `role.data_entry`. Added keys: `action.edit`, `popup.zoom_to`, `photo.none`. Revision 7 note block added. |
| `docs/02-product-design/screens/07-categories.html` | Role admin only. Nearby-check distance column, per-row distance cells and the distance field in the dialog removed. Keys removed: `category.nearby_distance`, `category.distance_hint`, `category.distance_edit_hint`, `category.list_hint`, `nearby.m`, `unit.m`, `msg.distance_range`, `role.data_entry`, `action.import`, `deleted_assets`. Broken note fragment fixed. Name rule note: at most 60 characters. Stories note: US-028 to US-031 without the distance; US-031 counts assets that are removed as in use. Nav and phone tab bar as in 02 (phone More for admin, Dashboard for viewer). |
| `docs/02-product-design/screens/08-dashboard.html` | Viewer can open the page: nav and phone tab bar show Dashboard for admin and viewer. Only total, status (donut and legend) and category bars remain. Removed: the municipality filter and top 10 municipalities block, the monthly chart, the recent assets list, the map panel, the 30-day figure, the Hijri dates and the no-permission block for Data Entry. Note: revision 7 block added; the 1.0.0 notes are kept under a "notes of the 1.0.0 layout" heading. |
| `docs/02-product-design/screens/10-users.html` | Roles: System Administrator and Viewer only. Geofencing section (switch, district picker, chips, district list, boundaries warning) removed. Geofencing column removed from the table and the phone rows. Data Entry users replaced by Viewer sample users (viewer2, viewer3, sara.k as Viewer; names kept). Role cards: admin and viewer. States `newde`, `nodist`, `nobound`, `edit` (now a Viewer), keys `data:d.*`, `geofence.*`, `role.data_entry*`, `msg.select_district`, `msg.boundaries_unavailable`, `action.import`, `deleted_assets` removed. Deactivate text no longer mentions the change history. Note updated. |
| `docs/02-product-design/screens/13-no-permission.html` | Role select admin/viewer. Data Entry accounts, nav links to Import and the Data Entry typed URL removed. Viewer nav: Dashboard added (Viewer may open it). Stories line: Import, History, Deleted assets, Data Entry removed. Keys removed: `action.import`, `role.data_entry`. |
| `docs/02-product-design/screens/01-login.html` | Notes only: two wording changes that used the word "history" (the note titles). No role, layout or key change. |
| `docs/02-product-design/screens/README.md` | Rewritten for revision 7: roles, screen table (09, 11, 12 not listed), coverage table without EP-07, EP-08, EP-09, and the stories removed (US-027, US-033 to US-045, US-049 to US-051, US-037 to US-041). Revision 7 section. |
| `docs/02-product-design/sitemap.md` | Rewritten for two roles: screen list (09, 11, 12 removed), navigation by role (phone and desktop), visibility and actions by role. Map popup actions noted. |
| `docs/02-product-design/personas-and-flows.md` | Rewritten for two roles: personas (Noura as admin1, Sami as viewer1), flows 1 to 9 without import, geofencing, deleted and history flows. Data Entry persona and flows removed. Photo rule one optional photo up to 5 MB; nearby distance 10 m fixed; dates Gregorian. |
| `docs/02-product-design/design-system.md` | Revision 7 paragraph added (removal only). Removed: layers panel and boundary layers, district labels and chips, geofencing switch, import stepper and CSV keys, before and after cells (11.5 and 11.6), result pills, deleted and history keys, dashboard municipality, monthly and recent-assets components (13.8, 13.9), the 30-day tile sentence, the Hijri date rules, Restore dialog and actions, the Data Entry action rows. Keys updated. Photo limit 5 MB. |

Not changed: `docs/02-product-design/screens/09-import.html`, `11-deleted-assets.html`, `12-change-history.html` (Lead retires them).

## 3. Story coverage (rev 6 stories with a screen)

| Story | Screen(s) |
|---|---|
| US-001, US-002, US-003, US-046, US-052 | 01, 02, 13 and the account menu on each screen |
| US-004 to US-007 | 10 |
| US-008 | 01 (locked) |
| US-009 to US-014, US-016, US-017 | 05 |
| US-012 (5 MB, one photo) | 05 |
| US-013 (fixed 10 m) | 05 (nearby dialog) |
| US-015 | 04 (delete dialog) |
| US-018, US-019, US-020, US-022 | 03 |
| US-023 | 04 |
| US-024, US-025, US-026 | 06 (popup with Zoom to asset and Edit for admin) |
| US-028 to US-031 | 07 |
| US-032 | 08 (both roles) |
| US-047, US-048 | cross-cutting, each screen note |

Stories removed from the design: US-021, US-027, US-033 to US-045, US-049 to US-051, US-037 to US-041.

## 4. Checks run by the Designer

- Grep over `docs/02-product-design/` (screens 01 to 08, 10, 13 and the four documents) for: Data Entry, de/de2 role keys, geofen, district, municipal, boundar, Hijri, Created by, Last edited, history, import, CSV, 10 MB, 3 photos, nearby distance, deleted-assets, restore, province. Result: no matches in the edited files, except the words "deleted" and "delete" that describe the soft delete of an asset (US-015), and CSS "!important" and "glass layer" wording. The one JS variable named `de` in 03 was renamed.
- Permission check: each `data-ro` gate in the edited screens uses `admin` or `viewer` only. Viewer sees screens 03, 04, 06, 08 and 13. Users (10) and Categories (07) show the no-permission block for Viewer.
- Phone width: bottom tab bar has three tabs in every edited screen.
- Not done: I did not render the screens in a browser. The Lead's probe (`tools/qa/probe_screens.py`) is the rendering check.

## 5. Open questions (added to docs/questions/open-questions.md)

- Q-082 Navigation order: the brief lists Assets, Map, Add asset, Categories, Dashboard, Users; the design keeps Map first (US-024). Default: Map first.
- Q-083 Screen 03 status chips: single choice in the design; US-020 AC2 and the built list are multi-select (TB-050). Not changed. Default: redraw as multi-select.
- Q-084 Renamed key `msg.outside_province` to `msg.outside_saudi` (text: "The location must be inside Saudi Arabia."). Developer and glossary must match.
- Q-085 Layers button and panel removed from screen 06 entirely. Confirm no map layer control is needed.
- Q-086 Popup fields and actions added on screen 06 (registration date, coordinates, Zoom to asset, Edit for admin) per US-025 AC8 and AC9. Confirm.
- Q-087 Viewer's phone tab bar uses Dashboard in place of More. Confirm.

## 6. Notes for the Lead

- Sample data on 10 uses Viewer accounts where the design had Data Entry users (names kept). No new feature.
- The 13 nav now lists Dashboard for Viewer, matching 02.
- Dashboard 08 still uses the donut for status (the brief asks for "by status"); the bar list is kept for categories.
- Not changed: the "System" label on login (TB-029 follow-up) and the theme label open question Q-061.
