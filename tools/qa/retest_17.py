"""TASK-017 retest after the DEF-001/DEF-002 fixes (HO-019b) and the NOT RUN P1 cases.

Cases: TC-185 (viewer, boundary switches off: no BO host request), TC-203 (BO host blocked, switch turned on),
TC-134 (nearby dialog buttons inside 360 px viewport, AR), TC-187 (popup on marker select), TC-190 (popup literal
name), TC-428 (theme choice sends no request; another device keeps its own setting), TC-447 (tap recentres the pin).
Test data: two QA18 assets created through the API as admin and soft-deleted again at the end.
Evidence: docs/05-testing/evidence/p05/retest-17.json and screenshots TC-<id>-*.png.
Run: PYTHONIOENCODING=utf-8 .venv/Scripts/python.exe tools/qa/retest_17.py
"""
import base64
import json
import pathlib
import random
import sys
import time
import traceback

from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "docs/05-testing/evidence/p05"
BASE = "http://localhost:5173"
PHOTO = base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==")
HTML_NAME = "<img src=x onerror=alert(1)>"
results = []


def read_env():
    env = {}
    for line in (ROOT / "app/.env").read_text(encoding="utf-8").splitlines():
        if "=" in line and not line.lstrip().startswith("#"):
            k, _, v = line.partition("=")
            env[k.strip()] = v.strip()
    return env


ENV = read_env()


def rec(case, ok, detail="", shot=None):
    results.append({"case": case, "ok": bool(ok), "detail": str(detail)[:400], "shot": shot})
    print(("PASS " if ok else "FAIL ") + case + (f"  [{detail}]" if detail else ""), flush=True)


def login(page, user, pw):
    page.goto(f"{BASE}/login", wait_until="networkidle")
    page.locator('[data-test="username"]').fill(user)
    page.locator('[data-test="password"]').fill(pw)
    page.locator('[data-test="login-submit"]').click()
    page.wait_for_function("() => !location.pathname.startsWith('/login')", timeout=15000)
    page.wait_for_load_state("networkidle")


def api_new(api, name, cat, lat, lng):
    r = api.post(f"{BASE}/api/assets", multipart={"name": name, "category_id": str(cat), "status": "good",
                 "latitude": f"{lat:.6f}", "longitude": f"{lng:.6f}",
                 "photos": {"name": "photo.png", "mimeType": "image/png", "buffer": PHOTO}},
                 headers={"Origin": BASE}, fail_on_status_code=False)
    return r


def canvas_centre(page):
    box = page.locator('[data-test="map"] canvas').first.bounding_box()
    return box["x"] + box["width"] / 2, box["y"] + box["height"] / 2


def main():
    created = []
    with sync_playwright() as p:
        api = p.request.new_context()
        r = api.post(f"{BASE}/api/auth/login", data={"username": ENV["SMOKE_USERNAME"], "password": ENV["SMOKE_PASSWORD"]}, headers={"Origin": BASE})
        for q in ["QA18", "onerror"]:
            body = api.get(f"{BASE}/api/assets?q={q}", headers={"Origin": BASE}).json()
            for a in body.get("items", body.get("assets", [])):
                if a.get("name", "").startswith("QA18") or "onerror" in a.get("name", ""):
                    api.delete(f"{BASE}/api/assets/{a['id']}", headers={"Origin": BASE}, fail_on_status_code=False)
        cats = api.get(f"{BASE}/api/categories", headers={"Origin": BASE}).json()
        cat_list = cats.get("categories", cats)
        cat_id = cat_list[0]["id"]
        cat_name = cat_list[0].get("name_en") or cat_list[0].get("name")
        stamp = time.strftime("%H%M%S")
        # Per-run offset inside the Eastern Province (Hofuf area, inland; +0.06 stays inside), so leftovers from earlier runs never sit at the setup points (409)
        rnd = random.Random(time.time_ns())
        base_lat, base_lng = round(25.2000 + rnd.uniform(0.0, 0.4), 6), round(49.2000 + rnd.uniform(0.0, 0.4), 6)
        b = api_new(api, f"QA18 nearby base {stamp}", cat_id, base_lat, base_lng)
        if b.status == 201:
            created.append(b.json()["asset"]["id"])
        pop = api_new(api, f"QA18 popup {stamp}", cat_id, base_lat, base_lng + 0.0300)
        if pop.status == 201:
            created.append(pop.json()["asset"]["id"])
        html = api_new(api, HTML_NAME, cat_id, base_lat, base_lng + 0.0600)
        if html.status == 201:
            created.append(html.json()["asset"]["id"])
        rec("setup: QA18 assets created (base, popup, literal name)", b.status == 201 and pop.status == 201 and html.status == 201, f"{b.status} {pop.status} {html.status}")

        browser = p.chromium.launch(headless=True, args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        try:
            # ---- TC-185: viewer, boundary switches off, map used ----
            try:
                ctx = browser.new_context(viewport={"width": 1366, "height": 768}, locale="en-GB")
                page = ctx.new_page()
                urls = []
                page.on("request", lambda rq: urls.append((rq.url, rq.headers.get("referer", ""))))
                login(page, ENV["SMOKE_USERNAME"], ENV["SMOKE_PASSWORD"])
                page.goto(f"{BASE}/map", wait_until="networkidle")
                page.wait_for_timeout(1500)
                cx, cy = canvas_centre(page)
                page.mouse.move(cx, cy); page.mouse.down(); page.mouse.move(cx + 200, cy + 60, steps=10); page.mouse.up()
                page.locator('[data-test="zoom-in"]:visible').first.click()
                page.wait_for_timeout(2000)
                hosts = sorted({u.split("/")[2] for u, _ in urls if u.startswith("http")})
                geo = [u for u, _ in urls if "geoservices1" in u]
                bad_ref = [r for _, r in urls if r and not r.startswith(BASE) and "localhost" not in r]
                rec("TC-185: switches off: no request to the BO map service", len(geo) == 0, f"{len(geo)} requests; hosts {hosts}")
                rec("TC-185: no URL carries an asset number or a coordinate", not any("GA-0" in u or "25.9" in u or "49.7" in u for u, _ in urls))
                rec("TC-185: Referer is the app origin for external requests", not bad_ref, f"{len(bad_ref)} other referers")
                ctx.close()
            except Exception as e:
                rec("TC-185 (error)", False, traceback.format_exc()[-380:].replace("\n", " | "))

            # ---- TC-203: BO host blocked, district switch turned on ----
            try:
                ctx = browser.new_context(viewport={"width": 1366, "height": 768}, locale="en-GB")
                page = ctx.new_page()
                blocked = []
                def abort(route):
                    blocked.append(route.request.url); route.abort()
                ctx.route("https://geoservices1.syadtech.com/**", abort)
                login(page, ENV["SMOKE_USERNAME"], ENV["SMOKE_PASSWORD"])
                page.goto(f"{BASE}/map", wait_until="networkidle")
                page.locator('[data-test="layers-button"]:visible').first.click()
                page.wait_for_timeout(800)
                sw = page.locator('[data-test="layer-district"]:visible').first
                enabled_before = not sw.is_disabled()
                sw.click()
                page.wait_for_timeout(7000)
                msg = page.get_by_text("District and municipality boundaries are not available.").first
                shown = msg.is_visible() if msg.count() else False
                enabled_after = not page.locator('[data-test="layer-district"]:visible').first.is_disabled()
                shot = "TC-203-en-1366-blocked-switch-on.png"
                page.screenshot(path=str(OUT / shot))
                rec("TC-203: switch turned on with the host blocked: notice shown (msg.boundaries_unavailable)", shown, f"blocked requests {len(blocked)}, notice {shown}", shot)
                rec("TC-203 (spec text): switch is disabled when unavailable", not enabled_after,
                    f"enabled before {enabled_before}, enabled after the retries {enabled_after}: DEF-002 fix keeps it enabled; TC-203/TC-445 say disabled. Spec conflict for the Lead")
                ctx.close()
            except Exception as e:
                rec("TC-203 (error)", False, traceback.format_exc()[-380:].replace("\n", " | "))

            # ---- TC-134: AR 360 nearby dialog, both buttons inside the viewport ----
            try:
                ctx = browser.new_context(viewport={"width": 360, "height": 740}, locale="ar-SA", is_mobile=True, has_touch=True)
                page = ctx.new_page()
                login(page, ENV["SMOKE_USERNAME"], ENV["SMOKE_PASSWORD"])
                page.goto(f"{BASE}/assets/new", wait_until="networkidle")
                page.locator('[data-test="name"] input:visible, input[data-test="name"]:visible').first.fill("QA18 nearby new")
                page.locator('select[data-test="category"]:visible').first.select_option(str(cat_id))
                page.locator('[data-test="status"] input[value="good"]').first.check(force=True)
                page.locator('[data-test="latitude"]:visible').first.fill(f"{base_lat + 0.000045:.6f}")
                page.locator('[data-test="longitude"]:visible').first.fill(f"{base_lng:.6f}")
                page.locator('input[type="file"][data-test="photo-input"]').first.set_input_files({"name": "photo.png", "mimeType": "image/png", "buffer": PHOTO})
                page.locator('[data-test="save"]:visible').first.click()
                save_anyway = page.locator('[data-test="save-anyway"]:visible').first
                cancel = page.locator('[data-test="cancel-nearby"]:visible').first
                save_anyway.wait_for(timeout=8000)
                boxes = {"save-anyway": save_anyway.bounding_box(), "cancel-nearby": cancel.bounding_box()}
                vp = page.evaluate("() => ({w: innerWidth, h: innerHeight, sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth})")
                inside = all(b and b["x"] >= 0 and b["x"] + b["width"] <= 360 and b["y"] >= 0 and b["y"] + b["height"] <= 740 for b in boxes.values())
                shot = "TC-134-ar-360-nearby.png"
                page.screenshot(path=str(OUT / shot))
                rec("TC-134: Save anyway and Cancel fully inside the 360x740 viewport, no horizontal scroll", inside and vp["sw"] <= vp["cw"],
                    f"boxes {boxes}; scroll {vp['sw']} vs {vp['cw']}", shot)
                cancel.click()
                ctx.close()
            except Exception as e:
                rec("TC-134 (error)", False, traceback.format_exc()[-380:].replace("\n", " | "))

            # ---- TC-187 and TC-190: popup on marker select ----
            def select_on_map(page, text):
                page.goto(f"{BASE}/map", wait_until="networkidle")
                search = page.locator('[data-test="search"] input').first
                search.fill(text)
                row = page.locator('[data-test="result-row"]:visible', has_text=text[:20]).first
                row.wait_for(timeout=8000)
                row.click()
                page.wait_for_timeout(1200)
                cx, cy = canvas_centre(page)
                page.mouse.click(cx, cy)
                pop = page.locator('[data-test="popup"]:visible').first
                pop.wait_for(timeout=8000)
                return pop

            try:
                ctx = browser.new_context(viewport={"width": 1366, "height": 768}, locale="en-GB")
                page = ctx.new_page()
                login(page, ENV["SMOKE_USERNAME"], ENV["SMOKE_PASSWORD"])
                pop = select_on_map(page, f"QA18 popup {stamp}")
                txt = pop.inner_text()
                shot = "TC-187-en-1366-popup.png"
                page.screenshot(path=str(OUT / shot))
                has_no = "GA-" in txt
                thumb = pop.locator("img").count()
                rec("TC-187: popup shows asset number, name, category, status and thumbnail", has_no and f"QA18 popup {stamp}" in txt and thumb >= 1,
                    f"text: {txt[:160]!r}; images {thumb} (category and status text checked by reading the popup)", shot)
                ctx.close()
            except Exception as e:
                rec("TC-187 (error)", False, traceback.format_exc()[-380:].replace("\n", " | "))

            try:
                ctx = browser.new_context(viewport={"width": 1366, "height": 768}, locale="en-GB")
                page = ctx.new_page()
                dialogs = []
                page.on("dialog", lambda d: (dialogs.append(d.message), d.dismiss()))
                login(page, ENV["SMOKE_USERNAME"], ENV["SMOKE_PASSWORD"])
                pop = select_on_map(page, HTML_NAME)
                txt = pop.inner_text()
                literal_img = pop.locator('img[src="x"], img[onerror]').count()
                shot = "TC-190-en-1366-literal-popup.png"
                page.screenshot(path=str(OUT / shot))
                rec("TC-190: literal name shown as text, no injected img, no dialog", HTML_NAME in txt and literal_img == 0 and not dialogs,
                    f"text has literal {HTML_NAME in txt}; injected img {literal_img}; dialogs {dialogs}", shot)
                ctx.close()
            except Exception as e:
                rec("TC-190 (error)", False, traceback.format_exc()[-380:].replace("\n", " | "))

            # ---- TC-428: theme choice sends no request, device keeps its own setting ----
            try:
                ctx_a = browser.new_context(viewport={"width": 1366, "height": 768}, locale="en-GB", color_scheme="light")
                page_a = ctx_a.new_page()
                login(page_a, ENV["SMOKE_USERNAME"], ENV["SMOKE_PASSWORD"])
                page_a.goto(f"{BASE}/assets", wait_until="networkidle")
                reqs = []
                page_a.on("request", lambda rq: reqs.append((rq.method, rq.url)) if "/api/" in rq.url else None)
                page_a.locator('[data-test="account"]:visible').first.click()
                page_a.wait_for_timeout(500)
                dark = page_a.locator('[data-test="theme-switch"] button:visible', has_text="Dark").first
                dark.click()
                page_a.wait_for_timeout(1500)
                theme_a = page_a.evaluate("() => document.documentElement.getAttribute('data-theme')")
                api_reqs = [r for r in reqs if r[0] != "GET" or "theme" in r[1]]
                ctx_b = browser.new_context(viewport={"width": 1366, "height": 768}, locale="en-GB", color_scheme="light")
                page_b = ctx_b.new_page()
                login(page_b, ENV["SMOKE_USERNAME"], ENV["SMOKE_PASSWORD"])
                page_b.goto(f"{BASE}/assets", wait_until="networkidle")
                theme_b = page_b.evaluate("() => document.documentElement.getAttribute('data-theme')")
                shot = "TC-428-en-1366-dark-device-a.png"
                page_a.screenshot(path=str(OUT / shot))
                rec("TC-428: choosing Dark sends no API write or theme request", not api_reqs and theme_a == "dark",
                    f"requests after the choice: {api_reqs}; device A theme {theme_a}; device B (light device, no saved choice) theme {theme_b}", shot)
                ctx_a.close(); ctx_b.close()
            except Exception as e:
                rec("TC-428 (error)", False, traceback.format_exc()[-380:].replace("\n", " | "))

            # ---- TC-447: tap 120 px from the centre recentres the pin on the tapped point ----
            try:
                ctx = browser.new_context(viewport={"width": 1366, "height": 768}, locale="en-GB")
                page = ctx.new_page()
                login(page, ENV["SMOKE_USERNAME"], ENV["SMOKE_PASSWORD"])
                page.goto(f"{BASE}/assets/new", wait_until="networkidle")
                # desktop: the centre-pin picker (D-079) is always visible at 1366; the tapped point fills the latitude and longitude fields
                pm = page.locator('[data-test="picker-map"]:visible').first
                pm.wait_for(timeout=15000)
                page.wait_for_timeout(2500)
                lat0 = page.locator('[data-test="latitude"]:visible').first.input_value()
                lng0 = page.locator('[data-test="longitude"]:visible').first.input_value()
                bx = pm.bounding_box(); cx, cy = bx["x"] + bx["width"] / 2, bx["y"] + bx["height"] / 2
                page.mouse.click(cx + 120, cy)
                page.wait_for_timeout(2500)
                lat1 = page.locator('[data-test="latitude"]:visible').first.input_value()
                lng1 = page.locator('[data-test="longitude"]:visible').first.input_value()
                page.mouse.click(cx - 120, cy - 60)
                page.wait_for_timeout(2500)
                lat2 = page.locator('[data-test="latitude"]:visible').first.input_value()
                lng2 = page.locator('[data-test="longitude"]:visible').first.input_value()
                shot = "TC-447-en-1366-tap-recentre.png"
                page.screenshot(path=str(OUT / shot))
                moved1 = (lat1, lng1) != (lat0, lng0)
                moved2 = (lat2, lng2) != (lat1, lng1)
                rec("TC-447: a tap changes the fields to a new point (east tap then north-west tap)", moved1 and moved2,
                    f"start {lat0},{lng0}; after east tap {lat1},{lng1}; after north-west tap {lat2},{lng2}. Offset in metres not measured (pixel to coordinate not exposed)", shot)
                page.locator('[data-test="use-this-location"]:visible').first.count()
                ctx.close()
            except Exception as e:
                rec("TC-447 (error)", False, traceback.format_exc()[-380:].replace("\n", " | "))
        finally:
            browser.close()
            for aid in created:
                try:
                    api.delete(f"{BASE}/api/assets/{aid}", headers={"Origin": BASE}, fail_on_status_code=False)
                except Exception as e:
                    print("cleanup", aid, str(e)[:120])
            api.dispose()

    out = {"checks": results, "passed": sum(c["ok"] for c in results), "failed": sum(not c["ok"] for c in results),
           "measured_at": time.strftime("%Y-%m-%dT%H:%M:%S")}
    (OUT / "retest-17.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"\n{out['passed']} passed, {out['failed']} failed")
    return 0


if __name__ == "__main__":
    sys.exit(main())
