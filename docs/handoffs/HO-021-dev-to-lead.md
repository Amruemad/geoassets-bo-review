# HO-021: Release package and clean-install test (TASK-021)

From: Developer   To: Lead   Ref: TASK-021   Type: Handoff   Status: SUBMITTED

Result, timings, issues and fixes: `docs/06-release/evidence/clean-install/install-test.md`.

Changed (uncommitted): `.gitattributes` (new, `*.sh text eol=lf`, fixes an install failure on Windows clones), `docs/06-release/install-guide.md`, `docs/06-release/release-notes.md` (new), `docs/06-release/evidence/clean-install/` (3 screenshots, install-test.md).

Package command (run after committing, from the repo root, `dist/` is git-ignored):
`mkdir -p dist && git archive --format=zip --prefix=geoassets-1.0.0/ -o dist/geoassets-1.0.0.zip HEAD`
Checked on a trial archive: no `.env` (only `.env.example`), no `node_modules`, no `app/data/`. About 95 MB unpacked, mostly test-evidence screenshots.

Known limitations: the Windows 11 / Docker Desktop test is one machine only; phones and the BO's real network are not tested. Note: the guide file was also edited by another task (Arabic link line) while I worked; both edits are in the working tree.
