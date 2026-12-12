"""TASK-017 console probe for defect DEF-001 (Esri basemap error seen in smoke_010 and smoke_012 runs).
Opens the map and the list in Arabic 375 px (mobile emulation) and English 1366 px, three times each, and records
every console error and page error (401 from the logged-out session check is expected and is listed apart)."""
import json, pathlib
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "docs/05-testing/evidence/p05"
BASE = "http://localhost:5173"
env = {l.partition("=")[0].strip(): l.partition("=")[2].strip() for l in (ROOT / "app/.env").read_text(encoding="utf-8").splitlines() if "=" in l and not l.startswith("#")}
results = []
with sync_playwright() as p:
    b = p.chromium.launch(headless=True)
    for rep in range(3):
        for name, kw in [("ar-375", dict(viewport={"width": 375, "height": 667}, locale="ar-SA", is_mobile=True, has_touch=True)),
                         ("en-1366", dict(viewport={"width": 1366, "height": 768}, locale="en-GB"))]:
            ctx = b.new_context(**kw)
            page = ctx.new_page()
            errs = []
            page.on("console", lambda m, errs=errs: m.type == "error" and errs.append(m.text[:220]))
            page.on("pageerror", lambda e, errs=errs: errs.append("pageerror " + str(e)[:220]))
            page.goto(f"{BASE}/login"); page.locator('[data-test="username"]').fill(env["SMOKE_USERNAME"])
            page.locator('[data-test="password"]').fill(env["SMOKE_PASSWORD"]); page.locator('[data-test="login-submit"]').click()
            page.wait_for_url(lambda u: "/login" not in u, timeout=20000)
            for path in ["/assets", "/map"]:
                page.goto(f"{BASE}{path}", wait_until="networkidle"); page.wait_for_timeout(3000)
            results.append({"rep": rep, "view": name, "errors": errs})
            print(rep, name, len(errs), [e[:90] for e in errs if "401" not in e][:3])
            ctx.close()
    b.close()
(OUT / "console-probe.json").write_text(json.dumps(results, ensure_ascii=False, indent=1), encoding="utf-8")
