# HO-018b · BA to Lead · TASK-018 (user guide, Arabic and English, glossary check)

From: Business Analyst   To: Lead   Ref: TASK-018
Type: Handoff   Status: SUBMITTED   Date: 2026-12-12

## What was produced

| File | What it is |
|---|---|
| `docs/06-release/user-guide-ar.md` | Arabic user guide (primary). Sections 1 to 8: what the app does and roles; log in, language, theme, log out; map; add and edit; list, details, delete and restore, history; CSV import; administration; common messages. |
| `docs/06-release/user-guide-en.md` | English guide, same seven sections plus the messages table (section 8). |
| `docs/06-release/glossary-additions.md` | Proposal only. Message keys in the server files that are missing from the approved glossary, with their texts. The approved `glossary.md` is not edited. |
| `docs/questions/open-questions.md` | Rows Q-071 to Q-074 added (see below). |
| `docs/team/team-board.md` | ACK by BA on TB-031 to TB-035. TB-041 posted to Lead. |

## Result of the glossary check

- Server message files: 92 `msg.*` keys in `ar.json` and 92 in `en.json` (same keys in both).
- **63 of the 92 keys are not in the approved glossary** (sections 7 and 8). They are listed in `glossary-additions.md` section A, with the Arabic and English text copied from the server files. Includes the six keys named in TB-032 and `msg.geofence_role_invalid`, `msg.category_not_found`.
- 29 keys are in the glossary. **15 of them have different wording** in the glossary and in the app (`glossary-additions.md` section C). The guide uses the app text, because that is what users see and QA tests. Q-071 asks the BO which text is approved.
- Naming: the glossary uses `import.*` for some import texts that the app keys as `msg.import_*` (section B).

## How the guides were checked

- **Labels:** every quoted label and message was copied from `app/web/src/i18n/ar.json` and `en.json`. I did not have a shell to run a full machine diff. I spot-checked 20 quoted phrases (10 Arabic, 10 English) with search against the JSON files: all 20 match exactly.
- **Screenshots:** 32 references, 16 per language, all reused from `docs/05-testing/evidence/p04/` (none created). Each path was checked against the folder listing.
- **Phone navigation:** the tab bar in the built list screen (`task-011/list-AR-375-light.png`) shows المزيد / الأصول / الخريطة, with Map on the start side, as the sitemap says.
- **Permissions:** stated from the role-permissions matrix. Data Entry cannot delete, cannot see history, the dashboard or deleted assets, and can be geofenced. Viewer is read-only. Users, dashboard, history, deleted assets and delete are admin only.
- **Form:** no requirement IDs, no decision IDs and no ASSUMPTION marker in either guide (searched).
- **Digits:** Arabic guide uses Arabic-Indic digits in prose (D-025), as the app does. CSV column names, file names and URLs stay in Latin script.
- **Length:** both guides are task-based, in the brief's section order, and cover the messages in one table. Install steps are linked, not repeated (`docs/06-release/install-guide.md`, which is still English only; the guide says so).

## Facts not in the labels (sources)

| Fact in the guide | Source |
|---|---|
| Session ends 8 hours after login or after 60 minutes idle; unsaved form input survives a new login | D-047, D-056 |
| Login locked for 15 minutes after five failed attempts | D-047 (text from `msg.account_locked`) |
| Language follows the account; theme is saved on the device only | D-050, D-082 (Q-061) |
| Restore can be used from the deleted asset's details as well as from Deleted assets (admin only) | D-080 (Q-063), D-029 |
| Full name and username read-only after creation | D-080 (Q-065) |
| Category name and distance rules; deletion blocked when any asset (including a deleted one) uses it | D-040, D-046 |
| Nearby default 10 m, changed per category | D-002, D-046 |
| Import limits 10,000 rows, 10 MB CSV, 500 MB upload, JPG or PNG photos up to 10 MB | D-048, D-055, D-037 |
| Name 1 to 150 characters, notes up to 1,000 | D-045 |
| Photos 1 to 3 | D-013 |

## Assumptions (raised as Q-074)

- **ASSUMPTION (UI detail):** the phone "More" list, where the desktop links sit, and the map control names (Zoom in, Zoom out, My location) come from the design and screenshots. Only the phone tab bar was seen on the build. Raised as Q-074: QA checks the guide's steps on the build in Phase 05.

## Open questions (in `docs/questions/open-questions.md`)

| ID | To | Question | Suggested default |
|---|---|---|---|
| Q-071 | BO (via Lead) | Which wording is approved for 15 message keys where the glossary and the app differ | The app text |
| Q-072 | BO (via Lead) | Megabyte spelling: "ميغابايت" (app, server texts) or "ميجابايت" (glossary, most web labels) | "ميجابايت" everywhere |
| Q-073 | BO (via Lead) | Add the 63 missing keys to the glossary in revision 5, with one key per text | Yes, with the app texts |
| Q-074 | Lead → QA | Check the guide's navigation and control names on the build | Yes, in Phase 05 |

## For the Lead

1. **Q-070 is marked ANSWERED but does not match D-083.** Q-070 gives the key `msg.geofence_role` and a different text. D-083 (the decision log wins) gives `msg.geofence_role_invalid` with "التقييد الجغرافي متاح لمستخدمي إدخال البيانات فقط" / "Geofencing applies to Data Entry users only". The app uses the D-083 key and text, and the guide does too. Suggest correcting the Q-070 row.
2. Megabyte spelling differs inside the app (Developer files). This is Q-072; no change to the guide is needed after the decision.
3. The English install guide is not translated. The Arabic guide links to it and says so. The Arabic version is Phase 06 work (install guide, section header).
4. Nothing in the requirements or user stories changed. The approved `glossary.md` is not edited.
5. Task time was not recorded in the brief; I did not edit the brief. Start date 2026-12-12.

## Team board

- Read `team-board.md` at start and again before submitting. Entries addressed to BA or All from earlier tasks were acknowledged in those tasks (TB-001, TB-005, TB-008, TB-010, TB-013, TB-015, TB-020, TB-026). TB-031 to TB-035 (To: All) are acknowledged now.
- TB-041 posted to Lead with the summary.
- No other entry is open for BA.

## Assumptions and decisions I made

- I used the app's wording in the guide where the glossary differs (section C), and I did not write the glossary change myself.
- I used a single structure for both guides (sections 1 to 8). The English headings are plain, and the Arabic headings follow the same order.
- The guide calls the `Delete` action "حذف" / "Delete" as the app does. The glossary's "Delete (record kept)" term is not used, because the app shows the plain label.
