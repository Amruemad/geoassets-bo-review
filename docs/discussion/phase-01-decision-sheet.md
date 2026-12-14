# Phase 01 (Business Analysis): items that need your decision

Your brief is the reference. Each item below adds to it or changes it, and was decided without you. Please mark each one **Accept**, **Change** or **Reject**. References are to the decision log.

| # | Your brief | What the requirements now say | Ref | Your decision |
|---|---|---|---|---|
| 1 | Two users: System Administrator and Viewer | A third role, Data Entry user: adds and edits assets, cannot delete | D-004 | |
| 2 | Not mentioned | Data Entry can also import by CSV and manage categories; no dashboard or user management | D-014 | |
| 3 | Not mentioned | The Administrator creates accounts; the last Administrator cannot be removed; lockout and session rules | D-003, D-042, D-047 | |
| 4 | Use within Saudi Arabia | Version 1 covers the Eastern Province only; locations outside it are rejected (Al-Baha added for display) | D-062, D-063 | |
| 5 | An image of the asset | 1 to 3 photos, at least one required; JPG or PNG up to 10 MB, compressed | D-013, D-037 | |
| 6 | Identify nearby assets to avoid duplicates | Warning only, same category, 10 m by default (1 to 100 m per category); the user may save anyway | D-002, D-038, D-046, D-053 | |
| 7 | Delete assets | Soft delete; the Administrator views and restores deleted assets | D-005, D-029 | |
| 8 | Not mentioned | Full change history, visible to the Administrator only | D-006, D-028 | |
| 9 | Not mentioned | Geofencing: a Data Entry user can be limited to chosen districts | D-010, D-012, D-019, D-030, D-036, D-049 | |
| 10 | Not mentioned | CSV import with photos, Excel template and import report; duplicates skipped | D-008, D-031, D-048, D-055 | |
| 11 | Not mentioned | District and municipality boundaries from the organization's map service, as layers, filters and limits | D-016, D-020, D-061 | |
| 12 | Register date | Set by the system; "Created by" and "Last edited by" also stored; automatic asset number | D-043, D-044 | |
| 13 | Arabic and English | Arabic by default; Arabic-Indic digits; Hijri and Gregorian dates | D-025, D-026, D-050 | |
| 14 | Simple categories management | Bilingual names, unique; a category in use cannot be deleted | D-015, D-040 | |
| 15 | Dashboard: total, by category, by status | Also a municipality filter and further figures | D-096 | |
| 16 | Interactive map with search and filter | Satellite base map; clustering up close turned off; filter panel on the map | D-033, D-093 | |
| 17 | Computers and phones | "Use my current location"; speed targets; light and dark themes | D-051, D-052, D-075 | |
| 18 | Not mentioned | Runs on the organization's own machine, with a nightly backup | D-017, D-054 | |

Full wording and acceptance criteria: [requirements](../01-business-analysis/requirements-spec.md) and [user stories](../01-business-analysis/user-stories.md).
