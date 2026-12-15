# GeoAssets — Requirements Specification

**Revision 6 · approved by the Business Owner 2026-12-15, after the corrections listed in section 6.** Basis: your brief and your decisions of 2026-12-14 (D-103). It replaces revision 5. Earlier "approved by BO" marks were not yours.
Companions: [user stories](user-stories.md) · [future proposals](future-proposals.md) · [traceability](traceability.md) · [change impact analysis](change-impact-analysis.md) · [correction plan](../03-engineering/correction-plan.md)

## 1. Purpose and approved scope
A simple web system to register a public body's field assets, find them on a map and list, and see basic figures. Saudi Arabia, Arabic and English, computer and phone browsers. Initial size 10,000 assets and 50 user accounts.

## 2. Roles and permissions
| Action | System Administrator | Viewer |
|---|:-:|:-:|
| Log in, log out, switch language | ✅ | ✅ |
| View list, details, photo, map; search and filter | ✅ | ✅ |
| Dashboard | ✅ | ✅ |
| Add, edit, delete assets | ✅ | ❌ |
| Manage categories | ✅ | ❌ |
| Manage user accounts | ✅ | ❌ |

The server enforces every permission.

## 3. Functional requirements
| ID | Requirement | Stories | Your decision |
|---|---|---|---|
| R-01 | Login and logout; the Administrator creates accounts, changes roles, resets passwords, deactivates and reactivates; the last active Administrator is protected | US-001–007 | 3 |
| R-02 | Session, password and failed-login protection (engineering decision: 8 h session, 60 min idle, 8+ characters with letter and digit, 15 min lock after 5 failures) | US-008 | 3 |
| R-03 | Add and edit assets: name (≤100), category, status (good, needs maintenance, out of service), location, notes (≤1,000) | US-009, 010, 014, 017 | 12 |
| R-04 | Asset number and registration date are generated and cannot be edited. Created by and Last edited by are not required | US-009, 014 | 12 |
| R-05 | A location must be inside Saudi Arabia, using a boundary source chosen in Engineering Planning (accuracy, coverage, licence). No tolerance margin and no extra rule for coastal or marine points | US-011 | 4 |
| R-06 | One optional photo, JPG or PNG, ≤5 MB. No camera, GPS or physical presence required | US-012 | 5 |
| R-07 | Nearby warning: 10 m, active assets of the same category, excluding the asset being edited; the user may save anyway | US-013 | 6 |
| R-08 | Delete is soft; deleted assets are excluded from lists, map, search and dashboard | US-015 | 7 |
| R-09 | Asset list, details, search, and filter by category, status and registration date (inclusive range in Riyadh time, either bound alone) | US-018–020, 022, 023 | brief |
| R-10 | Interactive map with status shown, asset popup, search and filter; Esri Hybrid base map | US-024–026 | 16 |
| R-11 | Optional "use my current location" | US-016 | 17 |
| R-12 | Categories with required, unique Arabic and English names; a category linked to any asset, deleted ones included, cannot be deleted | US-028–031 | 14 |
| R-13 | Dashboard: total assets, by category, by status | US-032 | 15 |
| R-14 | Arabic by default, switch to English, right-to-left and left-to-right | US-046, 047 | 13 |
| R-15 | Gregorian dates, DD/MM/YYYY, Riyadh time | US-048 | 13 |

## 4. Non-functional requirements
| ID | Requirement |
|---|---|
| N-01 | Pages load within 3 s; search and filters respond within 2 s, under documented test conditions (machine, network, data, browser) |
| N-02 | Initial size 10,000 assets and 50 user accounts; these are starting figures, not system limits, and not 50 concurrent users |
| N-03 | Works on current desktop and phone browsers, from 360 px wide |
| N-04 | Arabic digits in the Arabic interface with correct input, search and display. Users' data and permissions are protected; technical and security logs are kept (no business audit history) |
| N-05 | Delivered as a runnable, testable application; no purchase of infrastructure or production services is assumed |

**Engineering recommendations, not requirements:** nightly backup and restore, HTTPS deployment, production hosting (your decision 18). Light and dark themes are an optional design improvement (decision 17).

## 5. Your answers to the open points (D-105)
| ID | Decision |
|---|---|
| OP-1 | Keep Arabic-Indic digits in the Arabic interface, with correct input, search and display |
| OP-2 | Keep the registration-date filter: inclusive of both days, Riyadh time, either bound alone |
| OP-3 | Use a suitable available source for the Kingdom's boundary, chosen in Engineering Planning by accuracy, coverage and licence; no tolerance margin, no extra coastal or marine rule |
| OP-4 | English category names are unique ignoring letter case, with leading and trailing spaces removed; Arabic search rules do not change stored data or uniqueness |
| OP-5 | Keep light and dark themes as an optional improvement |

## 6. Corrections applied after your review (2026-12-15)
US-012 AC6 (5 MB); US-032 AC8 (30-day figure removed); US-028 and US-029 (no per-category distance); US-030 (names only); US-008 AC4 (a locked administrator cannot reset their own password; recovery is an engineering decision); US-011 (tolerance and coastal points removed); US-013 AC10 removed; US-015 AC3 and US-047 (references to removed features); capacity wording (N-02). A scan of every acceptance criterion for removed features, old limits and per-category distance found no other leftovers.
