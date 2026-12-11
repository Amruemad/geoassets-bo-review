# HO-016 · BA to Lead · TASK-016 (theme story)

From: Business Analyst   To: Lead   Ref: TASK-016
Type: Handoff   Status: SUBMITTED   Date: 2026-12-11

## What was produced (all in `docs/01-business-analysis/`)

| File | Change |
|---|---|
| `user-stories.md` | New **US-052 · Choose a light or dark theme** (EP-10, Must, D-075/D-076): **15 acceptance criteria** (default, follows device, switch location, explicit choice, kept on the device, device-only with no server write, storage unavailable or invalid value, contrast in both themes, map unchanged, status shape + label, reduced transparency, independence from language, no raw colours, permission, AC-UI). Subtasks ST-120 to ST-122. Header revision 4, epic table and priority summary (Must 48). |
| `requirements-spec.md` | New **FR-057** (theme switch) in 4.10 and new **NFR-016** (contrast 4.5:1 text, 3:1 large text and UI parts, both themes). Revision 4 note at the top. No other requirement text changed. |
| `glossary.md` | Four proposed terms in section 6: المظهر / Theme, تلقائي / System, فاتح / Light, داكن / Dark. Revision note. |
| `traceability.md` | New **Build task** column on all 101 + 2 rows, from `docs/03-engineering/plan.md` section 2 (a story in two tasks lists both). **Status** column: all revision 3 rows set to `APPROVED` (rows with an open assumption read `APPROVED (ASSUMPTION: …)`). New rows FR-057 and NFR-016 (TC: "QA to add", status DRAFT). New D-075 and D-076 rows in section 5; section 6 now 52 stories. Test-case column untouched. |

## Decisions I made that you may want to change
1. The brief asked for "a line in the relevant NFR". Editing NFR-014 would change approved wording, so I added **NFR-016** instead. NFR-014 is only referenced.
2. Build task for rows without a story (NFR-011, NFR-012) and for the whole-product rows (NFR-002 to NFR-004) are my reading of the plan; check them. US-052 is mapped to TASK-010 as you instructed, with "tokens from TASK-006" noted.
3. Contrast numbers (4.5:1 / 3:1, WCAG AA) are the standard AA values from D-075 point 3, not new BO rules.

## Plan observation (not a BA change)
`plan.md` maps US-037 to US-040 and US-042 (geofence settings, geofence feedback, history recording) only to TASK-009 (API). No page task lists them (TASK-010 covers users admin, TASK-012 geofence feedback is mentioned in its content text but its story range omits US-037 to US-040). The traceability column follows the plan table literally. You may want to add them to TASK-010 or TASK-012.

## Open questions
- **Q-061** (BO): confirm the four Arabic theme labels; confirm the theme is device-only (not an account setting like the language).
- Still open from before and untouched: TB-005 finding (US-013 AC1/AC2 distances 9.858 / 9.969 / 10.080 m should read 9.861 / 9.972 / 10.082 m); not changed because TASK-016 forbids other edits. Raise it in the next revision.

## Assumptions
None new. Everything traces to D-075 or D-076. (D-076, primary action on the start side, is a design rule; I did not make a requirement from it.)

## Team board
Read and ACKed TB-015 and earlier entries to BA or All. Posted TB-016 (To: QA, write TCs for US-052) and TB-017 (To: Lead).

## Quality gate (user-stories-ac) for US-052
| Issue | Severity | Fix |
|---|---|---|
| AC14 says a theme URL returns 404; this is a testable form of "no endpoint" | Low | Drop if the Lead dislikes it |
| AC8 relies on a Phase 05 token-pair contrast check rather than every pixel | Low | Accepted; matches NFR-016 |
| Story is about one day of build if tokens exist from TASK-006 | Low | None |

Result: **Ready**.
