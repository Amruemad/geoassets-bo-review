# Business Analysis revision 6, for your approval

Thank you for your approval to start. No code has been changed.

## What changed in the requirements
- **Roles:** System Administrator and Viewer only. The Viewer can also see the dashboard.
- **Location:** anywhere in Saudi Arabia, using no map service or boundary files from you.
- **Assets:** name up to 100 characters, notes up to 1,000; one optional photo (JPG or PNG, up to 5 MB); asset number and registration date generated and not editable.
- **Nearby warning:** 10 m, active assets of the same category, excluding the asset being edited; the user can save anyway.
- **Deleting:** soft delete; deleted assets disappear from lists, map, search and dashboard.
- **Dates and language:** Gregorian DD/MM/YYYY in Riyadh time; Arabic by default with English; right-to-left and left-to-right.
- **Categories:** Arabic and English names required and unique per language; a category linked to any asset cannot be deleted.
- **Dashboard:** total assets, by category and by status.

## Moved to future proposals (not delivered without your approval)
Data Entry role, geofencing, CSV and Excel import, change history, viewing and restoring deleted assets, district and municipality boundaries and filters, nearby distance per category, extra dashboard figures, Hijri dates, Created by and Last edited by.

## Recommendation
Correct the existing application and remove the unapproved features from the code; do not rebuild. Core functions (login, assets, list, map, categories, languages, packaging) are kept. The previous releases are not accepted releases; the corrected application would be a new version. About 189 of the 518 test cases would be retired and 212 reviewed. The plan also changes the method, skills, agents and workflows so that approvals come only from the named approver and specifications exist before coding.

## Documents
- [Requirements, revision 6](../01-business-analysis/requirements-spec.md) and [user stories](../01-business-analysis/user-stories.md)
- [Future proposals](../01-business-analysis/future-proposals.md)
- [Change Impact Analysis](../01-business-analysis/change-impact-analysis.md)
- [Correction plan](../03-engineering/correction-plan.md)
- [Time record and effectiveness review](../06-release/time-and-effectiveness.md)

## What we need from you
1. Approve revision 6, or list the changes.
2. Answer five open points (section 5 of the requirements): keep Arabic-Indic digits; keep the date filter on the list; accept a public national boundary dataset for the Saudi Arabia check; case-insensitive category names; keep the optional light and dark themes. Our recommendation for each is in the document.

Product Design starts after your approval.
