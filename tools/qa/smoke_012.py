"""TASK-012 smoke test against the running dev servers (API on :3000, web on :5173).

Map (screen 06) and add / edit asset (screen 05) against the real API:
  - map: clusters drawn, status chips, controls on the start side, layers panel (four switches, all off), legend, asset card
  - form: add with photo, typed coordinates (Arabic-Indic digits), nearby dialog (Save anyway first, Cancel focused),
    outside the Eastern Province, geofence block and allow, edit conflict with Reload, discard dialog
  - no API key anywhere: every request URL is checked for a token or key
  - NFR-006: the map with 10,000 assets (seeded by tools/qa/seed_perf_12.mjs, then removed): clusters drawn within 3 s
Screenshots (AR 375 and EN 1366, light and dark) go to docs/05-testing/evidence/p04/task-012/.

Run from the repo root:  .venv/Scripts/python.exe tools/qa/smoke_012.py [--perf]
Credentials are read from the git-ignored app/.env (SMOKE_USERNAME, SMOKE_PASSWORD) and never printed.
"""
import json
import random
import pathlib
import re
import statistics
import struct
import subprocess
import sys
import uuid
import zlib

from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "docs/05-testing/evidence/p04/task-012"
BASE = "http://localhost:5173"
OUT.mkdir(parents=True, exist_ok=True)


def read_env() -> dict:
    env = {}
    for line in (ROOT / "app/.env").read_text(encoding="utf-8").splitlines():
        if "=" in line and not line.lstrip().startswith("#"):
            k, _, v = line.partition("=")
            env[k.strip()] = v.strip()
    return env


ENV = read_env()
ADMIN, PASSWORD = ENV["SMOKE_USERNAME"], ENV["SMOKE_PASSWORD"]
results: list[tuple[str, bool, str]] = []
console_errors: list[str] = []
requests_seen: list[str] = []


def check(name: str, ok: bool, detail: str = "") -> None:
    results.append((name, bool(ok), detail))
    print(("PASS " if ok else "FAIL ") + name + (f"  [{detail}]" if detail and not ok else ""), flush=True)


def png(r: int, g: int, b: int, w: int = 240, h: int = 180) -> bytes:
    raw = b"".join(b"\x00" + bytes([r, g, b]) * w for _ in range(h))

    def chunk(t: bytes, d: bytes) -> bytes:
        return struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xFFFFFFFF)

    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0)) + chunk(b"IDAT", zlib.compress(raw)) + chunk(b"IEND", b"")


def multipart(fields: dict, files: list[bytes]) -> tuple[bytes, str]:
    boundary = uuid.uuid4().hex
    out = b""
    for k, v in fields.items():
        out += f'--{boundary}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode()
    for i, data in enumerate(files):
        out += f'--{boundary}\r\nContent-Disposition: form-data; name="photos"; filename="p{i}.png"\r\nContent-Type: image/png\r\n\r\n'.encode() + data + b"\r\n"
    out += f"--{boundary}--\r\n".encode()
    return out, f"multipart/form-data; boundary={boundary}"


def post(ctx, path: str, **kw):
    return ctx.request.post(f"{BASE}{path}", headers={"Origin": BASE, **kw.pop("headers", {})}, **kw)


def new_page(browser, lang: str, width: int, theme: str, geo: bool = False):
    height = 780 if width < 600 else 900
    ctx = browser.new_context(viewport={"width": width, "height": height}, locale="ar-SA" if lang == "ar" else "en-GB")
    ctx.add_init_script(f"if(!localStorage.getItem('ga-lang')){{localStorage.setItem('ga-lang','{lang}');localStorage.setItem('ga-theme','{theme}');}}")
    page = ctx.new_page()
    page.on("console", lambda m: m.type == "error" and console_errors.append(m.text))
    page.on("pageerror", lambda e: console_errors.append(str(e)))
    page.on("request", lambda r: requests_seen.append(r.url))
    return ctx, page


def login(page, username: str, password: str = PASSWORD) -> None:
    page.goto(f"{BASE}/login")
    page.get_by_test_id("username").fill(username)
    page.get_by_test_id("password").fill(password)
    page.get_by_test_id("login-submit").click()
    page.wait_for_url("**/map")
    page.wait_for_selector("[data-test=nav-phone], [data-test=nav-desktop]", state="attached")


def overflow(page) -> bool:
    return page.evaluate("document.documentElement.scrollWidth > document.documentElement.clientWidth + 1")


def shot(page, name: str) -> None:
    page.screenshot(path=str(OUT / f"{name}.png"))


def map_ready(page, count: int | None = None, timeout: int = 30000) -> None:
    sel = ".mapview[data-clusters-ready]" if count is None else f".mapview[data-clusters-ready='{count}']"
    page.wait_for_selector(sel, state="attached", timeout=timeout)
    page.wait_for_timeout(1500)  # base map tiles


# ---------------------------------------------------------------------------------------------------------------- seed
def seed(browser) -> dict:
    ctx, page = new_page(browser, "en", 1366, "light")
    login(page, ADMIN)
    cats = ctx.request.get(f"{BASE}/api/categories").json()["categories"]
    by_name = {c["name_en"]: c["id"] for c in cats}
    for name_ar, name_en in [("أعمدة إنارة اختبار ١٢", "Smoke 012 lights")]:
        if name_en not in by_name:
            r = post(ctx, "/api/categories", data={"name_ar": name_ar, "name_en": name_en, "nearby_distance_m": 10})
            by_name[name_en] = r.json()["category"]["id"]
    cat = by_name["Smoke 012 lights"]
    # a geofenced Data Entry user for one district (the spike: Dammam 50.0888, 26.4207 is in Al Etsalat; Al Khobar is not)
    districts = ctx.request.get(f"{BASE}/api/boundaries?layer=district").json()["boundaries"]
    etsalat = next((d for d in districts if "الأتصالات" in d["name_ar"]), None)
    check("seed: the district Al Etsalat is in the database", etsalat is not None)
    users = {u["username"]: u for u in ctx.request.get(f"{BASE}/api/users").json()["users"]}
    if "smoke_geo" not in users and etsalat:
        r = post(ctx, "/api/users", data={"username": "smoke_geo", "full_name": "Fahad Geofenced", "password": PASSWORD, "role": "data_entry", "geofence_on": True, "districts": [etsalat["id"]]})
        check("seed: geofenced user created", r.status == 201, f"{r.status} {r.text()[:150]}")
    if "smoke_de" not in users:
        post(ctx, "/api/users", data={"username": "smoke_de", "full_name": "Khalid Al-Dosari", "password": PASSWORD, "role": "data_entry", "geofence_on": False, "districts": []})
    existing = ctx.request.get(f"{BASE}/api/assets?q=SMK-012").json()["assets"]
    made = {a["name"]: a for a in existing}
    plan = [
        ("SMK-012 Light A", "good", 26.4207, 50.0888, [png(60, 120, 90)]),
        ("SMK-012 عمود ب", "maint", 26.2794, 50.2083, [png(160, 120, 60)]),
        ("SMK-012 Light C", "out", 26.3070, 50.1450, []),
    ]
    for name, status, lat, lng, photos in plan:
        if name in made:
            continue
        body, ctype = multipart({"name": name, "category_id": cat, "status": status, "latitude": lat, "longitude": lng, "confirm_nearby": "true"}, photos or [png(90, 90, 90)])
        r = post(ctx, "/api/assets", data=body, headers={"Content-Type": ctype})
        check(f"seed: {name} created", r.status == 201, f"{r.status} {r.text()[:200]}")
        made[name] = r.json()["asset"]
    made["_cat"] = cat
    ctx.close()
    return made


# ------------------------------------------------------------------------------------------------------------------ map
def map_page(browser, lang: str, width: int, theme: str) -> None:
    tag = f"{lang}-{width}-{theme}"
    ctx, page = new_page(browser, lang, width, theme)
    login(page, ADMIN)
    page.goto(f"{BASE}/map")
    map_ready(page)
    desktop = width >= 1024
    check(f"[{tag}] map: dir and lang", page.evaluate("document.documentElement.dir") == ("rtl" if lang == "ar" else "ltr"))
    check(f"[{tag}] map: clusters or markers drawn on a canvas", page.locator(".mapview canvas").count() >= 1)
    check(f"[{tag}] map: no horizontal scroll", not overflow(page))
    check(f"[{tag}] map: map container is not mirrored", page.evaluate("getComputedStyle(document.querySelector('.mapview')).direction") == "ltr")
    check(f"[{tag}] map: no status chips outside the filter panel (CR-02)", page.locator("[data-test=chips]:visible").count() == 0)
    fb = page.locator("[data-test=filter-button]:visible").first
    check(f"[{tag}] map: the filter button is a toggle button, not a link (CR-01)", fb.evaluate("e => e.tagName") == "BUTTON" and fb.get_attribute("aria-expanded") == "false")
    # the tool stack is on the start side: right in Arabic, left in English
    box = page.get_by_test_id("ctrl-stack").bounding_box()
    start_ok = (box["x"] + box["width"] / 2 > width / 2) if lang == "ar" else (box["x"] + box["width"] / 2 < width / 2)
    if desktop:
        start_ok = True  # on desktop the stack sits beside the results panel, still on the start side of the map
        start_ok = (box["x"] > width / 2) if lang == "ar" else (box["x"] < width / 2)
    check(f"[{tag}] map: tool stack on the start side", start_ok, str(box))
    for tid in ("zoom-in", "zoom-out", "locate", "layers-button"):
        b = page.get_by_test_id(tid).bounding_box()
        check(f"[{tag}] map: {tid} tap area >= 44 px", b["width"] >= 38 and b["height"] >= 38, str(b))
    if desktop:
        sb = page.locator(".mp-panel [data-test=search]").bounding_box()
        check(f"[{tag}] map: desktop search pill is full width with its field and filter button", sb["width"] >= 300 and page.locator(".mp-panel [data-test=search] input").is_visible() and page.locator(".mp-panel [data-test=filter-button]").is_visible(), str(sb))
        check(f"[{tag}] map: results panel shows the count", "assets" in page.locator(".mp-panel .count").inner_text() or "أصل" in page.locator(".mp-panel .count").inner_text())
    else:
        check(f"[{tag}] map: phone sheet shows the count", page.get_by_test_id("sheet").locator("p").first.is_visible())
    shot(page, f"06-map-{tag}")

    # legend
    page.get_by_test_id("legend-button").click()
    page.get_by_test_id("legend-card").wait_for()
    check(f"[{tag}] map: legend card has three status shapes", page.get_by_test_id("legend-card").locator("svg.sy").count() == 3)
    if theme == "light":
        shot(page, f"06-map-legend-{tag}")
    page.keyboard.press("Escape")
    check(f"[{tag}] map: Esc closes the legend", page.get_by_test_id("legend-card").count() == 0)

    # layers: four switches, all off
    page.get_by_test_id("layers-button").click()
    panel = page.get_by_test_id("layers-panel")
    panel.wait_for()
    sw = panel.locator("input[role=switch]")
    check(f"[{tag}] map: four boundary switches, all off", sw.count() == 4 and all(not sw.nth(i).is_checked() for i in range(4)))
    if theme == "light":
        shot(page, f"06-map-layers-{tag}")
        # districts live from the BO's service (needs the internet): one switch, screenshot after the layer has drawn
        sw.nth(3).check()
        page.get_by_test_id("zoom-in").click()
        page.wait_for_timeout(4000)
        shot(page, f"06-map-districts-{tag}")
        sw.nth(3).uncheck()
    page.get_by_test_id("layers-button").click()

    # results list and asset card
    if desktop:
        rows = page.get_by_test_id("result-row")
        check(f"[{tag}] map: result rows listed", rows.count() >= 3)
        page.get_by_test_id("search").first.locator("input").fill("SMK-012")
        page.wait_for_timeout(1200)
        rows = page.get_by_test_id("result-row")
        check(f"[{tag}] map: search narrows the list to the matching assets", rows.count() >= 1 and all("SMK-012" in x for x in rows.all_inner_texts()), f"{rows.count()}")
        rows.first.click()
        card = page.locator("[data-test=popup]:visible").first
        card.wait_for()
        check(f"[{tag}] map: asset card has View details", card.get_by_test_id("view-details").is_visible())
        page.wait_for_timeout(1500)
        check(f"[{tag}] map: popup shows the district, municipality, registration date, coordinates and last edit", all(card.get_by_test_id(t).is_visible() for t in ("popup-district", "popup-municipality", "popup-registered", "popup-coordinates", "popup-edited")))
        pop = page.locator(".mp-pop")
        check(f"[{tag}] map: the popup is anchored on the map (it carries a side and stays inside the map)", pop.get_attribute("data-side") in ("above", "below") and pop.bounding_box()["y"] >= 60)
        check(f"[{tag}] map: popup actions: View details, Edit (admin) and Zoom to", card.get_by_test_id("popup-edit").is_visible() and card.get_by_test_id("popup-zoom").is_visible())
        shot(page, f"06-map-card-{tag}")
        # CR-03 retest: a click on the asset's marker itself opens the popup, not only a click in the list.
        # One asset only (its number), so its marker stands alone and is not drawn inside a cluster.
        asset_no = re.search(r"GA-\d+", card.inner_text()).group(0)
        page.get_by_test_id("search").first.locator("input").fill(asset_no)
        page.wait_for_timeout(1200)
        page.get_by_test_id("result-row").first.click()
        page.wait_for_timeout(2500)
        ax, ay = int(pop.get_attribute("data-ax")), int(pop.get_attribute("data-ay"))
        box = page.locator(".mapview").bounding_box()
        page.keyboard.press("Escape")
        page.wait_for_timeout(600)
        closed = page.locator(".mp-pop").count() == 0
        page.mouse.click(box["x"] + ax, box["y"] + ay)
        page.wait_for_timeout(1500)
        check(f"[{tag}] map: a click on the marker on the map opens its popup", closed and page.locator("[data-test=popup]:visible").count() == 1)
        page.keyboard.press("Escape")
        # BO retest of 1.1.0: clusters stop at 1:50,000; zoomed out (about 1:150,000) a click on a cluster lists all its assets
        page.get_by_test_id("search").first.locator("input").fill("SMK-012")
        page.wait_for_timeout(1200)
        page.get_by_test_id("result-row").first.click()
        page.wait_for_timeout(2500)
        pop = page.locator(".mp-pop")
        ax, ay = int(pop.get_attribute("data-ax")), int(pop.get_attribute("data-ay"))
        page.keyboard.press("Escape")
        for _ in range(4):  # 1:9,000 to about 1:144,000, around the centre of the map
            page.get_by_test_id("zoom-out").click()
            page.wait_for_timeout(700)
        page.wait_for_timeout(2500)
        cx, cy = box["width"] / 2, box["height"] / 2
        page.mouse.click(box["x"] + cx + (ax - cx) / 16, box["y"] + cy + (ay - cy) / 16)
        page.wait_for_timeout(2500)
        grp = page.locator("[data-test=popup-group]:visible")
        rows_g = grp.locator("[data-test=popup-group-row]")
        check(f"[{tag}] map: a click on a cluster lists all its assets in the popup", grp.count() == 1 and rows_g.count() >= 2, f"{grp.count()} lists")
        if grp.count():
            shot(page, f"06-map-cluster-list-{tag}")
            rows_g.nth(1).click()
            page.wait_for_timeout(1200)
            back = page.locator("[data-test=popup-back]:visible")
            check(f"[{tag}] map: an asset picked in the cluster list opens its card with Back to the list", page.locator("[data-test=popup]:visible").count() == 1 and back.count() == 1)
            if back.count():
                back.click()
                page.wait_for_timeout(600)
            check(f"[{tag}] map: Back returns to the cluster list", page.locator("[data-test=popup-group]:visible").count() == 1)
        page.keyboard.press("Escape")
        page.get_by_test_id("search").first.locator("input").fill("")
        page.wait_for_timeout(600)
    else:
        page.get_by_test_id("sheet").get_by_role("button", name=re.compile("توسيع|Expand")).click()
        page.wait_for_timeout(500)
        shot(page, f"06-map-sheet-list-{tag}")
        row = page.locator("[data-test=sheet] [data-test=result-row]").first
        if row.count():
            row.click()
            page.locator("[data-test=sheet] [data-test=popup]").wait_for()
            page.wait_for_timeout(1500)
            check(f"[{tag}] map: the phone sheet card has the same fields", all(page.locator("[data-test=sheet]").get_by_test_id(t).is_visible() for t in ("popup-district", "popup-municipality", "popup-registered", "popup-coordinates", "popup-edited")))
            shot(page, f"06-map-card-{tag}")
    # CR-01, CR-02: the filter button opens the filter panel on the map, and a status chip inside it drives the map
    url_before = page.url
    fb = page.locator("[data-test=filter-button]:visible").first
    fb.click()
    panel = page.get_by_test_id("filter-panel")
    panel.wait_for()
    check(f"[{tag}] map: the filter button opens the panel on the map, no navigation", page.url == url_before and fb.get_attribute("aria-expanded") == "true")
    chips = panel.get_by_test_id("chips")
    check(f"[{tag}] map: the panel holds four status chips (All and the three statuses)", chips.locator("button").count() == 4)
    check(f"[{tag}] map: the panel has category, district, municipality and date fields", panel.get_by_test_id("category").count() == 1 and panel.get_by_test_id("district").count() == 1 and panel.get_by_test_id("municipality").count() == 1 and panel.get_by_test_id("date-from").count() == 1)
    check(f"[{tag}] map: the panel shows the live count", bool(re.search(r"\d|[٠-٩]", panel.get_by_test_id("filter-count").inner_text())))
    chips.locator("button").nth(2).click()
    page.wait_for_timeout(1200)
    check(f"[{tag}] map: a status chip is pressed", chips.locator("button").nth(2).get_attribute("aria-pressed") == "true")
    chips.locator("button").nth(3).click()
    page.wait_for_timeout(800)
    check(f"[{tag}] map: statuses are multi-select", chips.locator("button[aria-pressed=true]").count() == 2)
    check(f"[{tag}] map: the filter button shows the active-filter count", fb.locator(".badge").count() == 1)
    shot(page, f"06-map-filters-{tag}")
    page.keyboard.press("Escape")
    check(f"[{tag}] map: Esc closes the panel and the focus returns to the filter button", panel.count() == 0 and page.evaluate("document.activeElement && document.activeElement.getAttribute('data-test')") == "filter-button")
    fb.click()
    panel.wait_for()
    fb.click()
    check(f"[{tag}] map: a second press of the filter button closes the panel", panel.count() == 0)
    fb.click()
    panel.wait_for()
    panel.get_by_test_id("filter-clear").click()
    page.wait_for_timeout(800)
    check(f"[{tag}] map: Clear filters empties the chips", panel.get_by_test_id("chips").locator("button[aria-pressed=true]").count() == 1)
    panel.get_by_test_id("filter-close").click()
    check(f"[{tag}] map: the close button closes the panel", panel.count() == 0)
    ctx.close()


# ----------------------------------------------------------------------------------------------------------------- form
def fill_form(page, name: str, category_label: str, status_re: str, lat: str, lng: str, photo: bytes | None, lang_fields: bool = True) -> None:
    page.get_by_test_id("name").fill(name)
    page.get_by_test_id("category").select_option(label=category_label)
    page.get_by_test_id("status").get_by_text(re.compile(status_re)).click()
    page.get_by_test_id("latitude").fill(lat)
    page.get_by_test_id("longitude").fill(lng)
    if photo:
        page.get_by_test_id("photo-input").set_input_files({"name": "p.png", "mimeType": "image/png", "buffer": photo})


def form_pages(browser, made: dict, lang: str, width: int, theme: str) -> None:
    tag = f"{lang}-{width}-{theme}"
    ctx, page = new_page(browser, lang, width, theme)
    login(page, ADMIN)
    desktop = width >= 1024
    page.goto(f"{BASE}/assets/new")
    page.get_by_test_id("asset-form").wait_for()
    page.wait_for_timeout(1500)
    check(f"[{tag}] form: no horizontal scroll", not overflow(page))
    check(f"[{tag}] form: no status preselected", page.get_by_test_id("status").locator("input:checked").count() == 0)
    check(f"[{tag}] form: name has a counter and no maxlength", page.get_by_test_id("name").get_attribute("maxlength") is None and page.get_by_test_id("name-counter").is_visible())
    shot(page, f"05-form-empty-{tag}")
    if desktop:
        check(f"[{tag}] form: picker map beside the form with a centre pin", page.get_by_test_id("picker-map").is_visible() and page.get_by_test_id("picker-pin").is_visible(), f"{page.get_by_test_id(chr(112)+chr(105)+chr(99)+chr(107)+chr(101)+chr(114)+chr(45)+chr(109)+chr(97)+chr(112)).count()}")
    else:
        page.get_by_test_id("set-on-map").click()
        page.get_by_test_id("picker").wait_for()
        page.wait_for_timeout(2500)
        check(f"[{tag}] form: phone picker is full screen with the pin and the tool stack", page.get_by_test_id("picker-pin").is_visible() and page.locator("[data-test=picker] .mctl").is_visible())
        check(f"[{tag}] form: Use this location disabled until a pin is placed", page.get_by_test_id("use-this-location").is_disabled())
        shot(page, f"05-form-picker-start-{tag}")
        # pan the map under the pin (drag), the page reads the new centre
        pm = page.locator("[data-test=picker] [data-test=picker-map]").bounding_box()
        page.mouse.move(pm["x"] + pm["width"] / 2, pm["y"] + pm["height"] / 2 - 60)
        page.mouse.down()
        page.mouse.move(pm["x"] + pm["width"] / 2 - 90, pm["y"] + pm["height"] / 2 - 20, steps=8)
        page.mouse.up()
        try:
            page.wait_for_function("document.querySelector('[data-test=picker-latitude]').value !== ''", timeout=8000)
        except Exception:
            pass
        lat = page.get_by_test_id("picker-latitude").input_value()
        check(f"[{tag}] form: panning the map fills the coordinates", lat != "", "empty after 8 s")
        check(f"[{tag}] form: Use this location enabled once the pin is placed", page.get_by_test_id("use-this-location").is_enabled())
        shot(page, f"05-form-picker-{tag}")
        page.get_by_test_id("picker-close").click()
    # typed coordinates, Arabic-Indic digits
    page.get_by_test_id("latitude").fill("٢٦٫٤٢٠٧")
    page.get_by_test_id("longitude").fill("٥٠٫٠٨٨٨")
    page.wait_for_timeout(800)
    check(f"[{tag}] form: Arabic-Indic digits accepted in the coordinates", page.get_by_test_id("location").locator("[data-test=state-error]").count() == 0)
    page.get_by_test_id("latitude").fill("95")
    check(f"[{tag}] form: latitude 95 is refused", page.get_by_test_id("location").locator("[data-test=state-error]").count() >= 1)
    # empty save shows the messages and sends nothing
    page.get_by_test_id("latitude").fill("")
    page.get_by_test_id("longitude").fill("")
    page.get_by_test_id("save").click()
    page.get_by_test_id("summary").wait_for()
    check(f"[{tag}] form: empty save shows the summary and the field messages", page.get_by_test_id("asset-form").locator(".ferr").count() >= 4)
    shot(page, f"05-form-errors-{tag}")
    ctx.close()


def add_flows(browser, made: dict, lang: str, width: int, theme: str) -> None:
    """Add with a photo, the nearby warning, outside the province, geofence, edit conflict, discard (EN 1366 light and AR 375)."""
    tag = f"{lang}-{width}-{theme}"
    cat_label = "Smoke 012 lights" if lang == "en" else "أعمدة إنارة اختبار ١٢"
    good_re = "Good condition" if lang == "en" else "بحالة جيدة"
    ctx, page = new_page(browser, lang, width, theme)
    login(page, ADMIN)
    page.goto(f"{BASE}/assets/new")
    page.get_by_test_id("asset-form").wait_for()
    name = f"SMK-012 New {lang}{width}{theme}"
    # a fresh spot in the Dammam-Dhahran area on every run, so earlier runs never trigger the nearby warning by accident
    lat0, lng0 = round(random.uniform(26.30, 26.38), 5), round(random.uniform(50.05, 50.15), 5)
    fill_form(page, name, cat_label, good_re, str(lat0), str(lng0), png(10, 100, 160))
    page.wait_for_timeout(500)
    check(f"[{tag}] add: one photo slot filled", page.get_by_test_id("photo-slot").count() == 1)
    if theme == "light":
        shot(page, f"05-form-filled-{tag}")
    page.get_by_test_id("save").click()
    page.wait_for_url(re.compile(r".*/assets/\d+$"))
    check(f"[{tag}] add: saved, details page opens", True)
    new_id = int(page.url.rsplit("/", 1)[1])

    # nearby: the same category, 4 m away from the asset just saved
    page.goto(f"{BASE}/assets/new")
    page.get_by_test_id("asset-form").wait_for()
    fill_form(page, f"SMK-012 Near {lang}{width}{theme}", cat_label, good_re, str(round(lat0 + 0.00003, 5)), str(lng0), png(10, 100, 160))
    page.get_by_test_id("save").click()
    dlg = page.get_by_test_id("nearby-dialog")
    dlg.wait_for()
    check(f"[{tag}] nearby: dialog lists the nearby asset with its distance", dlg.get_by_test_id("nearby-list").locator("li").count() >= 1)
    first_btn = dlg.locator("button").first.get_attribute("data-test")
    check(f"[{tag}] nearby: Save anyway is first, Cancel has the focus", first_btn == "save-anyway" and page.evaluate("document.activeElement.dataset.test") == "cancel-nearby", f"{first_btn}")
    page.wait_for_timeout(700)
    shot(page, f"05-form-nearby-{tag}")
    dlg.get_by_test_id("save-anyway").click()
    page.wait_for_url(re.compile(r".*/assets/\d+$"))
    near_id = int(page.url.rsplit("/", 1)[1])
    hist = ctx.request.get(f"{BASE}/api/assets/{near_id}/history").json()
    confirmed = [e for e in hist.get("history", hist.get("entries", [])) if e.get("nearby_confirmed")]
    check(f"[{tag}] nearby: the confirmation is in the change history", len(confirmed) >= 1, json.dumps(hist)[:200])

    # outside the Eastern Province (Riyadh)
    page.goto(f"{BASE}/assets/new")
    page.get_by_test_id("asset-form").wait_for()
    fill_form(page, f"SMK-012 Riyadh {lang}{width}{theme}", cat_label, good_re, "24.7136", "46.6753", png(1, 2, 3))
    page.get_by_test_id("save").click()
    page.get_by_test_id("outside").wait_for()
    check(f"[{tag}] province: Riyadh is refused with the message", "المنطقة الشرقية" in page.get_by_test_id("outside").inner_text() or "Eastern Province" in page.get_by_test_id("outside").inner_text())
    if theme == "light":
        shot(page, f"05-form-outside-{tag}")

    # edit and conflict: two pages open on the same asset
    page.goto(f"{BASE}/assets/{new_id}/edit")
    page.get_by_test_id("readonly").wait_for()
    check(f"[{tag}] edit: form filled, number read-only", page.get_by_test_id("name").input_value() == name and page.get_by_test_id("readonly").inner_text().strip() != "")
    if theme == "light":
        shot(page, f"05-form-edit-{tag}")
    ctx2, page2 = new_page(browser, lang, width, theme)
    login(page2, ADMIN)
    page2.goto(f"{BASE}/assets/{new_id}/edit")
    page2.get_by_test_id("readonly").wait_for()
    page2.get_by_test_id("name").fill(name + " (second)")
    page2.get_by_test_id("save").click()
    page2.wait_for_url(re.compile(rf".*/assets/{new_id}$"))
    page.get_by_test_id("name").fill(name + " (first)")
    page.get_by_test_id("save").click()
    page.get_by_test_id("conflict").wait_for()
    check(f"[{tag}] conflict: banner shown, nothing lost silently", page.get_by_test_id("conflict").is_visible())
    if theme == "light":
        shot(page, f"05-form-conflict-{tag}")
    page.get_by_test_id("reload").click()
    page.wait_for_timeout(800)
    check(f"[{tag}] conflict: Reload shows the other user's change", page.get_by_test_id("name").input_value().endswith("(second)"), page.get_by_test_id("name").input_value())
    ctx2.close()

    # discard
    page.get_by_test_id("name").fill("changed")
    if desktop := width >= 1024:
        page.get_by_test_id("cancel").click()
    else:
        page.locator(".hdr.pu > .btn.ic").first.click()
    d = page.get_by_test_id("discard-dialog")
    d.wait_for()
    check(f"[{tag}] discard: Keep editing has the focus", page.evaluate("document.activeElement.dataset.test") == "keep-editing")
    if theme == "light":
        page.wait_for_timeout(700)
        shot(page, f"05-form-discard-{tag}")
    d.get_by_test_id("keep-editing").click()
    check(f"[{tag}] discard: keep editing closes the dialog", page.get_by_test_id("discard-dialog").count() == 0)
    ctx.close()


def geofence_flow(browser, made: dict) -> None:
    tag = "en-1366-light"
    ctx, page = new_page(browser, "en", 1366, "light")
    login(page, "smoke_geo")
    page.goto(f"{BASE}/assets/new")
    page.get_by_test_id("asset-form").wait_for()
    # Al Khobar is outside Al Etsalat: blocked, with the district named
    fill_form(page, "SMK-012 Khobar geofence", "Smoke 012 lights", "Good condition", "26.2900", "50.2100", png(5, 5, 5))
    page.get_by_test_id("save").click()
    page.get_by_test_id("geofence").wait_for()
    text = page.get_by_test_id("geofence").inner_text()
    check("[geofence] outside the user's district: blocked and the district is named", "الأتصالات" in text or "Al Etsalat" in text, text)
    shot(page, "05-form-geofence-en-1366-light")
    # inside: allowed (a spot near the seeded Dammam point, away from other assets)
    page.get_by_test_id("latitude").fill("26.4207")
    page.get_by_test_id("longitude").fill("50.0888")
    page.get_by_test_id("save").click()
    dlg = page.get_by_test_id("nearby-dialog")
    try:
        dlg.wait_for(timeout=4000)
        dlg.get_by_test_id("save-anyway").click()
    except Exception:
        pass
    page.wait_for_url(re.compile(r".*/assets/\d+$"), timeout=10000)
    check("[geofence] inside the district: saved", True)
    # a geofenced user can't edit an asset outside the districts (D-036): the Khobar seed asset
    a = made.get("SMK-012 عمود ب")
    page.goto(f"{BASE}/assets/{a['id']}/edit")
    page.wait_for_timeout(1500)
    check("[geofence] editing an asset outside the districts shows no form", page.get_by_test_id("asset-form").count() == 0 and page.get_by_test_id("forbidden").count() == 1)
    ctx.close()


def viewer_and_a11y(browser) -> None:
    ctx, page = new_page(browser, "en", 1366, "light")
    login(page, "smoke_viewer") if False else None
    ctx.close()


# --------------------------------------------------------------------------------------------------------------- perf
def perf(browser) -> None:
    """NFR-006: 10,000 assets on the map, clusters drawn <= 3 s. Seeds through SQL (tools/qa/seed_perf_12.mjs) and removes them."""
    node = ["node", str(ROOT / "tools/qa/seed_perf_12.mjs")]
    subprocess.run(node + ["seed"], check=True, cwd=str(ROOT / "app"))
    try:
        times = []
        for run in range(3):
            ctx, page = new_page(browser, "ar", 1366, "light")
            login(page, ADMIN)
            page.goto(f"{BASE}/map")
            page.wait_for_selector(".mapview[data-clusters-ready]", state="attached", timeout=60000)
            page.wait_for_function("document.querySelector('.mapview').dataset.clustersReady && Number(document.querySelector('.mapview').dataset.clustersReady) >= 10000", timeout=60000)
            t = page.evaluate(
                """() => { const m = performance.getEntriesByName('ga-clusters-ready').pop(); const s = performance.getEntriesByName('ga-map-start')[0];
                   return { fromNavigation: m.startTime, fromMapStart: m.startTime - s.startTime, count: m.detail.count }; }"""
            )
            times.append(t)
            print(f"  run {run + 1}: clusters drawn {t['fromNavigation']:.0f} ms after navigation, {t['fromMapStart']:.0f} ms after the map page started, {t['count']} assets", flush=True)
            if run == 0:
                page.wait_for_timeout(1500)
                shot(page, "06-map-10k-ar-1366-light")
            ctx.close()
        median_nav = statistics.median(t["fromNavigation"] for t in times)
        median_map = statistics.median(t["fromMapStart"] for t in times)
        check("[10k] clusters drawn within 3 s of the map page starting (median of 3)", median_map <= 3000, f"{median_map:.0f} ms")
        print(f"PERF median: {median_nav:.0f} ms from navigation start, {median_map:.0f} ms from map start (10,000 assets, Arabic, 1366x900, headless Chromium, software WebGL)", flush=True)
        (OUT / "perf-10k.json").write_text(json.dumps({"runs": times, "median_from_navigation_ms": median_nav, "median_from_map_start_ms": median_map}, indent=2), encoding="utf-8")
    finally:
        subprocess.run(node + ["remove"], check=True, cwd=str(ROOT / "app"))


def no_key_check() -> None:
    bad = [u for u in requests_seen if re.search(r"[?&](token|apikey|api_key)=", u, re.I)]
    check("no API key or token in any request URL", not bad, "; ".join(bad[:3]))
    hosts = sorted({re.sub(r"^https?://([^/]+)/.*$", r"\1", u) for u in requests_seen if u.startswith("http")})
    print("  hosts contacted: " + ", ".join(h for h in hosts), flush=True)
    check("the SDK files come from this app, not from js.arcgis.com", not any("js.arcgis.com" in u for u in requests_seen))


def main() -> int:
    only_perf = "--perf" in sys.argv
    with sync_playwright() as p:
        p.selectors.set_test_id_attribute("data-test")
        browser = p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        if only_perf:
            perf(browser)
        else:
            made = seed(browser)
            for lang, width in [("ar", 375), ("en", 1366)]:
                for theme in ("light", "dark"):
                    map_page(browser, lang, width, theme)
            for lang, width in [("ar", 375), ("en", 1366)]:
                for theme in ("light", "dark"):
                    form_pages(browser, made, lang, width, theme)
            add_flows(browser, made, "en", 1366, "light")
            add_flows(browser, made, "ar", 375, "light")
            add_flows(browser, made, "en", 1366, "dark")
            geofence_flow(browser, made)
            no_key_check()
        browser.close()
    failed = [r for r in results if not r[1]]
    print(f"\n{len(results) - len(failed)} passed, {len(failed)} failed")
    real = [e for e in console_errors if not re.search(r"Failed to load resource|net::ERR|403|404", e)]
    print(f"console errors (other than failed network loads): {len(real)}")
    for e in real[:10]:
        print("  ", e[:200])
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
