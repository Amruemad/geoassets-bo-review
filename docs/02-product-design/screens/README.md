# Screens: index and story coverage

Status: revision 7 (requirements revision 6, D-103 to D-105) SUBMITTED for review (TASK-032, HO-021). Owner: Product Designer.

Every file here is one self-contained HTML wireframe (no network, opens by double-click). Arabic RTL is the default, with an English LTR toggle; widths 360, 375 and 1366 in the state bar; light, dark and System theme; roles and states are chosen in the state bar and in the URL hash (`#lang=ar&w=375&role=admin&state=default&theme=dark`). Each file ends with a **screen note** (stories, roles, states, test hooks, glass use). "Show text keys" marks proposed glossary keys in red.

Role codes: **A** System Administrator, **V** Viewer. There are two roles only (D-103). "Not signed in" means the screen is shown before login.

## 1. Screen table

| # | File | Stories covered | Roles that see it | Key states (state bar) |
|---|---|---|---|---|
| 01 | `01-login.html` | US-001 (AC2 to AC5, AC7), US-008 (locked), US-046 (Arabic first, switch before login), US-052 (theme switch on the card), US-006 (no self-service reset: help line) | Not signed in | default, busy, failed, locked, session ended |
| 02 | `02-home-navigation.html` | US-001 AC1, US-002 (Log out in 2 taps), US-003 (menu per role, hidden not greyed), US-046, US-052 (account menu), NFR-015 | A, V | default, more, account |
| 03 | `03-asset-list.html` | US-018 (list), US-019 (search), US-020 (category and status), US-022 (registration date from and to, either alone), US-046, US-047, US-048, US-052; reads `#status=` and `#category=` from the dashboard | A, V | default, filtered, filters, daterr, loading, empty, none, error |
| 04 | `04-asset-details.html` | US-023 (details), US-015 (delete with confirm, A), US-003 AC6, US-047, US-048, US-046, US-052 | A, V (actions differ by role) | default, saved, photo, nophoto, delete, loading, notfound |
| 05 | `05-asset-form.html` | US-009 (add), US-010 (location: fixed centre pin, typed coordinates), US-011 (outside Saudi Arabia), US-012 (one optional photo, 5 MB), US-013 (nearby warning, 10 m), US-014 (edit, status), US-016 (my location), US-017 (field flow on a phone) | A | add, picker, pickerset, pickergps, locating, gps, denied, timeout, filled, photoerr, invalid, outside, nearby, saving, failed, nocat, discard, edit, nophoto, conflict |
| 06 | `06-map.html` | US-024 (assets by status, clusters), US-025 (select a marker, zoom to it, Edit for A), US-026 (search and filter on the map), US-046, US-052 | A, V | default, zoomed, popup, nophoto, list, filtered, search, empty, loading, error |
| 07 | `07-categories.html` | US-028 (view), US-029 (add), US-030 (edit names), US-031 (delete unused only) | A | default, add, adderr, exists, edit, inuse, editunused, delete, saved, loading, empty, error |
| 08 | `08-dashboard.html` | US-032 (total, by status, by category; zero state) | A, V | default, zero, loading, error |
| 10 | `10-users.html` | US-004 (create), US-005 (role, last admin), US-006 (reset password), US-007 (deactivate, reactivate) | A | list, saved, new, newerr, edit, lastadmin, reset, deact, deacted |
| 13 | `13-no-permission.html` | US-003 AC4, AC6, AC8, AC9 (typed URL, message in the saved language), US-002 AC3, US-046, US-052 | V (and any role on a page it may not use) | default, typed URL |

Pages 07, 08 and 10 also show a short "no permission" block in the state bar when a role without access is chosen (link to 13). Screens 09, 11 and 12 are not part of revision 7 and are not listed here.

## 2. Coverage check: every story with a UI appears at least once

| Epic | Stories | Screen(s) |
|---|---|---|
| EP-01 Authentication and users | US-001 | 01, 02, 13 |
| | US-002 | 02 and the account menu on every screen, 13 |
| | US-003 | 02 (menu per role), 13 (no permission), the no-permission block on 07, 08 and 10 |
| | US-004, US-005, US-006, US-007 | 10 |
| | US-008 | 01 (locked) |
| EP-02 Asset registration and editing | US-009, US-010, US-011, US-012, US-013, US-014, US-016, US-017 | 05 |
| | US-015 | 04 (delete dialog) |
| EP-03 List, search, filter, details | US-018, US-019, US-020, US-022 | 03 |
| | US-023 | 04 |
| EP-04 Map | US-024, US-025, US-026 | 06 |
| EP-05 Categories | US-028 to US-031 | 07 |
| EP-06 Dashboard | US-032 | 08 |
| EP-10 Language, digits, dates, theme | US-046 | language switch on every screen |
| | US-047, US-048 | cross-cutting: Arabic-Indic digits and Gregorian dates on 03, 04 and every count |
| | US-052 | theme switch with labels on every account menu and on 01 |

### Stories with no screen of their own, and why

| Story | Why there is no screen |
|---|---|
| US-003 (enforcement) | The server refuses the request; the UI part (menu per role, screen 13) is covered above. |
| US-047, US-048 | Rules that apply to every screen, not a screen. They are checked on each screen's note. |

No screen was drawn for a feature without a story. The drill-down links from the dashboard to the list (`#status=`, `#category=`) are kept; they were approved with the dashboard in revision 6.

## 3. Rules every screen follows (checked in each screen note)

- Arabic RTL first at 375 px, English LTR, desktop 1366 px; logical CSS only; mixed-direction text isolated.
- Status is always a shape plus a label. Hidden, not greyed, for actions a role can never use.
- One primary action per screen, on the start side (D-076). Touch targets of at least 44 px.
- Liquid Glass only on chrome (bars, sheets, dialogs, popovers); tables, lists, forms and charts are solid (D-067, D-074). Opaque fallbacks for reduced transparency.
- Every colour is a semantic token with a light and a dark value (D-075).
- Not rendered by the designer: the Lead's Playwright probe is the rendering check.

## 4. Revision 7 (TASK-032, requirements revision 6)

Status: revision 7 SUBMITTED (HO-021). Scope is removal only, plus the additions the approved stories require on screen 06 (popup fields and actions, US-025 AC8 and AC9). The roles are System Administrator and Viewer. Each screen note has a revision 7 line that lists what changed on that screen.
