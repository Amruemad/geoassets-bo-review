# TASK-034-T8: Pages aligned to updated design (V2-T8)

| Field | Value |
|---|---|
| Phase | 04 (correction cycle) |
| Assignee | FDE (Antigravity) |
| Branch | `release/2.0.0` |
| Depends on | V2-T7 (done and committed — `9ed9539`) |
| Specification | `docs/03-engineering/v2/task-specifications-v2.md` section V2-T8; `docs/02-product-design/screens/`; Q-083 (multi-select status chips) |
| Status | AI REVIEWED – ACCEPTED 2026-12-21 (not an approval; human visual review PENDING) |

## Goal
Align pages with the v2.0.0 screen specifications, update the initial map view from Eastern Province to Kingdom-wide (`[45.0, 24.0]`, zoom 5), document Q-083 multi-select status chips on screen 03, clean leftover i18n keys (`action.download_template`), verify style/token/key-parity tests, and capture Playwright screenshots across Arabic 375 px / English 1366 px / light & dark for **human visual design review** (stays PENDING).

## Acceptance checklist
- [x] `03-asset-list.html` updated to document multi-select status chips (Q-083); list & map verified
- [x] Map opens Kingdom-wide (`[45.0, 24.0]`, zoom 5); picker fallback kept per D-079 city zoom
- [x] Leftover `action.download_template` removed from both `ar.json` and `en.json`
- [x] Lint, build, key parity, style, token, theme, and map tests pass
- [x] Playwright screenshots captured in `docs/02-product-design/screenshots-v2/` (human visual review stays **PENDING**)
- [x] Handoff `docs/handoffs/HO-033-developer-to-lead.md`, status SUBMITTED

## Review notes
Lead, 2026-12-21: **AI REVIEWED – ACCEPTED (not an approval).** Lint, build, and 146/146 web tests clean; 40 screenshots captured across AR 375 px / EN 1366 px / light & dark. Human visual design review stays **PENDING**. Rework: restored D-079 city-zoom picker fallback in `coords.ts`.
