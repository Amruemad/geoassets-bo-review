"""TASK-017 diagnostic: what the add form shows after a failed save and a second save (TC-135/137), and which
picker controls are visible on the 360 px phone (TC-132). Prints visible data-test names and messages."""
import pathlib
from playwright.sync_api import sync_playwright
import base64
ROOT = pathlib.Path(__file__).resolve().parents[2]
BASE = "http://localhost:5173"
PHOTO = base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==")
env = {l.partition("=")[0].strip(): l.partition("=")[2].strip() for l in (ROOT / "app/.env").read_text(encoding="utf-8").splitlines() if "=" in l and not l.startswith("#")}
def visible_hooks(page):
    return page.evaluate("""() => [...document.querySelectorAll('[data-test]')].filter(e => e.offsetParent !== null).map(e => e.getAttribute('data-test')).join(' ')""")
with sync_playwright() as p:
    b = p.chromium.launch(headless=True)
    ctx = b.new_context(viewport={"width": 1366, "height": 768}, locale="en-GB")
    page = ctx.new_page()
    page.on("response", lambda r: r.request.method == "POST" and "/api/assets" in r.url and print("POST", r.status, r.url))
    page.on("requestfailed", lambda r: print("REQFAILED", r.method, r.url, r.failure))
    page.goto(f"{BASE}/login")
    page.locator('[data-test="username"]').fill(env["SMOKE_USERNAME"]); page.locator('[data-test="password"]').fill(env["SMOKE_PASSWORD"])
    page.locator('[data-test="login-submit"]').click(); page.wait_for_url(lambda u: "/login" not in u)
    page.goto(f"{BASE}/assets/new", wait_until="networkidle")
    page.locator('select[data-test="category"]:visible').first.select_option("1")
    page.locator('[data-test="name"]:visible input, input[data-test="name"]:visible').first.fill("DIAG save fail")
    page.locator('[data-test="latitude"]:visible').first.fill("26.295500"); page.locator('[data-test="longitude"]:visible').first.fill("50.212500")
    page.locator('input[type="file"][data-test="photo-input"]').first.set_input_files({"name": "p.png", "mimeType": "image/png", "buffer": PHOTO})
    page.wait_for_timeout(500)
    page.locator('[data-test="status"] input[value="good"]').first.check(force=True)
    page.route("**/api/assets", lambda route: route.abort() if route.request.method == "POST" else route.continue_())
    page.locator('[data-test="save"]:visible').first.click(); page.wait_for_timeout(1500)
    print("after failed save, visible:", visible_hooks(page)[:400])
    page.unroute("**/api/assets")
    save = page.locator('[data-test="save"]:visible').first
    print("save disabled:", save.is_disabled())
    save.click(); page.wait_for_timeout(3000)
    print("url:", page.url)
    print("after second save, visible:", visible_hooks(page)[:400])
    page.screenshot(path=str(ROOT / "docs/05-testing/evidence/p05/diag-second-save.png"))
    print("alerts text:", page.locator('[role="alert"]:visible').all_inner_texts()[:3])
    ctx.close()
    ctx = b.new_context(viewport={"width": 360, "height": 640}, locale="ar-SA", is_mobile=True, has_touch=True)
    page = ctx.new_page()
    page.goto(f"{BASE}/login"); page.locator('[data-test="username"]').fill(env["SMOKE_USERNAME"]); page.locator('[data-test="password"]').fill(env["SMOKE_PASSWORD"])
    page.locator('[data-test="login-submit"]').click(); page.wait_for_url(lambda u: "/login" not in u)
    page.goto(f"{BASE}/assets/new", wait_until="networkidle")
    print("phone initial visible:", visible_hooks(page)[:400])
    page.locator('[data-test="set-on-map"]:visible').first.click(); page.wait_for_timeout(1000)
    print("phone after set-on-map visible:", visible_hooks(page)[:500])
    page.screenshot(path=str(ROOT / "docs/05-testing/evidence/p05/diag-phone-picker.png"))
    b.close()
