# GeoAssets: review copy for the Business Owner

GeoAssets is a bilingual (Arabic RTL and English) web app for registering field assets, finding them on an interactive map, tracking their status and viewing a dashboard.

**Latest:** [Specifications approved, four points applied](docs/discussion/reply-7-to-bo.md) · [Corrections applied](docs/discussion/reply-6-to-bo.md) · [Product Design and Engineering Planning](docs/discussion/reply-5-to-bo.md) (Business Analysis rev 6 [approved](docs/discussion/reply-4-to-bo.md))

The full implementation: [complete ZIP](https://github.com/Amruemad/geoassets-bo-review/releases/tag/full-implementation) · [browse code and documents](https://github.com/Amruemad/geoassets-bo-review/tree/implementation) · [releases](https://github.com/Amruemad/geoassets-bo-review/releases) · [issues](https://github.com/Amruemad/geoassets-bo-review/issues)

Review goes one phase at a time, starting with Phase 01. The `main` branch holds the Phase 01 to 03 review documents.

> **Please note:** the application was built before your approval. Any "approved" or "signed off" inside the documents does not mean approved by you.

| Phase | Read first | Everything |
|---|---|---|
| 01 Business Analysis | [Discussion pack](docs/discussion/phase-01-business-analysis.md) | [Requirements](docs/01-business-analysis/requirements-spec.md), [user stories](docs/01-business-analysis/user-stories.md), [traceability](docs/01-business-analysis/traceability.md), [glossary](docs/01-business-analysis/glossary.md) |
| 02 Product Design | [Discussion pack](docs/discussion/phase-02-product-design.md) | [Design system](docs/02-product-design/design-system.md), [sitemap](docs/02-product-design/sitemap.md), [personas and flows](docs/02-product-design/personas-and-flows.md), [screens 01–13](docs/02-product-design/screens/), [brand board](docs/02-product-design/brand/brand-board.html) |
| 03 Engineering Planning | [Discussion pack](docs/discussion/phase-03-engineering.md) | [Architecture](docs/03-engineering/architecture.md), [plan](docs/03-engineering/plan.md), [spike report](docs/03-engineering/spike-report.md) (as they stood before building started); [feature designs](docs/03-engineering/feature-design.md) and [task specifications](docs/03-engineering/task-specifications.md) (written 2026-12-14 from the implemented solution) |

**Start here:** [reply to your review](docs/discussion/reply-to-bo.md) · [answers to your questions](docs/discussion/answers-to-bo.md) · [Phase 01 decision sheet](docs/discussion/phase-01-decision-sheet.md)

Background: [the BO brief](docs/00-inputs/business-requirements.md) · [every decision](docs/decisions/decision-log.md) (`D-xxx`) · [every question and its answer](docs/questions/open-questions.md) (`Q-xxx`).

## Open the screens

GitHub Pages serves this review copy. Start at the [review home page](https://amruemad.github.io/geoassets-bo-review/), then open any screen. The HTML files also open locally by double-click.

The designs are the latest revisions (requirements revision 5, design records revision 6). A few screens link to screenshots of the later built app; those 15 images are included so the links work. The decision log and the questions also mention later phases; implementation, testing and release are on the `implementation` branch.

## Tracker

[Issues](https://github.com/Amruemad/geoassets-bo-review/issues) hold the epics, user stories, tasks, change requests and bugs, linked to each other: epic → story → build task → bug, and epic → design, task → specification. They were added here on 2026-12-14, so GitHub creation dates show that day. Their comments were copied too; test cases are on the `implementation` branch.

## How to give feedback

Open an **issue** for each point (**Issues → New issue → BO feedback**), or comment on a line of a file. Say which phase and which item (for example `US-012` or `D-062`), and whether it is a **change**, a **question** or an **approval**.

Please tell us which of Phases 01 to 03 you accept and what must change.
