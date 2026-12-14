# Change Impact Analysis (D-103)

**2026-12-14 · for Business Owner review.** Effect of your 18 decisions on the existing application (release 1.2.1). "Keep" means no functional change.

## 1. By decision
| Decision | Features / requirements | Design (screens) | Architecture, data, API | Code | Size |
|---|---|---|---|---|---|
| 1, 2 Two roles | R-01, permissions | 10 Users; menus | role checks on every route; role constraint | permissions, users, routes | Medium |
| 3 Accounts | R-01, R-02 | none | none | Keep | None |
| 4 All Saudi Arabia | R-05 | messages | replace province check with a national outline; no map service | boundaries module, loader, messages | Medium |
| 5 One optional photo, 5 MB | R-06 | 05 form, 04 details | photo limit and position | asset rules, photo slots, list and popup | Small |
| 6 Nearby 10 m fixed | R-07 | 07 Categories | drop distance column | categories, nearby | Small |
| 7 No deleted view or restore | R-08 | remove 11 | remove 2 endpoints | routes, page | Small |
| 8 No business history; keep technical logs | N-04 | remove 12 | remove history table, writes, endpoint; **add security logging** | history module, asset service, page | Medium |
| 9 No geofencing | – | 10, 05 | remove `user_district`, checks | users, place check, form, picker | Medium |
| 10 No CSV or Excel | – | remove 09 | remove import job and 4 endpoints | imports module, page, libraries | Medium (removal) |
| 11 No district or municipality boundaries | – | 03 filters, 06 layer switches, popup | remove boundary endpoints and layers | filters, map | Medium |
| 12 Name 100; Created by not shown | R-03, R-04 | 04 details | validation | rules, details | Small |
| 13 Gregorian DD/MM/YYYY | R-15 | all dates | none | date formatting | Small |
| 14 Category uniqueness on the name | R-12 | none | change unique index | migration, category service | Small |
| 15 Dashboard: 3 figures, Viewer allowed | R-13 | 08 | simpler query, new permission | dashboard | Small |
| 16 Map | R-10 | none | none | Keep (clustering, Esri Hybrid) | None |
| 17 GPS optional; theme optional; targets | N-01, R-11 | none | performance test conditions | Keep; document tests | Small |
| 18 No assumed infrastructure | N-05 | none | backup and deployment become recommendations | Keep; reword documents | Small |

## 2. What is kept
Login, sessions, lockout and user administration; asset create, edit, soft delete; list, search, details; map, clustering, popup, GPS; categories; bilingual RTL/LTR layout and themes; photo processing; packaging. This is most of the core application.

## 3. Documents, tasks and tests
- **Product Design:** update screens 03–08 and 10; retire 09, 11, 12; flows and sitemap.
- **Architecture and specifications:** update the data model, API list, feature designs; rewrite task specifications for the correction tasks.
- **Tasks:** TASK-013 (CSV import) is retired; 007, 008, 009, 010, 011, 012 and 014 need correction tasks.
- **Test cases (518):** about 189 belong to removed stories (retire), 212 to changed stories (review and update), 117 to unchanged stories (keep). This count is by story heading and is an upper bound for the changes. All automated tests must be re-run; previous results do not carry over to the corrected version.
- **Bugs and releases:** earlier fixes in kept code stay. Releases 1.0.0 to 1.2.1 are **not accepted releases**; the corrected application should be a new version (proposed 2.0.0).
- **GitHub issues:** stories of removed features should be labelled `future`, not deleted.

## 4. Risks
| Risk | Response |
|---|---|
| Removing features breaks shared code | Remove one feature per task; run all tests after each |
| National boundary precision near borders | Choose the dataset with you (OP-3); document tolerance |
| Old documents mistaken as approved | Mark revision 5 documents as superseded |
