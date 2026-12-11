# HO-004: Phase 02 Product Design, final handoff

From: Designer   To: Lead   Ref: TASK-004
Type: Handoff   Status: SUBMITTED

## 1. What is delivered (all in `docs/02-product-design/`)
- `personas-and-flows.md`: 3 personas, 10 flows tagged with EP and US, location picker (D-079) stated once. DRAFT removed.
- `sitemap.md`: 13 screens, navigation per device, visibility by role and action. DRAFT removed.
- `design-system.md`: sections 0 to 10 plus new 11 (Step B patterns) and 12 (all proposed text keys, for the BA's glossary).
- `screens/01` to `13` (self-contained HTML, Arabic RTL first, English toggle, 360/375/1366, light/dark/System) with a screen note each, and `screens/README.md` (screen, stories, roles, states, coverage check).
- Earlier handoffs: HO-004a (Step A), HO-004b1 (02 to 05, 13), HO-004b2 (07 to 12).

## 2. Phase summary
- **Step A (rev 1 to 5):** identity, Jade palette, glass rules, logo, login (01) and map (06) as hero screens; BO approved after rev 5 with green Good (D-078).
- **Step B1:** screens 02 to 05 and 13. **B2:** 07 to 12. **B3 (this step):** cross-screen alignment and docs.
- B3 edits to screens: 03 reads one `CATS` list (lights, trees, signs, bins) and drill-down `#category=bins`; 06 account menu now matches 02 (who, labelled theme switch with checks, language, Log out), de2 and "تلقائي" added, category ids aligned (`signs`, `bins`); desktop top-bar link padding 12 px on 06 to 12; the same full account menu added to 07 to 12; 08 got the missing `--c-pat4` token (it was used but undefined). Restore dialog on 04 checked against 11: title, body, buttons (Restore first, Cancel focused) and toast are identical. Title rule (D-080) applied on all content screens.

## 3. Story coverage check
Every story with a UI appears on at least one screen (table in `screens/README.md` section 2):
EP-01: US-001, 002, 003, 004, 005, 006, 007, 008. EP-02: US-009 to US-017. EP-03: US-018 to US-023. EP-04: US-024 to US-027. EP-05: US-028 to US-031. EP-06: US-032. EP-07: US-033 to US-036, US-049, US-050. EP-08: US-037 to US-041. EP-09: US-043, 044, 045. EP-10: US-046, 047, 048, 052.
**No screen, by design:** US-042 (backend audit write; what it records is shown on 12), US-051 (nightly backup, operations). US-003 server enforcement and US-047/US-048 (rules on every screen) have no screen of their own beyond 13 and the per-screen notes.
No feature without a story was added. Two designer additions already approved by the Lead: per-row Restore on 11 (D-080) and drill-down links from the dashboard.

## 4. TASK-004 acceptance checklist
| Item | Result |
|---|---|
| Must stories covered | Yes (section 3) |
| RTL checklist per screen (AR 375, AR desktop, EN desktop) | Done by code, logical CSS only, LTR isolates; not rendered by me |
| States designed | Yes: loading, empty, error, disabled, success per screen (see README key states) |
| Status never by colour alone | Yes: shape plus label; chart bars have patterns |
| Permissions match role-permissions | Yes (sitemap section 3); no-permission block links to 13 |
| Touch targets 44 px or more, one-handed field registration | Yes by design (05, primary at the bottom on a phone) |
| Self-contained HTML | Yes, no network, fonts and icons inline or local |
| No features beyond the stories | Yes (section 3) |
**Honest limit:** I have no browser here, so nothing was rendered by me in this step. The Lead's Playwright probe passed on B2 earlier; the B3 edits (account menu on 06 to 12, `CATS` on 03, `--c-pat4` on 08, 12 px padding) need one more probe run, both themes, 360/375/1366, English Admin bar at 1366.

## 5. Decisions relied on
D-067 (glass, solid for tables and forms), D-071 (Jade palette), D-072 (ui-ux-pro-max), D-074 (glass in CSS), D-075 (theme, device only), D-076 (primary on the start side, confirm order), D-077 (map tools), D-078 (Good is green, `--on-good`), D-079 (fixed centre pin), D-080 (title rule, restore on 04 and 11, no past-imports list, no municipality block, read-only name and username on edit, state-bar roles), plus D-062, D-064, D-065.

## 6. Open
- **Q-061** (BO): theme labels and device-only theme. Wireframes use "تلقائي" until answered.
- **Q-053, Q-054** (BO, from Step A, still OPEN): official product name on the logo; co-branding with the body's emblem. Defaults in use: keep the name; no co-branding.
- Suggestion for the Developer: 06 uses an `armchair` icon for Benches because the sprite has no tree icon; the shared category list (lights, trees, signs, bins) is in 03, 07 and 08, while 06 sample data still has a "bench" category. Flagged for the Lead to confirm or for 06's sample data to follow the list.

## 7. Next
BA and QA cross-review of the screens (TB entry posted); then the Phase 02 gate.
