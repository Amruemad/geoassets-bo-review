# HO-002 — Personas, key flows and sitemap (draft) → Technical Lead

```
From: Product Designer   To: Lead   Ref: TASK-002
Type: Handoff
Status: SUBMITTED
```

## Delivered (all marked DRAFT until TASK-001 is approved)

| File | Content |
|---|---|
| `docs/02-product-design/personas-and-flows.md` | Personas (admin, Data Entry in the field on a phone, Viewer), shared flow rules, 9 flows with numbered error/edge paths, flow × role table |
| `docs/02-product-design/sitemap.md` | 19 screens with a proposed route for each; navigation for phone and desktop; screen × role and action × role tables (the action table copies the `role-permissions` matrix row for row) |
| `docs/questions/open-questions.md` | Added **Q-024 … Q-033**, the ten gaps that need a BO or Lead answer. The BA was also going to start at Q-024. The file had no rows after Q-023 when I added mine, so the BA's rows should continue from Q-034. Please check for an ID clash. |

No wireframes, as the brief says. `user-stories.md` did not exist while I worked, so flows are tagged with your proposed epic names. I will re-tag them with EP/US IDs when TASK-001 lands.

## Self-check against the acceptance checklist

- [x] **3 personas**, grounded in the brief and decisions. Names are illustrative. Devices, conditions and frequency of use are labelled **(assumption)**; nothing is claimed about the organisation.
- [x] **All 9 flows.** Each names its role(s), epic and decisions, and has error/edge paths numbered to the step they branch from.
- [x] **Sitemap visibility matches `role-permissions`.** Table 3.2 has one row per matrix row with the same ✅/❌ marks and sources; geofencing ¹ applies to the same three rows (add, edit, import).
- [x] **Bilingual and RTL:** Arabic first; Flow 9 covers the switch, including in the middle of a form and in dialogs; Arabic-Indic digits, Hijri and Gregorian dates, LTR isolation for numbers and coordinates; map not mirrored, controls on the start side; Arabic and English copy given where wording matters.
- [x] **Mobile:** Flow 1 is designed for a phone (two steps, so map dragging never fights with form scrolling); primary actions in the thumb zone; 44 px targets; phone and desktop navigation sketches.
- [x] **Permissions:** each persona has a "must never be able to" list; hidden-not-greyed rule; typed-URL → no-access screen; history, deleted assets and dashboard are admin only; geofencing only on Data Entry accounts.
- [x] **Gaps raised as questions** (below), not decided. Where a flow needed an answer to continue, it follows the suggested default and says so.
- [x] **Marked DRAFT.**

## Gaps and questions

The **DQ** IDs are the ones used in the flow files. "Q-" means a row now exists in `open-questions.md`. Priority means how much it affects design and build: **H** changes a flow or blocks the demo, **M** changes a screen, **L** is a detail.

### High

| DQ | Question | To | Suggested default | Q-ID |
|---|---|---|---|---|
| DQ-01 | **No base map is decided.** D-020 limits the map server to boundaries. Field staff can't place a pin without a street or satellite base map. Which one, reachable from phones and allowed for government use? | Lead → BO | OSM-based streets map for v1 | Q-024 |
| DQ-02 | **CSV import conflicts with D-013.** At least one photo is required, but CSV rows have no photos. | BO | Save imported assets without photos, mark them "No photo", and ask for a photo on the first edit | Q-025 |
| DQ-03 | **No district boundaries yet** (Q-016 deferred), or the server is down. What happens to the geofence check, the district filters and the district picker? A sample file for the demo? | Lead → BO | Block geofenced saves with a message; show filters and picker disabled with a reason; sample GeoJSON | Q-026 |
| DQ-04 | **Inconsistency between skills.** `role-permissions`: a geofenced user may edit only assets inside their districts. `geo-postgis`: the geofence check runs only on edits that **move** the asset. Can they change the status of an asset outside their districts? Can they move one in from outside? | BO (and fix one skill) | No to both; hide Edit on outside assets | Q-027 |
| DQ-30 | **Phones and the local install (D-017).** Browsers allow GPS and camera only on HTTPS (or localhost). How do field phones reach the BO's machine securely? Without it, Flow 1 falls back to manual pin placement. | Lead | Phase 03 decision (e.g. local HTTPS on the office network) | Q-030 |

### Medium

| DQ | Question | To | Suggested default | Q-ID |
|---|---|---|---|---|
| DQ-05 | Photo size limit and formats; iPhone HEIC. (Q-013's default of 5 MB JPG/PNG was not carried into D-013.) | BO | JPG, PNG, HEIC; 10 MB; compress on upload | Q-028 |
| DQ-07 | Does the nearby warning run on **edit**? D-002 speaks only of registering. | BO | Yes, when location or category changes | Q-029 |
| DQ-10 | Which asset fields are required (is the name required?), and maximum lengths for name and notes. | BA | Name required, max 150; notes optional, max 1,000 | — (BA spec) |
| DQ-11 | Which fields search looks in (number, name, notes?) and the final filter list (category, status, district, municipality, registration date range?). | BA | Search number and name; the five filters listed | — (BA spec) |
| DQ-14 | Saving twice after a network drop must not create two assets. | Lead | Phase 03 API design | — |
| DQ-15 | Session expiry in the middle of a form: the form, photos included, must survive re-login. Role or district changes for a logged-in user. | Lead | Phase 03 | — |
| DQ-17 | Identical rows inside one CSV file; rows near each other inside one file. | BO | Second identical row skipped; nearby rows flagged | Q-032 |
| DQ-18 | CSV columns: header language; category and status values in Arabic, English or both; can a historical registration date or a legacy asset number be imported? | BA → BO | Bilingual headers; accept both names; registration date = import date; a legacy number goes in notes | — (BA spec) |
| DQ-19 | Import limits (file size, rows); does the import keep running if the user leaves the page; can the report be downloaded? | Lead / BA | 10,000 rows, 5 MB; runs on the server; report as a UTF-8 BOM CSV | — |
| DQ-20 | Does every Excel 2016 build offer "Save as CSV UTF-8"? (It arrived in a later 2016 update.) The instructions in the template depend on it. | Lead (Developer spike) | Spike in Phase 02 | — |
| DQ-23 | Last admin and self-demotion; deactivating a user. | BO | Protect the last admin; deactivate, never hard-delete | Q-033 |
| DQ-26 | Category names unique? Deleting or retiring a category, especially one in use. No delete action is designed until this is answered. | BO | Unique per language; no delete while in use | Q-031 |

### Low (BA can settle in the spec, or the Lead can take the default)

| DQ | Question | Suggested default |
|---|---|---|
| DQ-06 | Minimum GPS accuracy before a location can be confirmed? | None; show the accuracy figure |
| DQ-08 | Nearby warning "Cancel": back to the form with input kept, or discard the whole registration? | Back to the form, input kept, nothing saved |
| DQ-09 | Is a status pre-selected on a new asset? | No pre-selection (forces a conscious choice) |
| DQ-12 | Do non-admins see "registered by" on asset details, given that history is admin only? | No |
| DQ-13 | One-tap status change on asset details (an extra path to an existing permission). | Not included unless the BA writes a story |
| DQ-16 | Two users editing the same asset at once. | The second save is refused with "Reload" |
| DQ-21 | District and municipality names may be Arabic only on the map server. | Show them as they come; ask the BO with Q-016 |
| DQ-22 | Geofencing default for new Data Entry users; districts on role change. | Off by default; cleared when the role changes |
| DQ-24 | Reason required on delete? Is history strictly append-only? | No reason; append-only |
| DQ-25 | Should restoring an asset run the nearby check? | No |
| DQ-27 | Allowed range for the per-category nearby distance; does 0 turn it off? | 1–100 m; 0 not allowed |
| DQ-28 | Dashboard counts as links to the matching filtered list. | Not included unless wanted; it is cheap |
| DQ-29 | Can users change their own password? | BA's authentication scope |

### Notes for the Lead (not questions)

- **Data Entry users can change the nearby distance for every category** (D-014 + matrix). This is correct per the decisions, but it affects everyone's duplicate warning. The BO may want to be aware of it.
- **Re-importing a file is safe** thanks to D-031 (exact duplicates are skipped). The flow relies on this for "connection lost during import" instead of adding a cancel/resume feature.
- The **"Save anyway" confirmation is recorded in history** (`geo-postgis`). Flow 6C shows it, so the admin can see who overrode a warning.

## Out of scope for this task

No wireframes, design system or screen notes; no US-ID mapping (stories didn't exist yet). These are Phase 02 work after TASK-001 is approved.

## Time

Started 2026-12-10 16:11 (from the brief). The finish time was not recorded by the agent; the Lead should fill it in from the session.
