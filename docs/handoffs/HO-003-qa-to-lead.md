# HO-003 · QA → Lead · Testability review of Phase 01

```
From: QA Engineer   To: Lead   Ref: TASK-003
Type: Handoff / Review request
Status: SUBMITTED
```

## What I produced

| File | Contents |
|---|---|
| `docs/05-testing/testability-review.md` | ACs and requirements that can't be tested as written (TR-01…TR-15), each with a suggested rewrite; coverage gaps against the 4 skills' test tables and the QA brief (CG-01…CG-26); NFR measurability (NM-01…NM-07); dependencies on Q-025…Q-044; verdict |
| `tools/qa/intl_date_check.py` | Headless Chromium check of the US-048 date strings and time zone behaviour |
| `docs/05-testing/evidence/TASK-003-intl-date-check.json` | Output of that check (Chromium 159) |

I didn't edit the BA's files, the decision log, the skills or the agent files.

## Scope

48 of 48 stories and all 282 ACs checked, plus 54 FR, 15 NFR and 25 BR. Where an AC depends on Q-024…Q-045, I reviewed it against the suggested default and listed the dependency (section 6 of the review). Those ACs are not flagged as untestable for that reason.

## Findings: 48 (High 5 · Med 22 · Low 21)

High (the fixes that make the set Ready):
1. **TR-01**: The nearby case "exactly 10.0 m" can't be reproduced. Coordinates stored at 6 decimals shift a point by up to about 0.075 m at P, and the distance method isn't defined. Fix: PostGIS geography distance on stored coordinates, plus a fixed table of test points.
2. **TR-02**: The KSA and district border cases have no coordinates, and there is no sample district file. "On the border" is only reliable at a vertex with ≤ 6 decimals. Fix: a boundary test-point table, filled when the sample data is loaded.
3. **CG-01**: No AC stops the client's "Save anyway" flag from bypassing the KSA or geofence check, and the order of the checks isn't defined.
4. **CG-09**: No output-encoding (XSS) or formula-injection requirement, although asset names appear in map popups, history and CSV reports.
5. **CG-17**: No AC for a non-UTF-8 CSV (Windows-1256 from Excel 2016 without updates). Arabic names could be imported garbled without any error.

## For the Lead

- **Verdict: Not ready, but close.** All fixes are additions, about half a day of BA work. The details are in section 8 of the review.
- **Items the Phase 03 plan could close instead of the BA:** TR-04 (API status codes), TR-05 (performance conditions: reference machine, timer start and stop, network; 3 × 10 MB in 10 s needs ≥ 25 Mbps upload from the phone), CG-13 (Natural Earth scale, because a coarse coastline may reject Jeddah, Al Khobar or Farasan points).
- **Environment needed for Phase 05:** access to the BO's Excel 2016 build (TR-08); one iPhone and one Android phone reaching the app over the Q-030 HTTPS set-up (TR-09).
- **Cross-document consistency:** the Designer's draft phone Flow 1 (full-screen map with a fixed centre pin, then a form: two steps) doesn't match US-010 AC1–AC2 (tap and drag a marker) or NFR-015 ("one screen"). See TR-10.
- **Skill note (TR-07):** `Intl` `en-US` gives `Rajab 1, 1448 AH` / `December 10, 2026`. The AC's English string `1 Rajab 1448 AH — 10 December 2026` needs `en-GB`. The Arabic strings in D-026 match Chromium exactly.
- **New question candidates** (I didn't add them to `open-questions.md`, so the Lead can decide which go to the BO): owner of import reports (CG-03), what an admin sees when opening a deleted asset's URL (CG-08), restore into a nearby situation (CG-16), concurrent edits (CG-26), number of concurrent users (NM-03).

Time spent: about 1.5 h (2026-12-10).
