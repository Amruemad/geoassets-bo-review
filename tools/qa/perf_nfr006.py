"""TASK-017 NFR-006 timings on the seeded 10,000-asset database (run `npm run seed:10k` first).

Measures, in English on a 1366 x 768 desktop viewport, with the admin test account (logged in once through
the login page; each run starts a new browser context with that session):
  - list:      /assets opened, time until the first visible asset row (target 2 s)
  - search:    typing a number into the list search, time until the one matching row is shown (target 2 s)
  - map:       /map opened, time until the map canvas is visible AND /api/assets/map has answered (target 3 s)
  - dashboard: /dashboard opened, time until the total KPI is shown (target 2 s)
Each case runs 5 times; the median is compared with the target (test-plan section 8, point 5: median of 5,
each run <= target + 20 %). Results: docs/05-testing/evidence/p05/perf-nfr006.json. Machine and browser are
recorded in the same file.

Run:  PYTHONIOENCODING=utf-8 .venv/Scripts/python.exe tools/qa/perf_nfr006.py
"""
import json
import os
import pathlib
import platform
import statistics
import sys
import time

from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "docs/05-testing/evidence/p05"
BASE = "http://localhost:5173"
RUNS = 5
SHOT_TAKEN: list = []
TOTAL: list = [None]
OUT.mkdir(parents=True, exist_ok=True)


def read_env() -> dict:
    env = {}
    for line in (ROOT / "app/.env").read_text(encoding="utf-8").splitlines():
        if "=" in line and not line.lstrip().startswith("#"):
            k, _, v = line.partition("=")
            env[k.strip()] = v.strip()
    return env


ENV = read_env()
results: dict[str, list[float]] = {}
notes: dict[str, str] = {}


def login(browser):
    ctx = browser.new_context(viewport={"width": 1366, "height": 768}, locale="en-GB")
    page = ctx.new_page()
    page.goto(f"{BASE}/login")
    page.locator('[data-test="username"]').fill(ENV["SMOKE_USERNAME"])
    page.locator('[data-test="password"]').fill(ENV["SMOKE_PASSWORD"])
    page.locator('[data-test="login-submit"]').click()
    page.wait_for_url(lambda u: "/login" not in u, timeout=20000)
    state = ctx.storage_state()
    ctx.close()
    return state


def fresh(browser, state):
    ctx = browser.new_context(viewport={"width": 1366, "height": 768}, locale="en-GB", storage_state=state)
    return ctx, ctx.new_page()


def visible(page, selector):
    return page.locator(f"{selector}:visible").first


def time_list(browser, state):
    ctx, page = fresh(browser, state)
    t0 = time.perf_counter()
    page.goto(f"{BASE}/assets", wait_until="commit")
    visible(page, '[data-test="asset-row"]').wait_for(timeout=30000)
    dt = time.perf_counter() - t0
    ctx.close()
    return dt


def time_search(browser, state):
    ctx, page = fresh(browser, state)
    page.goto(f"{BASE}/assets", wait_until="networkidle")
    box = visible(page, '[data-test="search"] input, input[type="search"], [data-test="search"]')
    box.wait_for(timeout=30000)
    t0 = time.perf_counter()
    box.fill("SEED10K-04242")
    page.locator('[data-test="asset-row"]:visible', has_text="SEED10K-04242").first.wait_for(timeout=30000)
    dt = time.perf_counter() - t0
    ctx.close()
    return dt


def time_map(browser, state):
    ctx, page = fresh(browser, state)
    t0 = time.perf_counter()
    with page.expect_response(lambda r: "/api/assets/map" in r.url, timeout=30000) as info:
        page.goto(f"{BASE}/map", wait_until="commit")
    info.value.finished()
    page.locator("canvas").first.wait_for(state="visible", timeout=30000)
    dt = time.perf_counter() - t0
    if not SHOT_TAKEN:
        page.wait_for_timeout(1500)
        page.screenshot(path=str(OUT / "TC-perf-map-10k-en-1366.png"))
        SHOT_TAKEN.append(True)
    ctx.close()
    return dt


def time_dashboard(browser, state):
    ctx, page = fresh(browser, state)
    t0 = time.perf_counter()
    page.goto(f"{BASE}/dashboard", wait_until="commit")
    visible(page, '[data-test="kpi-total"]').wait_for(timeout=30000)
    dt = time.perf_counter() - t0
    ctx.close()
    return dt


def main() -> int:
    cases = [("list", 2.0, time_list), ("search", 2.0, time_search), ("map", 3.0, time_map), ("dashboard", 2.0, time_dashboard)]
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        state = login(browser)
        ctx0 = browser.new_context(storage_state=state)
        total = ctx0.request.get(f"{BASE}/api/assets?page=1").json().get("total")
        ctx0.close()
        print("assets in the list (total):", total)
        TOTAL[0] = total
        # one warm-up run per case (not counted): compiles the bundles and warms the database cache
        for name, _, fn in cases:
            fn(browser, state)
        for name, _, fn in cases:
            results[name] = [round(fn(browser, state), 3) for _ in range(RUNS)]
            print(name, results[name])
        version = browser.version
        browser.close()
    summary = {}
    ok_all = True
    for name, target, _ in cases:
        med = statistics.median(results[name])
        ok = med <= target and all(x <= target * 1.2 for x in results[name])
        ok_all = ok_all and ok
        summary[name] = {"target_s": target, "median_s": round(med, 3), "runs_s": results[name], "pass": ok}
        print(f"{name}: median {med:.3f} s (target {target} s) -> {'PASS' if ok else 'FAIL'}")
    out = {
        "machine": {"os": platform.platform(), "processor": platform.processor(), "python": platform.python_version(),
                    "chromium": version, "cpu_count": os.cpu_count()},
        "dataset": "assets in the database (total from GET /api/assets): %s; 10,000 of them SEED10K-*" % TOTAL[0],
        "viewport": "1366x768 desktop, English",
        "rule": "median of 5 runs <= target; every run <= target + 20 %",
        "results": summary,
        "all_pass": ok_all,
        "measured_at": time.strftime("%Y-%m-%d %H:%M"),
    }
    (OUT / "perf-nfr006.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    return 0 if ok_all else 1


if __name__ == "__main__":
    sys.exit(main())
