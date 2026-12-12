# HO-019b — Developer to Lead: Phase 05 defect fixes

From: Developer   To: Lead   Ref: TASK-017 (TB-042)
Type: Handoff   Status: SUBMITTED

## What changed

| Item | Result |
|---|---|
| DEF-002 boundary switches stay disabled | FIXED. One automatic retry after 2 s with a fresh layer; after a second failure `msg.boundaries_unavailable` shows, the switches stay enabled, and switching one on tries again. The notice shows only while a layer is unavailable. |
| DEF-001 Esri basemap console error | FIXED. The hybrid base map is loaded by the map with a catch and one retry after 2 s. If it still fails, the map works without a base map and shows the existing toast with the new text `msg.basemap_unavailable` (AR and EN). Esri's own log line "Failed to load basemap" is not repeated (an `esriConfig.log.interceptors` entry that matches only that message). |
| OBS-03 / Q-075 | DONE (option b). The four service layers are created and loaded on the first switch-on only. Nothing goes to the BO service while all switches are off. |
| Glossary | DONE. «ميغابايت» became «ميجابايت» in `app/web/src/i18n/ar.json` and `app/server/src/core/messages/ar.json` (no «ميغابايت» is left in `app/`). |
| DEF-003 | Not touched. |

Root cause for DEF-002 (confirmed from the code): one rejected `load()` set `boundariesOk = false`, the switches were disabled on that flag, and nothing retried. For DEF-001: the base map load rejection was not caught anywhere.

## Files

- New: `app/web/src/map/resilience.ts` (`loadWithRetry`, `createBoundaryLoader`, `isBasemapLoadLog`; no SDK, so it is unit-tested).
- Edited: `app/web/src/map/AssetMap.tsx`, `app/web/src/map/sdk.ts` (loads `Basemap`, installs the log interceptor), `app/web/src/pages/map/MapPage.tsx` (switches no longer `disabled`; basemap toast), `app/web/src/i18n/en.json`, `app/web/src/i18n/ar.json`, `app/server/src/core/messages/ar.json`.
- Tests: new `app/web/test/map-resilience.test.ts` (11 tests); `app/web/test/map-page.test.tsx` (the old "disables the switches" test now expects enabled switches; new "base map failure" test).
- Docs: `docs/05-testing/defect-log.md` (DEF-001, DEF-002 set to FIXED, awaiting QA retest), team board TB-043.

TDD: the new tests were written first. `map-resilience.test.ts` failed because the module did not exist; the map-page test failed on the `disabled` switch; then the code was written.

## How to run

`npm test`, `npm run lint`, `npm run build` in `app/`. For the smoke scripts, API on `PORT=3100` and Vite with `API_TARGET=http://127.0.0.1:3100` (TASK-014a notes); my processes were stopped by PID afterwards.

## Test results

- `npm test`: shared 15, server 534, web 392 tests; all passed (3 + 31 + 33 files).
- `npm run lint`: clean. `npm run build`: passes (chunk-size warning only, as before).
- `tools/qa/smoke_012.py`: 142 passed, 0 failed, 0 console errors.
- `tools/qa/smoke_014a.py`: 105 passed, 0 failed, 0 console errors.
- Browser check (own script, Chromium 1366 EN; not added to the repo): with all switches off, 0 requests to the BO host in 6 s; with the BO host blocked and the District switch turned on, the notice shows after 2.7 s (two tries), the switch stays enabled; after the host is unblocked, switching off then on loads the layer and the notice is gone.

## Known limitations

- The base map failure itself cannot be forced in a unit test inside jsdom (the SDK is not drawn there). It is covered by the `loadWithRetry` tests, the log-match test and the page notice test, not by a live Esri outage.
- When the BO service is really down, Esri still logs its own console error for the failed layer load (and the browser logs the failed request). That is the service being down, not an uncaught error; the app shows the notice and retries.
- The smoke scripts rewrote their evidence screenshots in `docs/05-testing/evidence/p04/`; I restored them with `git checkout`, so they are unchanged.
- Q-075 in `open-questions.md` is still OPEN in the file (not my file). The code follows option (b); the Lead should record the decision.
- Nothing is committed.
