# Product Design update and Engineering Planning, for your review and approval

Business Analysis revision 6 is approved (D-105). Two things are now ready. Nothing in the code has changed.

## 1. Product Design (updated to revision 6)
Identity, design system and components are kept. Open the screens from the [screen index](../02-product-design/screens/README.md):
- Two roles only. Administrator menu: Assets, Map, Add asset, Categories, Dashboard, Users. Viewer: Assets, Map, Dashboard.
- Removed from the screens: Data Entry, geofence, districts and municipalities, boundary layers, CSV import, deleted assets, history, Hijri date, Created by and Last edited by, per-category distance, extra dashboard figures.
- Asset form: one optional photo (JPG or PNG, 5 MB), name 100 characters, notes 1,000, GPS optional, nearby warning (10 m).
- Dashboard: total, by status, by category, also for the Viewer. Dates are DD/MM/YYYY, Riyadh time.
- The three retired screens (import, deleted assets, history) are kept in `screens/retired/`, not deleted.
- Checked by rendering all 13 screens in Arabic and English, light and dark, phone and desktop: no layout or script errors. The Designer's first pass had two defects (missing icons, a map script error); they were found and fixed before publishing. Screen 03 still draws the status chips as single choice while the story says several can be chosen; this is logged (Q-083) for the next design change.
- Review so far: Designer (AI, Haiku) built it; the Lead (AI) checked it. **No human design review yet.**

## 2. Engineering Planning and Technical Specifications (draft, for your approval)
Written before any code change, in three levels:
- [Project-level specification](../03-engineering/v2/project-specification.md): what stays and what changes, target data model and API, **technology review with alternatives** (kept: TypeScript/Node, React, PostgreSQL + PostGIS, ArcGIS, Caddy; .NET and Java noted as alternatives if they are the company standard), the Kingdom-boundary source approach, security and logging, **a command-line recovery for a locked administrator**, test conditions.
- [Feature designs](../03-engineering/v2/feature-design-v2.md): eight features.
- [Task specifications](../03-engineering/v2/task-specifications-v2.md): ten correction tasks, each with files, data, API, validation, tests and "done when". About 6.5 hours of estimated AI work.

## What we need from you
1. **Q-080:** which technologies does the company use (language, database, hosting)? We will weigh them against the review. Reply "none" if there is no standard.
2. **Q-081:** may we download the Kingdom boundary file (geoBoundaries or Natural Earth) after you approve the plan, choose by an accuracy test and record its licence?
3. **Approve or change** the Product Design and the Engineering Planning & Technical Specifications. Code changes start only after your explicit approval. A human engineer's review of the specifications is still pending; tell us if you want that before you approve.

Measured time so far is in the [time log](../06-release/time-log.md); the method changes are in [approvers](../team/approvers.md).
