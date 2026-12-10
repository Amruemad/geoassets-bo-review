# Open Questions

Any agent adds a row here instead of guessing. The Lead answers or forwards to the Business Owner (BO).
Once answered, the decision is copied into `docs/decisions/decision-log.md`.

| ID | From | To | Question | Suggested default | Status | Answer |
|---|---|---|---|---|---|---|
| Q-001 | Lead | BO | Nearby assets: what distance counts as a possible duplicate, and should the system warn or block? | Warn only; same category; within 10 m; adjustable per category | ANSWERED | D-002 |
| Q-002 | Lead | BO | Who creates user accounts and assigns roles? | System Administrator, from a simple Users screen | ANSWERED | D-003 |
| Q-003 | Lead | BO | Will field staff register assets? | Field staff get Administrator accounts | ANSWERED | D-004 (new Data Entry role) |
| Q-004 | Lead | BO | Is a deleted asset removed permanently? | Soft delete | ANSWERED | D-005 |
| Q-005 | Lead | BO | Is a history of changes needed? | Audit history | ANSWERED | D-006 |
| Q-006 | Lead | BO | Asset number typed or generated? | Generated, unique | ANSWERED | D-007 |
| Q-007 | Lead | BO | Existing records to import? | CSV import | ANSWERED | D-008 |
| Q-008 | Lead | BO | Photos per asset? | One, optional | ANSWERED | D-009 |
| Q-009 | Lead | BO | Must data be hosted inside Saudi Arabia? | Assume yes until confirmed | ANSWERED | D-017 (local machine first) |
| Q-010 | Lead | BO | Do asset and category names need both Arabic and English values? | Interface bilingual; category names bilingual; asset names as entered | ANSWERED | D-015 |
| Q-011 | Lead | BO | Deadline for final submission? | — | ANSWERED | D-022 (Tuesday 2026-12-15) |
| Q-012 | Lead | BO | Geofencing: how is a user's boundary defined, and what happens outside it? | Admin draws one polygon per user on the map; saving outside it is blocked with a message; Viewers unaffected | ANSWERED | D-012 (predefined districts) |
| Q-013 | Lead | BO | Photos: is at least one photo required, or optional up to three? | At least 1 required, max 3, 5 MB each, JPG/PNG | ANSWERED | D-013 |
| Q-014 | Lead | BO | Can the Data Entry user manage categories or import CSV? | No categories; CSV import allowed | ANSWERED | D-014 |
| Q-015 | Lead | BO | Districts: where do district boundaries come from, and can one user be assigned several districts? | Admin uploads district boundaries (GeoJSON) once; a user can have one or more districts | ANSWERED | D-016, D-019 (several districts per user: yes) |
| Q-016 | Lead | BO | Map server: which product and protocol (e.g. ArcGIS Server REST, GeoServer WMS/WFS), its URL, and which layers (districts, municipalities, …)? | — | DEFERRED | BO: leave for now. Partly answered → D-020: layers = districts and municipalities only; assets in PostGIS. Still open: product, protocol, URL. |
| Q-017 | Lead | BO | Arabic UI: Western digits (0–9) or Arabic-Indic digits (٠–٩)? | Western digits | ANSWERED | D-025 (Arabic-Indic in Arabic UI) |
| Q-018 | Lead | BO | Show a Hijri date as well as the Gregorian date? | No | ANSWERED | D-026 (both) |
| Q-019 | Lead | BO | Reject coordinates outside Saudi Arabia? | Yes, sanity box | ANSWERED | D-027 (yes, KSA polygon) |
| Q-020 | Lead | BO | Who can see an asset's change history? | Admin and Data Entry | ANSWERED | D-028 (admin only) |
| Q-021 | Lead | BO | Can soft-deleted assets be viewed and restored, and by whom? | Admin only | ANSWERED | D-029 (admin only) |
| Q-022 | Lead | BO | Does geofencing apply to admins? | Data Entry only | ANSWERED | D-030 (Data Entry only) |
| Q-023 | Lead | BO | CSV import: is a row near an existing asset imported or held? | Import and flag | ANSWERED | D-031 (exact duplicate skipped; otherwise saved and flagged). 'Exact' = same category + location + name (BO confirmed) |
