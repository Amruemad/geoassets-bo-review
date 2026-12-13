# Phase 04 — Implementation: discussion pack

> For the BO review session. **Status:** built and Lead-approved. Releases 1.0.0 and 1.1.0 are signed off by the BO. **1.2.0 and 1.2.1 are waiting for your retest.**
> Sources: `app/`, `docs/04-implementation/`, `docs/tasks/`, `docs/approvals/approval-log.md`, `docs/05-testing/defect-log.md`.

## 1. What we built, release by release

| Release | What it contains | Your status |
|---|---|---|
| **1.0.0** | Every Must story: login and roles, assets with photos, nearby warning, Eastern Province and geofence checks, history, soft delete and restore, categories, users, CSV import with photos, map with clusters and boundary layers, dashboard, Arabic and English with RTL, light and dark mode, Docker install, nightly backup | Signed off (D-090) |
| **1.1.0** | CR-01 filter on the map · CR-02 status chips in the filter panel · CR-03 popup on the asset · CR-04 split login page · CR-05 ArcGIS-style dashboard · DEF-005 marker click opens the popup · D-093 no clustering closer than 1:50,000, a cluster click lists its assets | Signed off (D-094) |
| **1.2.0** | CR-07 dashboard filtered by one or more municipalities · US-041 restored (a geofenced user sees their districts on the add map) · list status chips take several statuses · login theme check mark, Hijri date on recent assets | **Retest pending** |
| **1.2.1** | DEF-006 photo preview shows the whole photo · DEF-007 popup buttons whole and wrapping · DEF-008 map always draws the base map after moving between pages · 2,000 test assets across KSA (`npm run seed:ksa`) | **Retest pending**, not tagged yet |

## 2. What we understood from your change requests

- **CR-01, CR-02:** the map's filter button opens filters **on the map**, not the asset list. The status chips are inside that panel (D-091).
- **CR-03:** clicking one asset opens a popup **anchored on it**, showing its details and actions (D-091, D-092).
- **CR-05, CR-07:** an ArcGIS-style dashboard. Every figure opens the filtered list, and a municipality filter limits the **whole** dashboard (D-092, D-096).
- **D-093:** clustering only when zoomed out further than 1:50,000. A click on a cluster lists its assets.

## 3. Decisions the Lead made for you: please confirm or change

| Decision | What the Lead chose |
|---|---|
| D-096 | The dashboard filter was first planned as **one municipality at a time**. 1.2.0 was built for **one or more** (`/dashboard?municipality=<id>,<id>`). Please confirm several is what you want. The choice is not remembered between visits. |
| D-092 | The detail of CR-01…05 (what the popup shows, the filter panel, the drill-down links). |
| DEF-004 / 005 / 006 / 007 / 008 | Fixed by the Lead directly rather than by relaunching the Developer agent, to save cost (D-085). Each fix has a regression test. |
| D-100 | The KSA-wide test assets are view-only outside the Eastern Province. |

## 4. Still open

| Item | Question for you |
|---|---|
| 1.2.0 sign-off | Please retest CR-07 (dashboard by municipality), US-041 and the list status chips. |
| 1.2.1 sign-off | Please retest the photo preview, the map popup buttons and moving between pages to the map. Then we tag `v1.2.1` and build the package. |
| Test data | Keep the 2,000 KSA test assets on the stack for the demo, or remove them (`npm run seed:10k:remove`)? |

## 5. Points to discuss tonight

1. Anything you saw in 1.2.0 / 1.2.1 that should be a **new change request**?
2. **Dashboard:** one municipality or several at a time? Should the choice be remembered?
3. With 2,000+ assets on the map, is the **cluster and popup** behaviour right for your field staff?
4. **Priorities for the next release:** for example the Future list in Phase 01 (export to Excel, changing one's own password, extra asset fields).
