# Screens: index and story coverage

Status: SUBMITTED for review (TASK-004 Step B3). Owner: Product Designer.

Every file here is one self-contained HTML wireframe (no network, opens by double-click). Arabic RTL is the default, with an English LTR toggle; widths 360, 375 and 1366 in the state bar; light, dark and System theme; roles and states are chosen in the state bar and in the URL hash (`#lang=ar&w=375&role=admin&state=default&theme=dark`). Each file ends with a **screen note** (stories, roles, states, test hooks, glass use). "Show text keys" marks proposed glossary keys in red.

Role codes: **A** System Administrator, **DE** Data Entry user, **DE-g** Data Entry user with geofencing, **V** Viewer. "Not signed in" means the screen is shown before login.

## 1. Screen table

| # | File | Stories covered | Roles that see it | Key states (state bar) |
|---|---|---|---|---|
| 01 | `01-login.html` | US-001 (AC2 to AC5, AC7), US-008 (locked), US-046 (Arabic first, switch before login), US-052 (theme switch on the card), US-006 (no self-service reset: help line) | Not signed in | default, busy, failed, locked, session ended |
| 02 | `02-home-navigation.html` | US-001 AC1, US-002 (Log out in 2 taps), US-003 (menu per role, hidden not greyed), US-046, US-052 (account menu), NFR-015 | A, DE, V | default, more, account |
| 03 | `03-asset-list.html` | US-018 (list), US-019 (search), US-020 (category and status), US-021 (district, municipality), US-022 (date, Hijri shown), US-046, US-047, US-048, US-052; reads `#status=` and `#category=` from the dashboard | A, DE, V | default, filtered, filters, daterr, nobound, loading, empty, none, error |
| 04 | `04-asset-details.html` | US-023 (details), US-015 (delete with confirm, A), US-045 (restore, A), US-039 AC4 (outside my districts), US-043 (History link, A), US-047, US-048 | A, DE, DE-g, V (actions differ by role) | default, saved, photo, nophoto, delete, deleted, restore, restored, loading, notfound |
| 05 | `05-asset-form.html` | US-009 (add), US-010 (location: fixed centre pin, typed coordinates), US-011 (outside the Eastern Province), US-012 (1 to 3 photos), US-013 (nearby warning), US-014 (edit, status), US-016 (my location), US-017 (field flow on a phone), US-038 and US-039 (geofence blocks), US-041 (Could: my districts on the map) | A, DE, DE-g | add, picker, pickerset, pickergps, locating, gps, denied, timeout, filled, photos3, photoerr, invalid, outside, geofence, nobound, nearby, saving, failed, nocat, discard, edit, nophoto, conflict |
| 06 | `06-map.html` | US-024 (assets by status, clusters), US-025 (select a marker), US-026 (search and filter on the map), US-027 (boundary layers), US-046, US-052 | A, DE, V | default, zoomed, popup, nophoto, list, layers, nobound, filtered, search, empty, loading, error |
| 07 | `07-categories.html` | US-028 (view), US-029 (add), US-030 (edit, nearby distance), US-031 (delete unused only) | A, DE | default, add, adderr, exists, edit, inuse, editunused, delete, saved, loading, empty, error |
| 08 | `08-dashboard.html` | US-032 (total, by status, by category; zero state) | A | default, zero, loading, error |
| 09 | `09-import.html` | US-033 (Excel template), US-034 (upload CSV, whole-file refusal), US-035 (duplicates, nearby), US-049 (photos or ZIP, 500 MB), US-050 (progress, report), US-036 (Should: download report), US-040 (geofenced rows) | A, DE, DE-g | default, ready, uploading, processing, report, invalid, failed |
| 10 | `10-users.html` | US-004 (create), US-005 (role, last admin), US-006 (reset password), US-007 (deactivate, reactivate), US-037 (geofencing switch and districts) | A | list, saved, new, newde, newerr, edit, nodist, nobound, lastadmin, reset, deact, deacted |
| 11 | `11-deleted-assets.html` | US-044 (list, search), US-045 (restore), US-048 | A | default, search, restore, restored, empty, nomatch, loading, error |
| 12 | `12-change-history.html` | US-043 (history, before and after), US-042 (what an entry shows), US-048 | A | default, delres, import, literal, loading, error |
| 13 | `13-no-permission.html` | US-003 AC4, AC6, AC8, AC9 (typed URL, message in the saved language), US-002 AC3, US-046, US-052 | V, DE (and any role on a page it may not use) | default, typed URL |

Pages 07 to 12 also show a short "no permission" block in the state bar when a role without access is chosen (link to 13). Where geofencing does not change a screen, DE-g behaves as DE.

## 2. Coverage check: every story with a UI appears at least once

| Epic | Stories | Screen(s) |
|---|---|---|
| EP-01 Authentication and users | US-001 | 01, 02, 13 |
| | US-002 | 02 and the account menu on every screen, 13 |
| | US-003 | 02 (menu per role), 13 (no permission), the no-permission block on 07 to 12 |
| | US-004, US-005, US-006, US-007 | 10 |
| | US-008 | 01 (locked) |
| EP-02 Asset registration and editing | US-009, US-010, US-011, US-012, US-013, US-014, US-016, US-017 | 05 |
| | US-015 | 04 (delete dialog) |
| EP-03 List, search, filter, details | US-018 to US-022 | 03 |
| | US-023 | 04 |
| EP-04 Map | US-024 to US-027 | 06 |
| EP-05 Categories | US-028 to US-031 | 07 |
| EP-06 Dashboard | US-032 | 08 |
| EP-07 Import | US-033 to US-036, US-049, US-050 | 09 |
| EP-08 Geofencing | US-037 | 10 |
| | US-038, US-039, US-041 | 05 (and 04 for the AC4 note) |
| | US-040 | 09 |
| EP-09 History and deleted assets | US-043 | 12, History link on 04 |
| | US-044 | 11 |
| | US-045 | 11, 04 |
| EP-10 Language, digits, dates, theme | US-046 | language switch on every screen |
| | US-047, US-048 | cross-cutting: Arabic-Indic digits and Hijri plus Gregorian dates on 03, 04, 09, 11, 12 and every count |
| | US-052 | theme switch with labels on every account menu and on 01 |

### Stories with no screen of their own, and why

| Story | Why there is no screen |
|---|---|
| US-042 Record every change to an asset | Backend behaviour (audit writes). What it records is shown by screen 12 (US-043); no extra UI. |
| US-051 Back up the data every night | Operations (scheduled job on the server). No user interface. |
| US-047, US-048 | Rules that apply to every screen, not a screen. They are checked on each screen's note. |
| US-003 (enforcement) | The server refuses the request; the UI part (menu per role, screen 13) is covered above. |

No screen was drawn for a feature without a story. Two designer additions are not in a story and were approved by the Lead: the per-row Restore on screen 11 (D-080, same dialog text as 04) and the drill-down links from the dashboard to the list (`#status=`, `#category=`). The municipality block on the dashboard was removed (D-080).

## 3. Rules every screen follows (checked in each screen note)

- Arabic RTL first at 375 px, English LTR, desktop 1366 px; logical CSS only; mixed-direction text isolated.
- Status is always a shape plus a label. Hidden, not greyed, for actions a role can never use.
- One primary action per screen, on the start side (D-076). Touch targets of at least 44 px.
- Liquid Glass only on chrome (bars, sheets, dialogs, popovers); tables, lists, forms and charts are solid (D-067, D-074). Opaque fallbacks for reduced transparency.
- Every colour is a semantic token with a light and a dark value (D-075).
- Not rendered by the designer: the Lead's Playwright probe is the rendering check (see `HO-004-design-to-lead.md`).

## 4. Revision 6 (release 1.1.0, TASK-026)

Status: revision 6 SUBMITTED (HO-026). The designs below were superseded by the BO change requests CR-01 to CR-05 (D-091), built to the Lead's rules (D-092) and signed off as release 1.1.0 (D-094). The three screens carry a revision 6 block at the top of their notes; the old design stays below it as history. Nothing was redrawn. Build screenshots are linked from each note.

| # | File | Revision 6 | Reason |
|---|---|---|---|
| 01 | `01-login.html` | Split screen at 1024 px and wider (form on the start side, image on the end side), centred card over the image at 768 to 1023 px, image band above the form on a phone. The coast image is a still from the app's Esri imagery map, not a drawn backdrop. | CR-04 (D-091), D-092 rule 3 |
| 06 | `06-map.html` | Status chips move into a Filters panel opened by the filter button (toggle, count badge, `aria-expanded`); the popup anchored on the marker with the full field list and role-aware actions; cluster list popup with Back to the list. | CR-01 to CR-03 (D-091), D-092 rules 1 and 2, D-093 |
| 08 | `08-dashboard.html` | Panel grid: five KPI tiles, status donut with legend, map panel, category bars, top 10 municipalities, 12-month columns, recent assets. Admin only, as before. | CR-05 (D-091), D-092 rule 4; supersedes the municipality exclusion of D-080 for this screen |

Screens 02 to 05 and 07 and 09 to 13 are unchanged by release 1.1.0. Screen 03 (the list) now also reads `#municipality=`, `#from=` and `#to=` from the dashboard links; its revision note is still to come (see the team board).
