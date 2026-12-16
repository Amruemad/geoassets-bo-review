# TASK-032: Product Design update to Business Analysis revision 6

| Field | Value |
|---|---|
| Phase | 02 (correction cycle) |
| Assignee | product-designer (model: haiku) |
| Depends on | Business Analysis rev 6, BO APPROVED 2026-12-15 (D-105) |
| Can run in parallel with | TASK-033 (Engineering Planning, Lead) |
| Status | SUBMITTED, AI reviewed 2026-12-16 (108 renders, 0 defects after 2 fixes). BO approved the functional direction 2026-12-16; **visual review by a person: PENDING** |
| Time spent | Lead records launch and return clock times in `docs/06-release/time-log.md` |

## Goal
Bring the 13 screens, sitemap, flows and design-system text in line with the approved scope. **Keep** the identity, palette, glass style, icons, components, light/dark themes and everything not listed below. **Remove** only what the approved scope no longer contains. Do not invent new screens or features.

## Approved inputs
`docs/01-business-analysis/requirements-spec.md` (rev 6), `user-stories.md` (rev 6), `future-proposals.md`, `change-impact-analysis.md`, decisions D-103…D-105. Roles are only **System Administrator** and **Viewer**.

## Expected outputs and exact changes
Do not delete or rename files; the Lead retires screens 09, 11 and 12. Edit these files in place:

| File | Change |
|---|---|
| `02-home-navigation.html` | Menu for Administrator: Assets, Map, Add asset, Categories, Dashboard, Users. Viewer: Assets, Map, Dashboard. Remove Import, Deleted assets, History entries and any Data Entry role variant |
| `03-asset-list.html` | Remove district and municipality filters and the "no photo / import" markers. Keep category, status, registration-date filters (from/to, either alone, DD/MM/YYYY) and search |
| `04-asset-details.html` | Remove district, municipality, Hijri date, Created by, Last edited by, History link. One photo only. Show number, name, category, status, location, notes, registration date (DD/MM/YYYY). Edit and Delete for administrator only |
| `05-asset-form.html` | One optional photo slot (JPG or PNG, 5 MB). Remove districts outline/legend and geofence messages. Keep location picker, GPS button (optional), nearby warning dialog (10 m, "Save anyway" / "Cancel"). Name counter 100, notes 1,000 |
| `06-map.html` | Remove boundary layer switches (district, municipality, sub-municipality, province) and district/municipality lines in the popup and Hijri date and "last edited". Keep clustering from 1:50,000, status markers, filter panel, popup with View details and Zoom to asset (Edit for administrator) |
| `07-categories.html` | Remove the nearby-distance field and column. Names (Arabic, English) and asset count only; delete refused when linked to any asset |
| `08-dashboard.html` | Only: total, by status, by category. Remove municipality filter, top municipalities, monthly chart, recent assets, map panel, 30-day figure. Viewer can open it |
| `10-users.html` | Roles System Administrator and Viewer only. Remove geofence toggle, district picker and Data Entry variants |
| `01-login.html`, `13-no-permission.html` | Keep unless they mention removed features |
| `09-import.html`, `11-deleted-assets.html`, `12-change-history.html` | **Do not edit.** The Lead retires them |
| `sitemap.md`, `personas-and-flows.md`, `design-system.md`, `screens/README.md` | Remove Data Entry persona/flows, import, deleted assets, history, geofencing, boundary layers, Hijri; update menus and permissions; keep everything else |

Dates everywhere: Gregorian DD/MM/YYYY, Riyadh time. Arabic digits remain in the Arabic interface.

## Acceptance checklist (Lead reviews against this)
- [ ] No mention of Data Entry, geofence, district/municipality, import, CSV, history, deleted-assets screen, Hijri, Created by, nearby distance per category, 3 photos, 10 MB in the edited files (Lead greps)
- [ ] Every state of the edited screens still renders in light and dark, Arabic 375 px and English 1366 px (Lead runs `tools/qa/probe_screens.py`)
- [ ] Identity and components unchanged
- [ ] Permissions match the rev 6 matrix; Viewer sees the dashboard
- [ ] Handoff note `docs/handoffs/HO-021-design-to-lead.md` lists each file changed and what was removed, status SUBMITTED, and any question in `docs/questions/open-questions.md`

## Review notes
Filled in by the Lead.
