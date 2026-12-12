"""Blocked test cases that this machine can now run, in part or in full (TASK-029).

  TC-408  Microsoft Edge (installed, channel "msedge"): log in, add an asset with 1 photo, open the map, search, switch
          language. Chrome is not installed, so the Chrome half stays open.
  TC-425  Theme labels in Arabic and English (Q-061 settled by D-085).
  TC-410  Android Chrome, emulated (Pixel 7 profile in Chromium): the same smoke, plus landscape once.
  TC-414  Phone map time to clusters, emulated Pixel 7 with 4x CPU slow-down; measured and reported only.
  TC-089  Add photo on a phone: the file input takes images without forcing the camera, so the phone offers camera or gallery.
  TC-133 / TC-136 (with --https): the same flow on the HTTPS address of the Docker stack, location permission granted
          and denied on an emulated phone.
Emulation is not a real phone: those cases are reported as PARTIAL at best. Data made here is named "QA110 ...".
Run from the repo root:  .venv/Scripts/python.exe tools/qa/blocked_browsers.py [--https]
"""
import json
import random
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import smoke_012 as S  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

OUT = Path(__file__).resolve().parents[2] / "docs/05-testing/evidence/p05/blocked"
OUT.mkdir(parents=True, exist_ok=True)
RESULTS: dict[str, list] = {}


def check(tc: str, name: str, ok: bool, detail: str = "") -> None:
    RESULTS.setdefault(tc, []).append((name, bool(ok), detail))
    print(f"{tc} {'PASS' if ok else 'FAIL'} {name} {detail}")


def errors_of(page) -> list:
    errs: list = []
    page.on("console", lambda m: m.type == "error" and "401" not in m.text and errs.append(m.text))
    page.on("pageerror", lambda e: errs.append(str(e)))
    return errs


def smoke(tc: str, page, base: str, lang: str, tag: str) -> None:
    """Log in, add an asset with 1 photo, open the map, search for it, switch language."""
    errs = errors_of(page)
    page.goto(f"{base}/login")
    page.get_by_test_id("username").fill(S.ADMIN)
    page.get_by_test_id("password").fill(S.PASSWORD)
    page.get_by_test_id("login-submit").click()
    page.wait_for_url("**/map")
    check(tc, f"[{tag}] log in", True)
    page.goto(f"{base}/assets/new")
    page.get_by_test_id("asset-form").wait_for()
    cat = page.get_by_test_id("category").locator("option").nth(1).inner_text()
    lat, lng = round(random.uniform(26.30, 26.38), 5), round(random.uniform(50.05, 50.15), 5)
    S.fill_form(page, f"QA110 {tag}", cat, r"Good|جيدة", str(lat), str(lng), S.png(10, 100, 160))
    page.get_by_test_id("save").click()
    dlg = page.get_by_test_id("nearby-dialog")
    try:
        page.wait_for_url(re.compile(r".*/assets/\d+$"), timeout=8000)
    except Exception:
        if dlg.count():
            dlg.get_by_test_id("save-anyway").click()
        page.wait_for_url(re.compile(r".*/assets/\d+$"))
    asset_id = page.url.rsplit("/", 1)[1]
    asset_no = page.request.get(f"{base}/api/assets/{asset_id}").json()["asset"]["asset_no"]
    check(tc, f"[{tag}] add an asset with 1 photo", True, asset_no)
    page.goto(f"{base}/map")
    page.wait_for_selector(".mapview[data-clusters-ready]", state="attached", timeout=40000)
    check(tc, f"[{tag}] open the map", True)
    page.locator("[data-test=search]:visible input").first.fill(asset_no)
    page.wait_for_timeout(1500)
    shown = page.locator(".mapview[data-clusters-ready]").first.get_attribute("data-clusters-ready")
    check(tc, f"[{tag}] search finds the asset", shown == "1", f"assets on the map after search: {shown}")
    before = page.evaluate("document.documentElement.lang")
    page.locator("[data-test=language-switch]:visible button[aria-pressed=false]").first.click()
    page.wait_for_timeout(800)
    after = page.evaluate("document.documentElement.lang")
    check(tc, f"[{tag}] switch language", before != after, f"{before} -> {after}, dir={page.evaluate('document.documentElement.dir')}")
    overflow = page.evaluate("document.documentElement.scrollWidth > document.documentElement.clientWidth + 1")
    check(tc, f"[{tag}] no horizontal page scroll", not overflow)
    check(tc, f"[{tag}] no page errors", not errs, "; ".join(errs[:3]))


def theme_labels(browser) -> None:
    want = {"ar": ("المظهر", ["تلقائي", "فاتح", "داكن"]), "en": ("Theme", ["System", "Light", "Dark"])}
    for lang, (label, options) in want.items():
        ctx, page = S.new_page(browser, lang, 1366, "light")
        page.goto(f"{S.BASE}/login")
        sw = page.get_by_test_id("theme-switch")
        sw.wait_for()
        got = [b.inner_text().strip() for b in sw.locator("button").all()]
        check("TC-425", f"[{lang}] theme labels", sw.get_attribute("aria-label") == label and got == options, f"label={sw.get_attribute('aria-label')} options={got}")
        ctx.close()


def main() -> None:
    https = "--https" in sys.argv
    with sync_playwright() as p:
        p.selectors.set_test_id_attribute("data-test")
        if not https:
            edge = p.chromium.launch(channel="msedge")
            check("TC-408", "Edge version", True, edge.version)
            for lang, w in (("en", 1366), ("ar", 1366)):
                ctx, page = S.new_page(edge, lang, w, "light")
                smoke("TC-408", page, S.BASE, lang, f"Edge {lang} {w}")
                page.screenshot(path=str(OUT / f"TC-408-edge-{lang}-{w}.png"))
                ctx.close()
            edge.close()

            b = p.chromium.launch()
            theme_labels(b)
            pixel = p.devices["Pixel 7"]
            for lang in ("ar", "en"):
                ctx = b.new_context(**pixel, locale="ar-SA" if lang == "ar" else "en-GB")
                ctx.add_init_script(f"localStorage.setItem('ga-lang','{lang}')")
                page = ctx.new_page()
                smoke("TC-410", page, S.BASE, lang, f"Pixel 7 {lang}")
                page.set_viewport_size({"width": pixel["viewport"]["height"], "height": pixel["viewport"]["width"]})
                page.wait_for_timeout(1200)
                page.screenshot(path=str(OUT / f"TC-410-pixel7-{lang}-landscape.png"))
                ov = page.evaluate("document.documentElement.scrollWidth > document.documentElement.clientWidth + 1")
                check("TC-410", f"[Pixel 7 {lang}] landscape does not break the page", not ov)
                # TC-089: the photo input takes images and does not force the camera, so the phone offers both.
                page.goto(f"{S.BASE}/assets/new")
                inp = page.get_by_test_id("photo-input")
                acc, cap = inp.get_attribute("accept"), inp.get_attribute("capture")
                check("TC-089", f"[Pixel 7 {lang}] Add photo offers camera or gallery", acc and "image/" in acc and cap is None, f"accept={acc} capture={cap}")
                ctx.close()
            # TC-414: time to clusters on an emulated phone with a 4x slower CPU (measured only).
            ctx = b.new_context(**pixel, locale="ar-SA")
            page = ctx.new_page()
            page.goto(f"{S.BASE}/login")
            page.get_by_test_id("username").fill(S.ADMIN); page.get_by_test_id("password").fill(S.PASSWORD); page.get_by_test_id("login-submit").click()
            page.wait_for_url("**/map")
            cdp = ctx.new_cdp_session(page)
            cdp.send("Emulation.setCPUThrottlingRate", {"rate": 4})
            page.goto(f"{S.BASE}/map")
            page.wait_for_selector(".mapview[data-clusters-ready]", state="attached", timeout=60000)
            mark = page.evaluate("(() => { const m = performance.getEntriesByName('ga-clusters-ready')[0]; return m ? {ms: Math.round(m.startTime), count: m.detail.count} : null })()")
            check("TC-414", "phone map time to clusters (4x CPU slow-down, measured)", mark is not None, json.dumps(mark))
            ctx.close()
            b.close()
        else:
            base = "https://localhost"
            b = p.chromium.launch()
            pixel = p.devices["Pixel 7"]
            for grant in (True, False):
                ctx = b.new_context(**pixel, locale="ar-SA", ignore_https_errors=True,
                                    geolocation={"latitude": 26.4207, "longitude": 50.0888} if grant else None,
                                    permissions=["geolocation"] if grant else [])
                page = ctx.new_page()
                if grant:
                    smoke("TC-133", page, base, "ar", "Pixel 7 HTTPS")
                    page.screenshot(path=str(OUT / "TC-133-pixel7-https.png"))
                else:
                    page.goto(f"{base}/login")
                    page.get_by_test_id("username").fill(S.ADMIN); page.get_by_test_id("password").fill(S.PASSWORD); page.get_by_test_id("login-submit").click()
                    page.wait_for_url("**/map")
                page.goto(f"{base}/assets/new")
                page.get_by_test_id("asset-form").wait_for()
                page.locator("[data-test=use-my-location]:visible").first.click()
                page.wait_for_timeout(2500)
                lat = page.get_by_test_id("latitude").input_value()
                if grant:
                    check("TC-136", "location allowed: Use my current location fills the coordinates", lat.startswith("26.42") or lat.startswith("٢٦"), f"latitude={lat}")
                else:
                    msg = page.locator("[role=alert], [role=status]").all_inner_texts()
                    check("TC-136", "location refused: a message, coordinates stay empty", lat == "" and any(m.strip() for m in msg), f"latitude='{lat}' message={msg[:2]}")
                page.screenshot(path=str(OUT / f"TC-136-pixel7-location-{'granted' if grant else 'denied'}.png"))
                ctx.close()
            b.close()
    (OUT / f"blocked-browsers{'-https' if https else ''}.json").write_text(json.dumps(RESULTS, ensure_ascii=False, indent=1), encoding="utf-8")


if __name__ == "__main__":
    main()
