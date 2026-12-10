# TASK-002: Personas, key user flows and sitemap (draft)

| Field | Value |
|---|---|
| Phase | 01 (early start for Phase 02) |
| Assignee | product-designer |
| Depends on | TASK-001 for final approval. Stays **DRAFT** until TASK-001 is approved |
| Can run in parallel with | TASK-001, TASK-003 |
| Status | SUBMITTED, held as DRAFT until Phase 01 gate |
| Time spent | ~7 min agent time |

## Goal
Give the BA and the BO an early, concrete picture of who uses GeoAssets and how, so that gaps in the requirements show up now rather than in Phase 02. **No screen designs yet**: wireframes come in Phase 02.

## Approved inputs
- `docs/00-inputs/business-requirements.md`, `docs/decisions/decision-log.md` D-001…D-031 (overrides the brief)
- Skills: read these files **before you start**: `.claude/skills/role-permissions/SKILL.md`, `.claude/skills/bilingual-rtl/SKILL.md`, `.claude/skills/apple-design-interaction/SKILL.md` (navigation and state rules only), `.claude/skills/frontend-design/SKILL.md` (writing section only, for now)
- If `docs/01-business-analysis/user-stories.md` exists while you work, align your flow names with its epics. Do not wait for it.

## Expected outputs (`docs/02-product-design/`)
1. `personas-and-flows.md`:
   - **3 personas** (System Administrator, Data Entry user working in the field on a phone, Viewer). For each: goals, context (device, place, connectivity), frequency of use, top frustrations, and what they must never be able to do.
   - **Key flows** as numbered steps, each including its error and edge paths:
     1. Register an asset on a phone in the field (pick location on map / use GPS, photos 1–3, nearby warning → Save anyway / Cancel, outside KSA → rejected, outside district for a geofenced user → blocked)
     2. Find an asset: search and filter, then the map, then the details
     3. Edit an asset and change its status
     4. CSV import with the Excel template, and the import report (duplicates skipped, nearby flagged, row errors)
     5. Admin: create a user, assign a role, turn geofencing on and assign districts
     6. Admin: delete an asset, view deleted assets, restore one, view an asset's history
     7. Manage categories (bilingual names, nearby distance)
     8. View the dashboard
     9. Switch language (AR ⇄ EN)
2. `sitemap.md`: screens, navigation and a screen × role visibility table that matches `role-permissions` exactly.
3. Handoff note `docs/handoffs/HO-002-design-to-lead.md` (status SUBMITTED), listing **requirement gaps or questions** you found while drawing the flows. This is the most valuable part for the BA.

## Acceptance checklist (Lead reviews against this)
- [ ] 3 personas, grounded in the brief and decisions (nothing invented about the organisation; assumptions labelled)
- [ ] All 9 flows, each with error/edge paths and the role that performs it
- [ ] Sitemap visibility table matches `role-permissions` exactly
- [ ] Bilingual and RTL considered (language switch, Arabic-first)
- [ ] Mobile considered (the field flow designed for a phone first)
- [ ] Permissions considered (what each persona cannot see or do)
- [ ] Gaps raised as questions, not silently decided
- [ ] Marked DRAFT until TASK-001 is approved

## Review notes
Filled in by the Lead.
