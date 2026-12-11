From: Designer   To: Lead   Ref: TASK-004 (review fixes for HO-018 and HO-019, files 02 to 05, 07 to 12, design-system.md)
Type: Handoff
Status: SUBMITTED

## Scope

Fixes to the Phase 02 review findings (BA HO-018 F-04, F-05, F-06, F-07, F-08, F-10, F-11, F-12, F-14; QA HO-019 TF-03, TF-04, TF-05, TF-09 and the Minor items on my files). Screens 01 and 06 were edited by the other Designer instance and are not in this handoff (see TB-029).

## Screens changed

| Screen | Change |
|---|---|
| 02 Home and navigation | `menu-item` hook on each section link (desktop and More panel); note updated |
| 03 Asset list | `state-loading`, `state-empty`, `state-error`; `result-count`, `category`, `status`, `district`, `municipality`, `date-from`, `date-to`, `tag` hooks; note updated |
| 04 Asset details | Restore dialog text matches 11; delete toast `removed` state (F-11); "Last edited" empty state `fresh` showing "—" (F-12); state hooks; note updated |
| 05 Add and edit asset | Invalid coordinates (`msg.latitude_invalid`, `msg.longitude_invalid`); live counters and `msg.max_length`, Save disabled with reason (D-081); photo too large (`msg.photo_size`); compact EN / ع toggle in phone and picker headers; `picker-map` and `picker-pin` hooks; picker sample values 26.420700 / 50.088800; `state-*` hooks; note updated |
| 07 Categories | Same text limits as 05 (name fields, counter, Save disabled with reason); no-permission block identical to 13; `state-*` hooks; note updated |
| 08 Dashboard | No-permission block identical to 13; `state-*` hooks; note updated |
| 09 Import | No-permission block identical to 13; `state-error` on the two error messages; note updated |
| 10 Users | No-permission block identical to 13; hooks for the form, dialogs and cancel; geofence server error (`msg.geofence_role_invalid`) explained in the note; note updated |
| 11 Deleted assets | No-permission block identical to 13; `state-*` hooks; search and cancel hooks; note updated |
| 12 Change history | No-permission block identical to 13; `state-*` hooks; note updated |
| 13 No permission | Unchanged (reference page) |
| design-system.md | Section 12 keys completed (new keys marked +); sections 11.12 (state hooks) and 11.13 (text limits, coordinates, compact toggle) added |

All changes use semantic tokens only, logical CSS, Arabic RTL as the default, and `.ph` for icons only. Every new state is reachable from the state bar of its screen.

## Story coverage

Screen notes list the stories per screen. For the changed screens:

- 03: US-018, US-019, US-020, US-021, US-022, US-046, US-048, US-052.
- 04: the restore and delete behaviour (US-044, US-045 via 11), and the details stories listed in its note.
- 05: the coordinate, text-limit and photo-size rules (D-079, D-081) and the stories listed in its note.
- 07: the category stories in its note, with the same text limits as 05.
- 08: US-032 (Admin only, D-014).
- 09: US-033 to US-036, US-040, US-049, US-050.
- 10: US-004 to US-007, US-037 to US-040.
- 11: US-044, US-045, US-048.
- 12: US-042, US-043, US-048.
- 02: US-001, US-002, US-003, US-046, US-052, NFR-015.

## Checklist from the Lead (TASK-004)

1. 05 invalid coordinates: done.
2. D-081 limits on 05: done.
3. 05 photo too large: done.
4. 05 phone header and picker toggle: done.
5. 05 picker hooks and sample values: done.
6. 07 text limits: done.
7. State hooks on 02 to 05 and 07 to 12: done. The Lead's names (`state-loading`, `state-empty`, `state-error`) are used; QA's TF-05 names differ (see open questions).
8. No-permission block on 07 to 12: done.
9. 04 and 11 restore dialog: done.
10. 04 delete toast and "Last edited" empty state: done.
11. design-system.md section 12: done.
12. Screen notes: done for all changed screens.

## Open questions

1. **Hook names (TF-05).** QA asked for `loading`, `empty`, `error`, `banner`, `toast`. This pass uses `state-loading`, `state-empty`, `state-error` per your checklist. Which names does the team use? The rename is mechanical.
2. **TF-06 on 08.** No status-drill hook: 08 has no status element apart from the KPI cards (`kpi-good`, `kpi-maint`, `kpi-out`). Add one, or is the KPI card enough?
3. **TF-10 remainder.** The confirm actions on 04 and 05 are still `<a>` links in the wireframes. Only the reset-password field on 10 has `autofocus`. Keep as is, or change?
4. **F-09 (BA text) and F-19.** Not in my list; not changed. Owner to confirm.
5. **Geofence server error.** `msg.geofence_role_invalid` (D-083) is drawn on no screen; it is noted on 10. Confirm that this is acceptable, or ask for a state.
6. **Verification.** No browser was run. The layout and state probe needs to run on 02 to 05 and 07 to 12 in AR and EN, light and dark, at 360 and 375 px, and on desktop. The `cnt()` and state-filter JS in 05 and 07 are the parts most likely to need a fix.
7. **Glossary.** `msg.latitude_invalid`, `msg.longitude_invalid`, `msg.max_length`, `msg.photo_size` are in the glossary. `msg.geofence_role_invalid`, `msg.asset_deleted`, `asset.details`, `action.saving`, `nav.back_assets`, `import.step2_hint`, `import.step3_hint` are proposed (+) and need the BA's Arabic and English text.

## Team board

TB-030 posted to the Lead (ACK of TB-027 and TB-028 included).
