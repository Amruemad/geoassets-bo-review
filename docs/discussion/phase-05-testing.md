# Phase 05 — Testing & QA: discussion pack

> For the BO review session. **Status:** accepted by the BO (D-090). Re-run for every release since.
> Sources: `docs/05-testing/test-plan.md`, `test-cases.md`, `test-results.md` (§11 is the latest), `defect-log.md`.

## 1. Where testing stands

- **518 test cases** in all. Latest totals (test-results §11.2): **PASS 319 · PARTIAL 112 · FAIL 0 · BLOCKED 2 · NOT RUN 85**.
- Automated tests on every change: web 448, server 548. Release 1.2.1 adds browser checks on the Docker stack, run in Arabic and English, on desktop and phone.
- **Defects:** DEF-001, 002 and 004 are closed or verified. DEF-005, 006, 007 and 008 are fixed and verified by the Lead. **DEF-003 stays open**: it is a spelling problem in your map service.

## 2. What we understood from the BO

- Tests cover every acceptance criterion, plus permissions, Arabic and English with RTL, and phone layouts (CLAUDE.md, test plan).
- **Speed targets:** list, search and dashboard ≤ 2 s; map ≤ 3 s with 10,000 assets (D-051). Measured so far on the developer PC only.
- **Browsers:** the last 2 versions of Chrome and Edge, Safari on iOS and Chrome on Android (D-051).
- Excel 2016 must open the template and the import report correctly (D-018). **Passed** on Excel 2016 (TC-239, TC-283).

## 3. What is still not tested, and why

| Gap | Cases | What we need from you |
|---|---|---|
| **iPhone Safari** | TC-409 (blocked) | An iPhone for 30 minutes, or your approval to download WebKit for testing |
| **Al-Baha boundary** | TC-200 (blocked) | Only matters if the scope goes beyond the Eastern Province |
| **Real Android phone**, camera, GPS prompt | TC-089, TC-133, TC-136, TC-410, TC-414 (partial: emulated only) | One Android phone on the office network for 1 hour |
| **Google Chrome** | TC-408 (half done: Edge passed) | Chrome installed on the test machine |
| **Reference office PC** for the speed targets | Q-058 (open) | Name the machine (your install machine is best) |
| 85 cases not run | Mostly Should/Could detail and cases that need the devices above | Your call on which matter for sign-off |

## 4. Decisions the Lead made for you: please confirm or change

| Decision | What the Lead chose |
|---|---|
| D-032 | The order of checks on save: fields → Eastern Province → geofence → photos → nearby warning. Distances are measured on the stored coordinates (6 decimals). |
| D-057 (Q-057) | Time limits (lockout, session) are server settings, shortened only in the test setup. |
| D-089 | Glossary revision 5 = the texts the app shows today (you delegated this). |
| PARTIAL results | Cases run with an emulated phone count as PARTIAL, not PASS, until a real device is used. |

## 5. Points to discuss tonight

1. **Q-058:** which machine is the reference office PC, and when can we measure on it?
2. Can you lend an **iPhone and an Android phone** for an hour (TC-409, TC-133, TC-136)?
3. Which of the 85 **not-run** cases must pass before you sign off 1.2.x?
4. Should the retest of 1.2.0 + 1.2.1 be done by you in the app, or by QA with you watching?
