"""TASK-017 end-to-end flows not covered by smoke_011/012/014a (admin test account, dev servers on :5173).

  F1 TC-063, TC-252 (list part): an asset named <img src=x onerror=alert(1)> shows as literal text; no img element
     with that source; no dialog opens.
  F2 TC-092, TC-098, TC-099: a Guide signs asset at P; a new asset 9.86 m away gives the nearby dialog, Cancel keeps
     every typed value and saves nothing, Save anyway saves it.
  F3 TC-135, TC-137: a save that fails (POST aborted) shows msg.save_failed and keeps the entries; the second save
     creates exactly one asset.
  F4 TC-127, TC-448: "Use my location" with an 8 m fix fills 26.420700 / 50.088800 and shows Accuracy 8 m; then a
     120 m fix updates the accuracy to 120 m.
  F5 TC-130: "Use my location" at Riyadh: Save shows msg.outside_province and nothing is saved.
  F6 TC-132 (ENV-1, 360 px, Arabic phone): picker by set-on-map, use my location, save; no horizontal scroll at each
     step; the asset is saved once.
  F7 TC-122 (API part): after the base asset is deleted it is absent from the list, search and map totals.

Creates test assets with the prefix QA17 and removes every one of them at the end (soft delete).
Run:  PYTHONIOENCODING=utf-8 .venv/Scripts/python.exe tools/qa/flows_17.py
Evidence: docs/05-testing/evidence/p05/TC-*.png and flows-17.json
"""
import base64
import json
import pathlib
import sys

from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "docs/05-testing/evidence/p05"
BASE = "http://localhost:5173"
OUT.mkdir(parents=True, exist_ok=True)
PHOTO = base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==")
P = (26.420700, 50.088800)
KHOBAR = (26.295500, 50.212500)
DHAHRAN = (26.288636, 50.114000)  # D-04 in test-plan 5.2, about 4 m from Dhahran; no Guide signs nearby
RIYADH = (24.713600, 46.675300)
checks: list[dict] = []
created: list[int] = []


def read_env() -> dict:
    env = {}
    for line in (ROOT / "app/.env").read_text(encoding="utf-8").splitlines():
        if "=" in line and not line.lstrip().startswith("#"):
            k, _, v = line.partition("=")
            env[k.strip()] = v.strip()
    return env


ENV = read_env()


def check(name, ok, detail=""):
    checks.append({"check": name, "ok": bool(ok), "detail": str(detail)[:300]})
    print(("PASS " if ok else "FAIL ") + name + (f"  [{detail}]" if detail and not ok else ""))


def vis(page, sel):
    return page.locator(f"{sel}:visible").first


def login(page):
    page.goto(f"{BASE}/login")
    page.locator('[data-test="username"]').fill(ENV["SMOKE_USERNAME"])
    page.locator('[data-test="password"]').fill(ENV["SMOKE_PASSWORD"])
    page.locator('[data-test="login-submit"]').click()
    page.wait_for_url(lambda u: "/login" not in u, timeout=20000)


def api_post_asset(api, name, cat, lat, lng):
    r = api.post(f"{BASE}/api/assets", multipart={"name": name, "category_id": str(cat), "status": "good",
                 "latitude": f"{lat:.6f}", "longitude": f"{lng:.6f}",
                 "photos": {"name": "photo.png", "mimeType": "image/png", "buffer": PHOTO}},
                 headers={"Origin": BASE}, fail_on_status_code=False)
    if r.status == 201:
        aid = r.json()["asset"]["id"]
        created.append(aid)
        return aid
    raise RuntimeError(f"API create {name}: {r.status} {r.text()[:200]}")


def api_list_count(api, q):
    return api.get(f"{BASE}/api/assets?q={q}&page=1").json().get("total")


def fill_form(page, name, cat_id, status, lat=None, lng=None):
    vis(page, '[data-test="name"] input, input[data-test="name"]').fill(name)
    vis(page, 'select[data-test="category"]').select_option(str(cat_id))
    page.locator(f'[data-test="status"] input[value="{status}"]').first.check(force=True)
    if lat is not None:
        vis(page, '[data-test="latitude"]').fill(f"{lat:.6f}")
        vis(page, '[data-test="longitude"]').fill(f"{lng:.6f}")
    page.locator('input[type="file"][data-test="photo-input"]').first.set_input_files({"name": "photo.png", "mimeType": "image/png", "buffer": PHOTO})
    page.wait_for_timeout(600)
    # a new asset needs one photo (1 to 3, D-070 / US-012)
    page.locator('input[type="file"][data-test="photo-input"]').first.set_input_files({"name": "photo.png", "mimeType": "image/png", "buffer": PHOTO})
    page.wait_for_timeout(600)


def run(p):
    browser = p.chromium.launch(headless=True)
    admin_ctx = admin_api(p)
    cats = admin_ctx.get(f"{BASE}/api/categories").json()["categories"]
    guide = next(c["id"] for c in cats if c["name_en"] == "Guide signs")
    trees = next(c["id"] for c in cats if c["name_en"] == "Trees")
    base_id = api_post_asset(admin_ctx, "QA17 base", guide, *P)
    html_id = api_post_asset(admin_ctx, "QA17 <img src=x onerror=alert(1)>", guide, *KHOBAR)

    # F1 literal text, no dialog
    ctx = browser.new_context(viewport={"width": 1366, "height": 768}, locale="en-GB")
    page = ctx.new_page()
    dialogs = []
    page.on("dialog", lambda d: (dialogs.append(d.message), d.dismiss()))
    login(page)
    page.goto(f"{BASE}/assets?q=QA17", wait_until="networkidle")
    row = page.locator('[data-test="asset-row"]:visible', has_text="<img src=x onerror=alert(1)>").first
    shown = row.count() > 0 and row.is_visible() if row.count() else False
    page.wait_for_timeout(800)
    check("F1 TC-063: the HTML name shows as literal text in the list", shown)
    check("F1 TC-063: no img element with that source was created", page.locator('img[src="x"]').count() == 0)
    check("F1 TC-063/TC-252: no dialog fired", not dialogs, str(dialogs))
    page.goto(f"{BASE}/assets/{html_id}", wait_until="networkidle")
    body_text = page.content()
    check("F1 TC-063: details page shows the name as text (escaped in the DOM)", "&lt;img src=x onerror=alert(1)&gt;" in body_text or "<img src=x onerror=alert(1)>" in page.inner_text("body"))
    ctx.close()

    # F2 nearby dialog: Cancel keeps values, Save anyway saves
    ctx = browser.new_context(viewport={"width": 1366, "height": 768}, locale="en-GB")
    page = ctx.new_page()
    login(page)
    page.goto(f"{BASE}/assets/new", wait_until="networkidle")
    fill_form(page, "QA17 UI near", guide, "good", 26.420789, 50.088800)
    vis(page, '[data-test="save"]').click()
    dlg = page.locator('[data-test="nearby-list"]:visible').first
    try:
        dlg.wait_for(timeout=10000)
        nearby_text = dlg.inner_text()
        check("F2 TC-092: nearby dialog lists QA17 base", "QA17 base" in nearby_text, nearby_text[:120])
        page.screenshot(path=str(OUT / "TC-092-en-1366-nearby.png"))
        vis(page, '[data-test="cancel-nearby"]').click()
        page.wait_for_timeout(500)
        name_v = vis(page, '[data-test="name"] input, input[data-test="name"]').input_value()
        lat_v = vis(page, '[data-test="latitude"]').input_value()
        check("F2 TC-098: Cancel keeps name and coordinates", name_v == "QA17 UI near" and lat_v.startswith("26.420789"), f"{name_v} {lat_v}")
        check("F2 TC-098: nothing saved after Cancel", api_list_count(admin_ctx, "QA17%20UI%20near") == 0)
        vis(page, '[data-test="save"]').click()
        vis(page, '[data-test="save-anyway"]').click()
        page.wait_for_url(lambda u: "/assets/" in u and "/new" not in u, timeout=15000)
        new_id = int(page.url.rstrip("/").split("/")[-1])
        created.append(new_id)
        check("F2 TC-099: Save anyway saves the asset (one row in the search)", api_list_count(admin_ctx, "QA17%20UI%20near") == 1)
        check("F2 TC-099: Save anyway opens its details", True, page.url)
        page.screenshot(path=str(OUT / "TC-099-en-1366-saved-anyway.png"))
    except Exception as e:  # keep going, record the failure
        check("F2 nearby flow", False, repr(e)[:200])
    ctx.close()

    # F3 failed save keeps the entries; second save creates one asset
    ctx = browser.new_context(viewport={"width": 1366, "height": 768}, locale="en-GB")
    page = ctx.new_page()
    login(page)
    page.goto(f"{BASE}/assets/new", wait_until="networkidle")
    fill_form(page, "QA17 save fail", guide, "good", *DHAHRAN)  # Khobar holds the HTML-name asset: a nearby case, not this test
    page.route("**/api/assets", lambda route: route.abort() if route.request.method == "POST" else route.continue_())
    vis(page, '[data-test="save"]').click()
    page.wait_for_timeout(1500)
    msg = "Couldn’t save. Check your connection and try again; your entries are kept."
    check("F3 TC-135: msg.save_failed shown", page.get_by_text(msg).count() > 0)
    check("F3 TC-135: entries kept after the failed save", vis(page, '[data-test="name"] input, input[data-test="name"]').input_value() == "QA17 save fail")
    page.screenshot(path=str(OUT / "TC-135-en-1366-save-failed.png"))
    page.unroute("**/api/assets")
    vis(page, '[data-test="save"]').click()
    page.wait_for_timeout(2500)
    n = api_list_count(admin_ctx, "QA17%20save%20fail")
    check("F3 TC-137: exactly one asset created after the second save", n == 1, f"count {n}")
    for row in admin_ctx.get(f"{BASE}/api/assets?q=QA17%20save%20fail&page=1").json().get("assets", []):
        created.append(row["id"])
    ctx.close()

    # F4 geolocation accuracy 8 m then 120 m
    ctx = browser.new_context(viewport={"width": 1366, "height": 768}, locale="en-GB", permissions=["geolocation"],
                              geolocation={"latitude": P[0], "longitude": P[1], "accuracy": 8})
    page = ctx.new_page()
    login(page)
    page.goto(f"{BASE}/assets/new", wait_until="networkidle")
    vis(page, '[data-test="use-my-location"]').click()
    page.wait_for_timeout(2500)
    lat_v = vis(page, '[data-test="latitude"]').input_value()
    lng_v = vis(page, '[data-test="longitude"]').input_value()
    acc = vis(page, '[data-test="accuracy"]').inner_text()
    check("F4 TC-127: fix fills 26.420700 / 50.088800", lat_v == "26.420700" and lng_v == "50.088800", f"{lat_v} {lng_v}")
    check("F4 TC-127: accuracy reads 8 m", "8" in acc and "m" in acc, acc)
    page.screenshot(path=str(OUT / "TC-127-en-1366-accuracy-8.png"))
    ctx.close()
    ctx = browser.new_context(viewport={"width": 1366, "height": 768}, locale="en-GB", permissions=["geolocation"],
                              geolocation={"latitude": P[0], "longitude": P[1], "accuracy": 120})
    page = ctx.new_page()
    login(page)
    page.goto(f"{BASE}/assets/new", wait_until="networkidle")
    vis(page, '[data-test="use-my-location"]').click()
    page.wait_for_timeout(2500)
    acc2 = vis(page, '[data-test="accuracy"]').inner_text()
    check("F4 TC-448: a 120 m fix updates the accuracy to 120 m", "120" in acc2, acc2)
    ctx.close()

    # F5 Riyadh GPS fix is refused at save
    ctx = browser.new_context(viewport={"width": 1366, "height": 768}, locale="en-GB", permissions=["geolocation"],
                              geolocation={"latitude": RIYADH[0], "longitude": RIYADH[1], "accuracy": 10})
    page = ctx.new_page()
    login(page)
    page.goto(f"{BASE}/assets/new", wait_until="networkidle")
    fill_form(page, "QA17 Riyadh", guide, "good")
    vis(page, '[data-test="use-my-location"]').click()
    page.wait_for_timeout(2000)
    vis(page, '[data-test="save"]').click()
    page.wait_for_timeout(2000)
    check("F5 TC-130: msg.outside_province shown for the Riyadh fix", page.get_by_text("The location is outside the Eastern Province.").count() > 0)
    check("F5 TC-130: nothing saved", api_list_count(admin_ctx, "QA17%20Riyadh") == 0)
    ctx.close()

    # F6 phone 360 px, Arabic: picker, GPS, save
    ctx = browser.new_context(viewport={"width": 360, "height": 640}, locale="ar-SA", is_mobile=True, has_touch=True,
                              permissions=["geolocation"], geolocation={"latitude": P[0], "longitude": P[1], "accuracy": 8})
    page = ctx.new_page()
    login(page)
    page.goto(f"{BASE}/assets/new", wait_until="networkidle")
    overflow = lambda: page.evaluate("document.documentElement.scrollWidth > window.innerWidth")
    check("F6 TC-132: no horizontal scroll on the Add form (360 px)", not overflow())
    try:
        vis(page, '[data-test="set-on-map"]').click()
        page.wait_for_timeout(800)
        vis(page, '[data-test="map-locate"]').click()
        page.wait_for_timeout(2000)
        vis(page, '[data-test="use-this-location"]').click()
        page.wait_for_timeout(500)
        fill_form(page, "QA17 phone 360", trees, "good")
        check("F6 TC-132: no horizontal scroll with the picker closed (360 px)", not overflow())
        page.screenshot(path=str(OUT / "TC-132-ar-360-form.png"))
        vis(page, '[data-test="save"]').click()
        page.wait_for_url(lambda u: "/assets/" in u and "/new" not in u, timeout=15000)
        pid = int(page.url.rstrip("/").split("/")[-1])
        created.append(pid)
        check("F6 TC-132: saved on the phone, details open", True, page.url)
        page.screenshot(path=str(OUT / "TC-132-ar-360-saved.png"))
    except Exception as e:
        check("F6 TC-132 phone flow", False, repr(e)[:200])
    ctx.close()

    # F7 TC-122 (API part): deleting the base asset removes it from list, search and map
    before = api_list_count(admin_ctx, "QA17%20base")
    d = admin_ctx.delete(f"{BASE}/api/assets/{base_id}", headers={"Origin": BASE}, fail_on_status_code=False)
    check("F7 TC-122: admin DELETE answers 200", d.status == 200, str(d.status))
    after_list = api_list_count(admin_ctx, "QA17%20base")
    mp = admin_ctx.get(f"{BASE}/api/assets/map").json()
    in_map = any(row[0] == base_id for row in mp.get("rows", []))
    check("F7 TC-122: deleted asset gone from list and search (count before %s, after %s)" % (before, after_list), after_list == 0)
    check("F7 TC-122: deleted asset gone from the map data", not in_map)
    created.remove(base_id) if base_id in created else None
    browser.close()
    return admin_ctx


def cleanup(api):
    for aid in list(dict.fromkeys(created)):
        d = api.delete(f"{BASE}/api/assets/{aid}", headers={"Origin": BASE}, fail_on_status_code=False)
        if d.status not in (200, 404):
            check(f"cleanup asset {aid}", False, str(d.status))


def admin_api(p):
    c = p.request.new_context()
    r = c.post(f"{BASE}/api/auth/login", data={"username": ENV["SMOKE_USERNAME"], "password": ENV["SMOKE_PASSWORD"]}, headers={"Origin": BASE})
    if r.status != 200:
        raise RuntimeError("admin login failed")
    return c


def main() -> int:
    with sync_playwright() as p:
        try:
            run(p)
        finally:
            api = admin_api(p)
            cleanup(api)
            api.dispose()
    out = {"checks": checks, "passed": sum(c["ok"] for c in checks), "failed": sum(not c["ok"] for c in checks)}
    (OUT / "flows-17.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"\n{out['passed']} passed, {out['failed']} failed")
    return 0 if out["failed"] == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
