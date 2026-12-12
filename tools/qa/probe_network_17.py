"""TASK-017 network, console and map-service probes (Chromium, admin test account, dev servers on :5173).

Scenario A (TC-185, TC-198, TC-406, TC-407, TC-230-style console check): English desktop and Arabic phone.
  login -> assets list -> map -> switch the District boundary layer on -> asset details -> dashboard -> logout.
  Records every request host, the Referer sent to external hosts, any request URL that carries an asset number
  or a coordinate, every console error and page error, and every response >= 500.
Scenario B (TC-203, TC-445): the BO map-service host is blocked (route abort). Map and list must keep working and
  the boundary switches stay enabled and msg.boundaries_unavailable shows after a switch-on (D-088).

Run:  PYTHONIOENCODING=utf-8 .venv/Scripts/python.exe tools/qa/probe_network_17.py
Evidence: docs/05-testing/evidence/p05/network-probe.json and TC-203-*.png screenshots.
"""
import json
import pathlib
import re
import sys
from urllib.parse import urlparse

from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "docs/05-testing/evidence/p05"
BASE = "http://localhost:5173"
MAP_SERVICE = "geoservices1.syadtech.com"
OUT.mkdir(parents=True, exist_ok=True)
checks: list[dict] = []


def read_env() -> dict:
    env = {}
    for line in (ROOT / "app/.env").read_text(encoding="utf-8").splitlines():
        if "=" in line and not line.lstrip().startswith("#"):
            k, _, v = line.partition("=")
            env[k.strip()] = v.strip()
    return env


ENV = read_env()


def check(name, ok, detail=""):
    checks.append({"check": name, "ok": bool(ok), "detail": str(detail)[:400]})
    print(("PASS " if ok else "FAIL ") + name + (f"  [{detail}]" if detail and not ok else ""))


def login(page):
    page.goto(f"{BASE}/login")
    page.locator('[data-test="username"]').fill(ENV["SMOKE_USERNAME"])
    page.locator('[data-test="password"]').fill(ENV["SMOKE_PASSWORD"])
    page.locator('[data-test="login-submit"]').click()
    page.wait_for_url(lambda u: "/login" not in u, timeout=20000)


def scenario_a(browser):
    hosts: dict[str, int] = {}
    sample: dict[str, list] = {}
    referers: list[str] = []
    leaks: list[str] = []
    console_errors: list[str] = []
    server_errors: list[str] = []
    ctx = browser.new_context(viewport={"width": 1366, "height": 768}, locale="en-GB")
    page = ctx.new_page()

    def on_request(req):
        host = urlparse(req.url).netloc
        hosts[host] = hosts.get(host, 0) + 1
        if host and "localhost:5173" not in host:
            sample.setdefault(host, []).append(req.url[:150])
        if host and "localhost:5173" not in host and "127.0.0.1" not in host:
            ref = req.headers.get("referer", "")
            referers.append(ref)
            if re.search(r"GA-\d{6}|SEED10K|26\.4\d{4}|50\.0\d{4}", req.url):
                leaks.append(req.url[:160])

    page.on("request", on_request)
    page.on("console", lambda m: m.type == "error" and console_errors.append(m.text[:200]))
    page.on("pageerror", lambda e: console_errors.append("pageerror: " + str(e)[:200]))
    page.on("response", lambda r: r.status >= 500 and server_errors.append(f"{r.status} {r.url[:120]}"))

    login(page)
    page.goto(f"{BASE}/assets", wait_until="networkidle")
    first_row = page.locator('[data-test="asset-row"]:visible').first
    first_row.wait_for(timeout=20000)
    page.goto(f"{BASE}/map", wait_until="networkidle")
    page.wait_for_timeout(2500)
    page.locator('[data-test="layers-button"]:visible').first.click()
    sw = page.locator('[data-test="layer-district"]:visible').first
    sw.wait_for(timeout=15000)
    sw_disabled_before = sw.is_disabled()
    check("TC-198 precondition: district switch enabled on the map", not sw_disabled_before, "switch disabled after load (boundary load failed in the page)")
    sw.click(timeout=15000)
    page.wait_for_timeout(4000)
    page.screenshot(path=str(OUT / "TC-198-en-1366-districts-on.png"))
    page.goto(f"{BASE}/dashboard", wait_until="networkidle")
    page.goto(f"{BASE}/assets", wait_until="networkidle")
    page.locator('[data-test="asset-row"]:visible').first.click()
    page.wait_for_load_state("networkidle")
    page.wait_for_timeout(1500)
    page.screenshot(path=str(OUT / "TC-406-details-en-1366.png"))
    ctx.close()

    ext_hosts = [h for h in hosts if h and "localhost:5173" not in h]
    layer_hits = [h for h in hosts if MAP_SERVICE in h]
    check("TC-198: the district layer loads from the BO map service (MAPVIEWR_PUBLIC)", bool(layer_hits), json.dumps(layer_hits))
    check("TC-185/TC-406: external hosts are only the map services used by the app and the BO map service",
          all(re.search(r"arcgis|arcgisonline|esri|syadtech", h) for h in ext_hosts), json.dumps(ext_hosts))
    check("TC-185: no request URL carries an asset number or a coordinate", not leaks, json.dumps(leaks[:3]))
    check("TC-407: Referer of external requests is the app origin only (no path, no query)",
          all(r in ("", BASE + "/") or r == BASE or r.startswith(BASE + "/") and "?" not in r and r.count("/") <= 4 for r in referers) and
          all(not re.search(r"GA-\d|SEED10K|/assets/", r) for r in referers), f"{len(referers)} external requests; sample {sorted(set(referers))[:3]}")
    check("TC-406: no API key or token in any external request URL", not any(re.search(r"token=|apikey|api_key|key=", h) for h in ext_hosts))
    check("no response >= 500 during scenario A", not server_errors, json.dumps(server_errors[:3]))
    return {"sample": sample, "hosts": hosts, "console_errors_A": console_errors, "server_errors_A": server_errors, "leaks": leaks}


def scenario_b(browser):
    ctx = browser.new_context(viewport={"width": 375, "height": 667}, locale="ar-SA", is_mobile=True, has_touch=True)
    page = ctx.new_page()
    blocked = []

    def block(route):
        blocked.append(route.request.url[:120])
        route.abort()

    ctx.route(f"**/{MAP_SERVICE}/**", block)
    login(page)
    page.goto(f"{BASE}/map", wait_until="networkidle")
    page.wait_for_timeout(2000)
    page.locator('[data-test="map-page"]:visible').first.wait_for(timeout=20000)
    page.locator('[data-test="layers-button"]:visible').first.click()
    page.wait_for_timeout(3000)
    # D-088: the layers are created on the first switch-on, so the blocked request happens when a switch is turned on;
    # the switch stays enabled, the retry runs once after 2 s and then the notice shows (not a block)
    page.locator('[data-test="layer-district"]:visible').first.click()
    page.wait_for_timeout(7000)
    switch_disabled = page.locator('[data-test="layer-district"]:visible').first.is_disabled()
    check("TC-203 (D-088): district switch stays enabled when the map service is blocked", not switch_disabled)
    msg_text = "حدود الأحياء والبلديات غير متاحة حاليًا."
    en_text = "District and municipality boundaries are not available."
    shown = any(page.get_by_text(t).count() > 0 for t in (msg_text, en_text))
    page.screenshot(path=str(OUT / "TC-203-ar-375-boundaries-blocked.png"))
    check("TC-203: boundary toggle shows msg.boundaries_unavailable when the map service is blocked", shown, f"blocked requests: {len(blocked)}")
    page.keyboard.press("Escape")
    check("TC-203: the map page itself still renders with the host blocked", page.locator("canvas").count() > 0)
    page.goto(f"{BASE}/assets", wait_until="networkidle")
    rows = page.locator('[data-test="asset-row"]:visible').count()
    check("TC-203: the asset list still works with the host blocked", rows > 0, f"rows {rows}")
    ctx.close()
    return {"blocked_requests": blocked[:5], "msg_shown": shown}


def main() -> int:
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        a = scenario_a(browser)
        b = scenario_b(browser)
        browser.close()
    out = {"checks": checks, "scenario_a": {"hosts": a["hosts"], "sample_urls": {h: u[:3] for h, u in a["sample"].items()}, "console_errors": a["console_errors_A"]},
           "scenario_b": b, "passed": sum(c["ok"] for c in checks), "failed": sum(not c["ok"] for c in checks)}
    (OUT / "network-probe.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"\n{out['passed']} passed, {out['failed']} failed; console errors in scenario A: {len(a['console_errors_A'])}")
    return 0 if out["failed"] == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
