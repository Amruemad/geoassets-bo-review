"""TASK-017: builds docs/05-testing/test-results.md from test-cases.md, tools/qa/tc_status_17.txt and the evidence JSON.

Each TC in test-cases.md must have one line in tc_status_17.txt (TC|STATUS|evidence or reason). Missing TCs are
reported as an error. Run from the repo root:  .venv/Scripts/python.exe tools/qa/build_test_results_17.py
"""
import json
import pathlib
import re
import sys
from collections import Counter, OrderedDict

ROOT = pathlib.Path(__file__).resolve().parents[2]
TC_FILE = ROOT / "docs/05-testing/test-cases.md"
STATUS_FILE = ROOT / "tools/qa/tc_status_17.txt"
EVID = ROOT / "docs/05-testing/evidence/p05"
OUT = ROOT / "docs/05-testing/test-results.md"
STATUSES = ["PASS", "PARTIAL", "FAIL", "BLOCKED", "NOT RUN"]


def parse_tcs():
    rows = []
    epic = "—"
    for line in TC_FILE.read_text(encoding="utf-8").splitlines():
        if line.startswith("## "):
            epic = line[3:].strip()
            continue
        m = re.match(r"^\| (TC-\d{3})\b", line)
        if not m:
            continue
        tc = m.group(1)
        cells = [c.strip() for c in line.strip().strip("|").split("|")]
        pri_cells = [c for c in cells if re.fullmatch(r"P[123]", c)]
        if pri_cells:
            pri = pri_cells[-1]
            idx = len(cells) - 1 - cells[::-1].index(pri)
            level = cells[idx - 1] if idx >= 1 else "—"
        else:
            pri, level = "P1", "API"  # permission matrix rows (TC-367…TC-402) are P1
        ac = cells[1] if len(cells) > 1 else "—"
        role = cells[2] if len(cells) >= 8 else "—"
        rows.append({"tc": tc, "ac": ac, "pri": pri, "level": level, "role": role, "epic": epic})
    return rows


def parse_status():
    out = {}
    for line in STATUS_FILE.read_text(encoding="utf-8").splitlines():
        if not line.strip() or line.startswith("#"):
            continue
        tc, status, evidence = line.split("|", 2)
        if tc in out:
            raise SystemExit(f"duplicate line for {tc}")
        if status not in STATUSES:
            raise SystemExit(f"bad status {status} for {tc}")
        out[tc] = (status, evidence.strip())
    return out


def md_escape(s):
    return s.replace("|", "\\|")


def main():
    tcs = parse_tcs()
    ids = [t["tc"] for t in tcs]
    status = parse_status()
    missing = [i for i in ids if i not in status]
    extra = [i for i in status if i not in ids]
    if missing or extra:
        print("missing:", missing, "extra:", extra)
        return 1
    # the evidence files for the header
    api = json.loads((EVID / "api-permission-matrix.json").read_text(encoding="utf-8"))
    routes = json.loads((EVID / "api-routes-17.json").read_text(encoding="utf-8"))
    nb = json.loads((EVID / "api-nearby.json").read_text(encoding="utf-8"))
    nbr = json.loads((EVID / "api-nearby-radius.json").read_text(encoding="utf-8"))
    flows = json.loads((EVID / "flows-17.json").read_text(encoding="utf-8"))
    net = json.loads((EVID / "network-probe.json").read_text(encoding="utf-8"))
    perf = json.loads((EVID / "perf-nfr006.json").read_text(encoding="utf-8"))

    by_pri = OrderedDict((p, Counter()) for p in ["P1", "P2", "P3"])
    by_epic = OrderedDict()
    for t in tcs:
        s = status[t["tc"]][0]
        by_pri[t["pri"]][s] += 1
        by_epic.setdefault(t["epic"], Counter())[s] += 1
    total = Counter(status[i][0] for i in ids)

    def row(name, c):
        n = sum(c.values())
        return f"| {name} | {n} | {c['PASS']} | {c['PARTIAL']} | {c['FAIL']} | {c['BLOCKED']} | {c['NOT RUN']} |"

    L = []
    L.append("# GeoAssets — Test results (Phase 05, TASK-017)\n")
    L.append("| Field | Value |\n|---|---|")
    L.append("| Phase | 05 Testing & QA |")
    L.append("| Author | QA Engineer (TASK-017) |")
    L.append("| Status | SUBMITTED for Lead review (HO-017) |")
    L.append("| Date | 2026-12-12 |")
    L.append("| Build under test | `app/` as committed on `main` (last commit before this run: `3f56422`); dev servers: API on port 3100 (`PORT=3100`, the port 3000 is held by another process), web on 5173 with `API_TARGET=http://127.0.0.1:3100`; PostgreSQL 16 + PostGIS 3.4 in Docker (dev database `geoassets`, test database `geoassets_test`) |")
    L.append("| Test plan | `docs/05-testing/test-plan.md`; cases `docs/05-testing/test-cases.md` (TC-001…TC-470) |")
    L.append("| Defects | `docs/05-testing/defect-log.md` (DEF-001 to DEF-003) and observations in §7 |")
    L.append("| Evidence | `docs/05-testing/evidence/p05/` (JSON, logs, screenshots); smoke screenshots of earlier tasks in `evidence/p04/` |")
    L.append("")
    L.append("## 1. Summary\n")
    L.append(f"All {len(ids)} test cases have a status. **PASS {total['PASS']} · PARTIAL {total['PARTIAL']} · FAIL {total['FAIL']} · BLOCKED {total['BLOCKED']} · NOT RUN {total['NOT RUN']}.**")
    L.append("PARTIAL means some of the expected result was checked and the rest is named in the evidence column. NOT RUN means no evidence in this pass, with the reason.\n")
    L.append("### 1.1 By priority\n")
    L.append("| Priority | TCs | PASS | PARTIAL | FAIL | BLOCKED | NOT RUN |\n|---|---:|---:|---:|---:|---:|---:|")
    for p, c in by_pri.items():
        L.append(row(p, c))
    L.append(row("**All**", total))
    L.append("")
    L.append("### 1.2 By epic (section headers of `test-cases.md`)\n")
    L.append("| Epic / section | TCs | PASS | PARTIAL | FAIL | BLOCKED | NOT RUN |\n|---|---:|---:|---:|---:|---:|---:|")
    for e, c in by_epic.items():
        L.append(row(md_escape(e), c))
    L.append("")
    p1 = [t for t in tcs if t["pri"] == "P1"]
    p1_ok = [t for t in p1 if status[t["tc"]][0] == "PASS"]
    p1_open = [t for t in p1 if status[t["tc"]][0] != "PASS"]
    L.append("### 1.3 P1 gate\n")
    n_nr = sum(1 for t in p1_open if status[t["tc"]][0] == "NOT RUN")
    L.append(f"P1 cases: {len(p1)} (the 36 permission-matrix rows TC-367 to TC-402 carry no priority column and are counted as P1). PASS: {len(p1_ok)}. Not PASS: {len(p1_open)}, of which NOT RUN: {n_nr}. The checklist item \"All P1 TCs executed or blocked with reason\" is NOT met: the {n_nr} P1 cases marked NOT RUN have no run in this pass and are listed below; the PARTIAL and BLOCKED ones have a stated reason. The Lead decides whether the NOT RUN cases are run before the BO acceptance (test-plan section 8).\n")
    L.append("| TC | AC | Status | Reason or evidence |\n|---|---|---|---|")
    for t in p1_open:
        L.append(f"| {t['tc']} | {md_escape(t['ac'])} | {status[t['tc']][0]} | {md_escape(status[t['tc']][1])} |")
    L.append("")

    L.append("## 2. What was run\n")
    L.append("| # | Run | Result | Evidence |\n|---|---|---|---|")
    L.append("| R1 | `npm test` (app, all workspaces) | 929 of 929 pass: shared 15, server 534 (31 files), web 380 (32 files); the first line of the log shows 15 in shared (3 files) | `logs/npm-test.log` |")
    L.append("| R2 | `db:reset:test` with NODE_ENV=test (CLI guard) | geoassets_test reset (CLI guard; output in the log) | `logs/db-reset-test.log` |")
    L.append("| R3 | `tools/qa/smoke_010.py` (users, categories, login, roles, theme, language; AR 375 and EN 1366, light and dark) | 135 pass, 1 fail: \"no console errors on any page\" (DEF-001) | `logs/smoke_010.log` |")
    L.append("| R4 | `tools/qa/smoke_011.py` (list, details, history, deleted, restore, roles) | 98 pass, 0 fail | `logs/smoke_011.log` |")
    L.append("| R5 | `tools/qa/smoke_012.py` (map, add and edit form, picker, nearby, province, conflict) | 141 pass, 0 fail; one console message from the Esri basemap (DEF-001) | `logs/smoke_012.log` |")
    L.append("| R6 | `tools/qa/smoke_014a.py` (dashboard, import, details map, geofence messages, cluster ring) | 105 pass, 0 fail, 0 console errors | `logs/smoke_014a.log` |")
    L.append(f"| R7 | `tools/qa/api_permissions.py` (every route of architecture §6, 4 identities, Origin check, logout) | {api['passed']} of {len(api['checks'])} checks pass. The one failure is the anonymous PATCH expectation (405, not 401): OBS-01 | `api-permission-matrix.json`, `logs/api_permissions.log` |")
    L.append(f"| R8 | `tools/qa/api_routes_17.py` (removed routes, history 405, theme routes, /auth/me fields) | {routes['passed']} of {routes['passed'] + routes['failed']} checks pass | `api-routes-17.json` |")
    L.append(f"| R9 | `tools/qa/api_nearby.py` (9.86, 9.97, 10.08 m, Tree at 0.89 m, confirm, edit self, radius 25 m, province) | {nb['passed']} of {nb['passed'] + nb['failed']} pass | `api-nearby.json` |")
    L.append(f"| R10 | `tools/qa/api_nearby_radius_17.py` (1 m and 100 m radius) | {nbr['passed']} of {nbr['passed'] + nbr['failed']} pass | `api-nearby-radius.json` |")
    L.append(f"| R11 | `tools/qa/flows_17.py` (literal text, nearby dialog, save failure, GPS accuracy, Riyadh GPS, 360 px phone, delete effect) | {flows['passed']} of {flows['passed'] + flows['failed']} pass | `flows-17.json`, `TC-*.png` |")
    L.append(f"| R12 | `tools/qa/probe_network_17.py` (hosts, Referer, URL content, console, map service blocked) | {sum(c['ok'] for c in net['checks'])} of {len(net['checks'])} pass | `network-probe.json` |")
    L.append("| R13 | `tools/qa/perf_nfr006.py` (NFR-006 on 10,087 assets) | list, search, map and dashboard all within target (§3) | `perf-nfr006.json` |")
    L.append("| R14 | `tools/qa/probe_console_17.py` (console errors on map and list, 3 repeats, AR 375 and EN 1366) | no console error except the expected 401 before login (DEF-001 not reproduced) | `console-probe.json` |")
    L.append("| R15 | `tools/qa/diag_*.py` (diagnostics for R11, R12 and the map layer switches) | diagnostic output only; no pass or fail counted | logs |")
    L.append("| R16 | Boundary status API (`GET /api/boundaries/status`, `/api/boundaries?layer=`) and the BO map service metadata | 12 provinces, 23 municipalities, 13 sub-municipalities, 433 districts; the service has 12 provinces and 439 districts | §6 (DEF-003, BND notes) |")
    L.append("")
    L.append("Seed data: `npm run seed:10k` added 10,000 `SEED10K-*` assets (log `evidence/p05/logs/seed-10k.log`: 10000 of 10000 inside the Eastern Province, 394 districts used). The list total at the time of the performance run was 10,087 (10,000 seeded plus 87 assets from earlier smoke runs). The seed is still in the dev database; `npm run seed:10k:remove` is run at the end of TASK-017 (see §5).\n")

    L.append("## 3. NFR-006 timings (10,087 assets, medians of 5 runs)\n")
    L.append("Machine: " + f"{perf['machine']['os']}, {perf['machine']['cpu_count']} logical CPUs, Chromium {perf['machine']['chromium']}, headless, 1366 × 768, English. This is the test machine (a developer PC); the reference office PC is still open (Q-058), so the timings are indicative. Each case had one warm-up run that is not counted.\n")
    L.append("| Case | Target | Median | Runs (s) | Result |\n|---|---:|---:|---|---|")
    labels = {"list": "Asset list, first row visible (`/assets`)", "search": "Search, matching row shown after typing", "map": "Map, canvas visible after `/api/assets/map` answered", "dashboard": "Dashboard, total shown"}
    for k in ["list", "search", "map", "dashboard"]:
        r = perf["results"][k]
        L.append(f"| {labels[k]} | ≤ {r['target_s']} s | {r['median_s']:.3f} s | {', '.join(str(x) for x in r['runs_s'])} | {'PASS' if r['pass'] else 'FAIL'} |")
    L.append("")
    L.append("The map timing includes the Esri base map and the 10,087 points (the cluster numbers add up to 10,087 in `TC-perf-map-10k-en-1366.png`). The search timing measures the typed text to the matching row. Phone timings (TC-414) are blocked (ENV-6).\n")

    L.append("## 4. Permission matrix (TC-367…TC-402)\n")
    L.append(f"Through the API for admin, Data Entry, Viewer and anonymous: {api['passed']} checks pass and 1 is OBS-01 (anonymous PATCH answers 405, not 401; TC-386 says to record it). Every write was sent with an empty or invalid body or with id 999999, and the admin-visible state (users, categories, deleted assets, list and map totals) was identical before and after each write. The Origin check (D-083) refused a foreign Origin for every role. The 36 routes of architecture §6 are covered; `POST /api/boundaries/refresh` was not called as admin because it rewrites the boundary table from the BO's map service (its refusal for other roles is checked).\n")

    L.append("## 5. Environment notes and cleanup\n")
    L.append("- Test accounts: `admin` is the SMOKE account in `app/.env` (never printed); `smoke_de` and `smoke_viewer` (Data Entry and Viewer, same password) were created by smoke_010.\n- Data created by QA in the dev database, all named `QA17…`, `SMK…`, `SEED10K-…` or `DIAG…`: soft-deleted again by the scripts where the script created them. Two QA categories (`QA17 Nearby …`, `QA17 r1/r100 …`) remain because a category with a soft-deleted asset cannot be deleted (AC3 of US-031). The SEED10K assets are removed at the end (see HO-017).\n- Live services used: the BO's map service (`geoservices1.syadtech.com`) and Esri basemaps over the internet, which were reachable from this machine.\n- Not available here: real phones (ENV-6), Excel 2016 (ENV-7), Chrome and Edge stable (ENV-5), the performance reference PC (ENV-8, Q-058), the backup host, HTTPS with Caddy.\n")

    L.append("## 6. Boundary data observations (BND)\n")
    L.append("- The BO service has 12 provinces (codes 101–111 and 113; code 112, Al-Baha, is absent). The app loads 12. D-063 asked for Al-Baha from Natural Earth, and D-087 deferred it to TASK-014 as a cut-line candidate. TC-200 is BLOCKED by that decision, not failed.")
    L.append("- The English name of the Eastern Province comes from the service's coded-value domain and reads **\"Eastren Province\"** (DEF-003). The app shows it in English screens and the API returns it as `name_en`.")
    L.append("- Districts: the service has 439 features; the app stores 433. The loader skips features it cannot use; the reason for the six skipped features (and four with no `DISTRICT_NAME`) was not traced in this pass, so TC-419 is PARTIAL.")
    L.append("")

    L.append("## 7. Observations for the Lead (not counted as defects)\n")
    L.append("| ID | Observation | Proposed handling |\n|---|---|---|")
    L.append("| OBS-01 | Anonymous `PATCH /api/assets/:id` answers 405 (`msg.method_not_allowed`), not 401. TC-386 expects 401 and says \"record if 405\". Logged-in roles get 405 as expected. | Lead to decide whether the method check should come after the session check. Recorded, not a defect. |\n"
              "| OBS-02 | In the first network-probe run (logged as DEF-002) the district switch stayed disabled (`boundariesOk` false) for the whole 30 s wait, after the map and the layers had loaded. Four later runs and the diagnostic runs showed it enabled. The failing run is in `logs/probe_network_17_run1.log` and `run2.log`. | Logged as DEF-002 (Minor, intermittent). Developer to check whether a failed boundary layer load leaves the switches disabled until a reload (no retry). |\n"
              "| OBS-03 | The map requests the four BO map-service layers when it opens, even with all switches off. TC-185 (boundary layers off) expects only Esri hosts. TC-198 and TC-406 allow the BO host. | Decision needed: see question Q-075 in `docs/questions/open-questions.md`. |\n"
              "| OBS-04 | Test data: the list total is 10,087 (not 10,000) because 87 assets from earlier smoke runs remain. | None; the performance figures include them. |\n")
    L.append("")
    L.append("## 8. Per-case status\n")
    L.append("| TC | AC | Pri | Role | Status | Evidence or reason |\n|---|---|---|---|---|---|")
    for t in tcs:
        s, ev = status[t["tc"]]
        L.append(f"| {t['tc']} | {md_escape(t['ac'])} | {t['pri']} | {md_escape(t['role'])} | {s} | {md_escape(ev)} |")
    L.append("")
    OUT.write_text("\n".join(L), encoding="utf-8")
    print("written", OUT, "TCs:", len(ids), dict(total))
    return 0


if __name__ == "__main__":
    sys.exit(main())
