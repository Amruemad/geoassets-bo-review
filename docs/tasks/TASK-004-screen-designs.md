# TASK-004: Phase 02 screen designs, design system, final flows

| Field | Value |
|---|---|
| Phase | 02 |
| Assignee | product-designer |
| Depends on | Phase 01 gate (BO APPROVED 2026-12-10). BA revision 3 is in progress at the same time, but only touches scope wording (Eastern Province, live map layers) |
| Can run in parallel with | TASK-005 (Developer spike), BA revision 3 |
| Status | IN PROGRESS: Step A (identity checkpoint) |
| Time spent | Started 2026-12-10 17:25 |

## Goal
Design every screen the approved stories need, Arabic RTL first and phone first, so that the Developer can build them in Phase 04 without guessing.

## Amendment 2026-12-10 (BO): identity, logo and glass style — D-067, D-068
The work now runs in two steps.

**Step A: identity checkpoint (stop after this).**
- `brand/`: `logo.svg` (primary, Arabic + English lockup), `logo-en.svg`, `logo-ar.svg`, `logo-mark.svg` (icon only, readable at 16 px; also `favicon.svg`), and one-colour and dark-background versions.
- `brand/brand-board.html`: a single self-contained page with the logo in its variants and minimum sizes, the palette with hex values and contrast ratios, the typography (Arabic + Latin) with the type scale, the glass surface levels with their CSS, the status colours and shapes, and do/don't examples.
- `design-system.md` updated with these tokens.
- Two hero screens restyled to the full identity: `01-login.html` and `06-map.html`.
- Handoff `HO-004a-design-to-lead.md` (SUBMITTED) with a short design rationale: why these colours are easy on the eye, and how the logo relates to assets and maps.

**Step B (after the BO approves Step A):** restyle every screen to the identity and finish any missing ones (all 13 + "no permission"), then the original handoff `HO-004`.

Rules: an original identity (no copies of Apple's or anyone's marks); glass rules of D-067; contrast WCAG AA; eye-friendly palette; RTL first and 375 px first; self-contained HTML (inline the SVG logo or reference `../brand/`).

## Approved inputs
- `docs/01-business-analysis/` (approved): `requirements-spec.md`, `user-stories.md`, `glossary.md`
- `docs/decisions/decision-log.md` D-001…D-065. Note the latest: **v1 covers the Eastern Province only** (D-062); boundary layers are shown **live from the BO's ArcGIS map service** (D-061); Esri hybrid base map with the ArcGIS Maps SDK for JS and its clustering (D-033, D-051, D-059); English district names may be missing → show the Arabic name (D-064).
- Your own draft: `docs/02-product-design/personas-and-flows.md`, `sitemap.md` (update them; remove DRAFT once they match the stories)
- Skills: re-read `frontend-design`, `apple-design-interaction`, `bilingual-rtl`, `role-permissions` in `.claude/skills/`.

## Expected outputs (`docs/02-product-design/`)
1. `personas-and-flows.md` and `sitemap.md` updated to the approved stories (re-tag flows with EP/US IDs). Decide the location-picking interaction (tap and drag a marker vs fixed centre pin, D-032 point 6), state it once, and use it everywhere.
2. `design-system.md`: palette (4–6 named hex values; the 3 status colours, accessible and colour-blind safe, each with its icon shape), typography (one self-hosted family covering Arabic and Latin, type scale), spacing, components and their states (empty, loading, error, disabled, success). A calm, clear utility app for a public body: the brief's "simple and easy" wins over decoration.
3. `screens/`: one **self-contained HTML wireframe per screen** (inline CSS, no external CDN, no JavaScript frameworks), **Arabic RTL at 375 px** as the primary layout, plus a toggle or second file for **English LTR**, and a desktop layout (≥ 1366 px) where it differs. Use real content from the glossary and the stories' test data, with Arabic-Indic digits and Hijri + Gregorian dates in Arabic. The map can be a static placeholder image area with markers drawn in CSS/SVG.
   Minimum screens: login · home/navigation · asset list with search and filters · asset details (with history link for admin) · add/edit asset (location, photos, nearby-warning dialog, outside-province and geofence errors) · map with clusters, legend, boundary-layer toggles and popup · categories list and add/edit · dashboard · CSV import (upload CSV + photos, progress, report) · users list and add/edit (role, geofencing with district picker) · deleted assets · change history · "no permission" page.
4. `screens/README.md`: a table of screen → file → stories (US-NNN) covered → roles that see it.
5. Handoff `docs/handoffs/HO-004-design-to-lead.md` (SUBMITTED) with the story coverage check and any questions.

## Acceptance checklist (Lead reviews against this)
- [ ] Every Must story that has a screen is covered, and the coverage is in `screens/README.md`
- [ ] Every screen passes the `bilingual-rtl` checklist (Arabic 375 px, Arabic desktop, English desktop)
- [ ] All states designed (empty, loading, error, disabled, success); messages use glossary keys
- [ ] Status never shown by colour alone
- [ ] Permissions: what each role sees matches `role-permissions` exactly
- [ ] Touch targets ≥ 44 px; the field registration flow works one-handed on a phone
- [ ] Wireframes are self-contained HTML that open by double-click
- [ ] No features beyond the approved stories

## Review notes
Filled in by the Lead.
