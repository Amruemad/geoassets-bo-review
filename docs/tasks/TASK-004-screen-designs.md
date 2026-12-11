# TASK-004: Phase 02 screen designs, design system, final flows

| Field | Value |
|---|---|
| Phase | 02 |
| Assignee | product-designer |
| Depends on | Phase 01 gate (BO APPROVED 2026-12-10). BA revision 3 is in progress at the same time, but only touches scope wording (Eastern Province, live map layers) |
| Can run in parallel with | TASK-005 (Developer spike), BA revision 3 |
| Status | IN PROGRESS: Step B (identity approved by BO 2026-12-11) |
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

**Step A revision 2 (BO, D-071):** the BO rejected the "Gulf coast" colours. Redo every Step A output with:
- **Palette (BO's "Jade pebble morning"):** Sage `#7B9669`, Mist `#E6E6E6`, Forest `#404E3B`, Slate green `#6C8480`, Pale jade `#BAC8B1`. Measured contrast: white on Forest 8.86:1, Forest on Mist 7.1:1, Forest on Pale jade 5.05:1, white on Sage **3.28:1 (fails AA text)**, white on Slate **4.0:1 (fails AA text)**. So text and primary buttons use Forest (or a darker Forest shade for body text); Sage/Slate/Pale jade are surfaces, icons, borders, large graphics. Extra shades only for text and states, each listed with its ratio.
- **Logo:** same shape, recoloured to the palette (all variants, mark at 16 px, mono, dark).
- **Glass a little more transparent:** lower the fill opacity of each level (e.g. level 1 about 0.55–0.65, level 2 about 0.72–0.80, with saturate) and keep text readable: state the worst-case contrast for each level against the darkest backdrop that screen really shows (map imagery, login backdrop); if a level fails AA, give the text a plate. D-067 limits still apply.
- **Buttons, modern 2027 style:** pill shapes; primary solid Forest with a soft inner highlight; secondary tinted glass (Pale jade) with Forest text; tertiary text button; round 44 px glass icon buttons; segmented control (language switch, toggles); clear hover, pressed, focus-visible (double ring), disabled and loading states; 44 px minimum targets; motion only with `prefers-reduced-motion` respected. Show them all on the brand board.
- **Font:** IBM Plex Sans Arabic for both scripts, self-hosted (`@font-face` pointing to `/fonts/`, with system fallback in the wireframes).
- **Status colours:** must not be confused with the brand greens; keep shapes + labels.
- Outputs: the same as Step A (brand files, brand board, design-system tokens, `01-login.html`, `06-map.html`, `HO-004a` rewritten as revision 2), then stop for the BO.

**Step A revision 3 (BO, D-072): minimalist pass with `ui-ux-pro-max`.** Keep the revision 2 palette, logo, glass levels and font. Simplify the brand board's button set and the two hero screens to a minimalist style: remove decoration that has no job (e.g. the arrow bubble on the primary button, faint pins in the login backdrop if they add noise), one primary action per screen, calm spacing on an 8 px grid, fewer borders and shadows, clear type hierarchy. Run the skill's pre-delivery checklist (`references/pro-rules.md`) on both screens and include the result in `HO-004a` (revision 3). Then stop for the BO.

**Step B (BO approved Step A on 2026-12-11) — split in two parallel parts:**
- **B1** (designer 1): `02-home-navigation`, `03-asset-list`, `04-asset-details`, `05-asset-form`, new `13-no-permission`.
- **B2** (designer 2): `07-categories`, `08-dashboard`, `09-import`, `10-users`, `11-deleted-assets`, `12-change-history`.
- **B3** (after B1+B2, one designer): `screens/README.md`, `personas-and-flows.md`, `sitemap.md`, Step B additions to `design-system.md`, handoff `HO-004`.
Reference for every screen: `01-login.html`, `06-map.html`, `brand/brand-board.html`, `design-system.md` (approved). Same token block, icon sprite, fonts, state bar (lang, width, role, state, theme, Play transitions), data-test hooks, screen note format. B1 and B2 never edit `design-system.md` or each other's files; anything shared they need goes in their handoff note for B3.

**Step B, original text:** restyle every screen to the identity and finish any missing ones (all 13 + "no permission"), then the original handoff `HO-004`.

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
