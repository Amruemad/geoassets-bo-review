"""Diagnostic (TASK-017): why the boundary switches are disabled on the map. Prints console errors, failed
requests and every response from the BO map service seen by the browser. Run like the other QA scripts."""
import pathlib, sys
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]
BASE = "http://localhost:5173"
env = {l.partition("=")[0].strip(): l.partition("=")[2].strip() for l in (ROOT / "app/.env").read_text(encoding="utf-8").splitlines() if "=" in l and not l.startswith("#")}
with sync_playwright() as p:
    b = p.chromium.launch(headless=True)
    ctx = b.new_context(viewport={"width": 1366, "height": 768}, locale="en-GB")
    page = ctx.new_page()
    page.on("console", lambda m: print("CONSOLE", m.type, m.text[:260]))
    page.on("requestfailed", lambda r: print("FAILED", r.url[:140], r.failure))
    page.on("response", lambda r: "syadtech" in r.url and print("RESP", r.status, r.url[:150]))
    page.goto(f"{BASE}/login")
    page.locator('[data-test="username"]').fill(env["SMOKE_USERNAME"])
    page.locator('[data-test="password"]').fill(env["SMOKE_PASSWORD"])
    page.locator('[data-test="login-submit"]').click()
    page.wait_for_url(lambda u: "/login" not in u, timeout=20000)
    for i in range(3):
        page.goto(f"{BASE}/assets", wait_until="networkidle")
        page.goto(f"{BASE}/map", wait_until="networkidle")
        page.wait_for_timeout(3000)
        page.locator('[data-test="layers-button"]:visible').first.click()
        page.wait_for_timeout(500)
        sw = page.locator('[data-test="layer-district"]:visible').first
        print("RUN", i, "district switch disabled:", sw.is_disabled(), "warning:", page.get_by_text("District and municipality boundaries are not available.").count())
        page.keyboard.press("Escape")
    b.close()
