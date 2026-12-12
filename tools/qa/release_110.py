"""TASK-027: release 1.1.0 test run (CR-01 to CR-06, DEF-005) against the running dev servers.

Web on http://localhost:5173 (Vite, proxy to the API on 3100). Runs TC-471 to TC-517 from
docs/05-testing/test-cases.md (section "Release 1.1.0"), prints PASS / FAIL / PARTIAL / NOT RUN per case,
and writes evidence to docs/05-testing/evidence/p05/release-110/ (screenshots named TC-4xx-<lang>-<width>[-dark].png,
the run log release-110-run.log and release-110-results.json).

Creates only QA110 / qa110_ data (categories, users, assets, one soft-deleted test asset). Nothing else is edited.
Credentials come from the git-ignored app/.env (through tools/qa/smoke_012.py) and are never printed.

Run from the repo root:  PYTHONIOENCODING=utf-8 .venv/Scripts/python.exe tools/qa/release_110.py
"""
import json
import pathlib
import re
import sys
import time
import urllib.parse
from contextlib import contextmanager

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import smoke_012 as S  # reuse: BASE, ADMIN, PASSWORD, login(), multipart(), png(), post(), map_ready(), overflow()

from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
EVID = ROOT / "docs/05-testing/evidence/p05/release-110"
EVID.mkdir(parents=True, exist_ok=True)
BASE = S.BASE
PW = S.PASSWORD
ADMIN = S.ADMIN

CAT_EN = "QA110 Lights"
CAT_AR = "QA110 أعمدة إنارة"
GEO_DISTRICT_EN = "Al Etsalat"
VARIANTS = [("ar", 375, "light"), ("ar", 1366, "dark"), ("en", 1366, "light")]
AR_DIG = str.maketrans("٠١٢٣٤٥٦٧٨٩٫٬", "0123456789.,")
ERRS = []  # (tc, text) console and page errors of the pages visited
OPEN_CTX = []
LINES = []
RES = {}
IDS = {}


# ------------------------------------------------------------------------------------------------ logging and verdicts
def log(msg):
    print(msg, flush=True)
    LINES.append(msg)


def case(tid, title, trace, pri, variants):
    RES[tid] = dict(title=title, trace=trace, pri=pri, variants=variants, checks=[], notes=[], forced=None)
    log(f"== {tid} {title}")


def check(tid, name, ok, detail=""):
    ok = bool(ok)
    RES[tid]["checks"].append((name, ok, str(detail)))
    log(f"   {'PASS' if ok else 'FAIL'} {name}" + (f"  [{str(detail)[:240]}]" if (detail and not ok) else ""))


def note(tid, text):
    RES[tid]["notes"].append(text)
    log(f"   NOTE {text}")


def force(tid, status, reason):
    RES[tid]["forced"] = (status, reason)
    log(f"   {status} {reason}")


def verdict(tid):
    r = RES[tid]
    if r["forced"]:
        return r["forced"]
    bad = [n for n, ok, _ in r["checks"] if not ok]
    if bad:
        return "FAIL", "failed: " + "; ".join(bad)
    if r["notes"]:
        return "PARTIAL", " ".join(r["notes"])
    return "PASS", ""


# ------------------------------------------------------------------------------------------------ page helpers
def V(page, tid_):
    return page.locator(f'[data-test="{tid_}"]:visible')


def cnt(page, tid_):
    return V(page, tid_).count()


def txt(page, tid_):
    loc = V(page, tid_)
    return loc.first.inner_text() if loc.count() else ""


def box(page, tid_):
    loc = V(page, tid_)
    return loc.first.bounding_box() if loc.count() else None


def digits(s):
    m = re.search(r"\d+", (s or "").translate(AR_DIG))
    return int(m.group()) if m else None


def norm(s):
    return (s or "").translate(AR_DIG)


def vn(lang, w, th):
    return f"{lang.upper()} {w}{' dark' if th == 'dark' else ''}"


def wait(page, ms=400):
    page.wait_for_timeout(ms)


def snap(page, tid_, lang, w, th="light", tag=""):
    name = f"{tid_}-{lang}-{w}" + ("-dark" if th == "dark" else "") + (f"-{tag}" if tag else "") + ".png"
    page.screenshot(path=str(EVID / name))


def focus_is(page, tid_):
    return page.evaluate("(document.activeElement && document.activeElement.getAttribute('data-test')) || ''") == tid_


def onerr(tc, m):
    url = (m.location or {}).get("url", "") if hasattr(m, "location") else ""
    text = m.text
    if tc == "TC-497" and "/api/auth/login" in url and "401" in text:
        return  # the wrong password in TC-497 is answered 401 by design; the case checks the message
    # the login page asks /api/auth/me before a login (401 by design); a 403 on /api/dashboard is the expected deny
    if "/api/auth/me" in url and "401" in text:
        return
    ERRS.append((tc, f"{text} @{url}"))


@contextmanager
def page_for(browser, tc, lang, w, th="light"):
    height = 780 if w < 600 else 900
    ctx = browser.new_context(viewport={"width": w, "height": height}, locale="ar-SA" if lang == "ar" else "en-GB")
    ctx.add_init_script(f"if(!localStorage.getItem('ga-lang')){{localStorage.setItem('ga-lang','{lang}');localStorage.setItem('ga-theme','{th}');}}")
    page = ctx.new_page()
    page.on("console", lambda m: m.type == "error" and onerr(tc, m))
    page.on("pageerror", lambda e: ERRS.append((tc, f"pageerror {e}")))
    try:
        yield page
    finally:
        ctx.close()


def end_case(tid_):
    errs = [e for t, e in ERRS if t == tid_]
    check(tid_, "no console or page errors on the pages visited", not errs, " | ".join(errs))


def map_open(page, lang, w, th, user=ADMIN):
    S.login(page, user)
    page.goto(BASE + "/map")
    S.map_ready(page)
    wait(page, 300)


def open_panel(page):
    btn = V(page, "filter-button").first
    if btn.get_attribute("aria-expanded") != "true":
        btn.click()
        wait(page, 400)
    return btn


def chip(page, key):
    return page.locator(f'[data-test="filter-panel"] [data-chip="{key}"]:visible').first


def open_asset(page, name):
    V(page, "search").locator("input").first.fill(name)
    wait(page, 700)
    if V(page, "result-row").count() == 0 and page.locator(".mp-grab:visible").count():
        page.locator(".mp-grab:visible").first.click()  # phone: the sheet is collapsed, expand it
        wait(page, 600)
    row = V(page, "result-row").filter(has_text=name).first
    row.wait_for(state="visible", timeout=10000)
    row.click()
    V(page, "popup").first.wait_for(state="visible", timeout=10000)
    wait(page, 700)


def zoom_in(page, n):
    for _ in range(n):
        V(page, "zoom-in").first.click()
        wait(page, 350)
    wait(page, 1800)


def map_target(page):
    """Screen point of the view centre. Measured on the build: the view centre is the map's geometric centre, also on a phone."""
    mb = box(page, "map")
    return mb["x"] + mb["width"] / 2, mb["y"] + mb["height"] / 2


def popup_fields(page, tc, lang, w, th, name, status_word, cat_word):
    check(tc, f"{vn(lang, w, th)}: popup open for {name}", cnt(page, "popup") == 1)
    check(tc, f"{vn(lang, w, th)}: photo thumbnail shown", cnt(page, "popup-photo") == 1 and bool(V(page, "popup-photo").locator("img").first.get_attribute("src")))
    check(tc, f"{vn(lang, w, th)}: asset number (GA-) and name shown", "GA-" in txt(page, "popup") and name in txt(page, "popup-name"), txt(page, "popup-name"))
    check(tc, f"{vn(lang, w, th)}: status with its label", status_word in txt(page, "popup"), status_word)
    check(tc, f"{vn(lang, w, th)}: category shown", cat_word in txt(page, "popup"), cat_word)
    check(tc, f"{vn(lang, w, th)}: district and municipality shown", txt(page, "popup-district").strip() != "" and txt(page, "popup-municipality").strip() != "", txt(page, "popup-district") + " / " + txt(page, "popup-municipality"))
    reg = norm(txt(page, "popup-registered"))
    check(tc, f"{vn(lang, w, th)}: registration date in Hijri (1448) and Gregorian (2026)", "1448" in reg and "2026" in reg, txt(page, "popup-registered"))
    coords = norm(txt(page, "popup-coordinates"))
    check(tc, f"{vn(lang, w, th)}: coordinates 26.4207, 50.0888", "26.4207" in coords and "50.0888" in coords, txt(page, "popup-coordinates"))
    check(tc, f"{vn(lang, w, th)}: last edited by and when", txt(page, "popup-edited").strip() != "", txt(page, "popup-edited"))
    check(tc, f"{vn(lang, w, th)}: actions View details and Zoom to asset", cnt(page, "view-details") == 1 and cnt(page, "popup-zoom") == 1)


# ------------------------------------------------------------------------------------------------ setup (QA110 data)
def ensure_setup(browser):
    with page_for(browser, "SETUP", "en", 1366) as page:
        S.login(page, ADMIN)
        ctx = page.request
        cats = ctx.get(f"{BASE}/api/categories").json()["categories"]
        cat = next((c for c in cats if c["name_en"] == CAT_EN), None)
        if cat is None:
            r = ctx.post(f"{BASE}/api/categories", headers={"Origin": BASE}, data={"name_ar": CAT_AR, "name_en": CAT_EN, "nearby_distance_m": 10})
            log(f"setup: category {CAT_EN} -> {r.status}")
            cat_id = r.json()["category"]["id"]
        else:
            cat_id = cat["id"]
        IDS["cat"] = cat_id
        dist = next(d for d in ctx.get(f"{BASE}/api/boundaries?layer=district").json()["boundaries"] if d["name_en"] == GEO_DISTRICT_EN)
        users = {u["username"] for u in ctx.get(f"{BASE}/api/users").json()["users"]}
        plan_users = [
            ("qa110_geo", "QA110 Geofenced Data Entry", "data_entry", True, [dist["id"]]),
            ("qa110_de", "QA110 Data Entry", "data_entry", False, []),
            ("qa110_viewer", "QA110 Viewer", "viewer", False, []),
        ]
        for uname, full, role, geo, districts in plan_users:
            if uname in users:
                continue
            r = ctx.post(f"{BASE}/api/users", headers={"Origin": BASE}, data={"username": uname, "full_name": full, "password": PW, "role": role, "geofence_on": geo, "districts": districts})
            log(f"setup: user {uname} -> {r.status}")
        existing = {a["name"]: a for a in ctx.get(f"{BASE}/api/assets?q=QA110&page=1").json()["assets"]}
        plan = [
            ("dammam", "QA110 Lamp Dammam", "good", 26.4207, 50.0888),
            ("khobar", "QA110 Lamp Khobar", "maint", 26.2794, 50.2083),
            ("stack1", "QA110 Stack 1", "out", 26.2, 49.6),
            ("stack2", "QA110 Stack 2", "out", 26.2, 49.6),
            ("stack3", "QA110 Stack 3", "out", 26.2, 49.6),
            ("solo", "QA110 Solo", "good", 26.203, 49.6),
            ("tag", "QA110 Tag <b>bold</b>", "good", 26.43, 50.10),
            ("deleted", "QA110 Deleted", "good", 26.3, 50.0),
        ]
        for key, name, status, lat, lng in plan:
            if name in existing:
                IDS[key] = existing[name]["id"]
                continue
            body, ctype = S.multipart({"name": name, "category_id": cat_id, "status": status, "latitude": lat, "longitude": lng, "confirm_nearby": "true"}, [S.png(70, 110, 90)])
            r = ctx.post(f"{BASE}/api/assets", headers={"Origin": BASE, "Content-Type": ctype}, data=body)
            log(f"setup: asset {name} -> {r.status} {'' if r.status == 201 else r.text()[:160]}")
            if r.status == 201:
                IDS[key] = r.json()["asset"]["id"]
        if "deleted" in IDS:
            r = ctx.delete(f"{BASE}/api/assets/{IDS['deleted']}", headers={"Origin": BASE})
            log(f"setup: soft-delete QA110 Deleted (id {IDS['deleted']}) -> {r.status}")
        log(f"setup ids: {json.dumps(IDS)}")


# ------------------------------------------------------------------------------------------------ CR-01 / CR-02 filters
def tc471(b):
    t = "TC-471"
    case(t, "Filter button opens a filter panel on the map (no navigation to the list)", "CR-01; US-026; FR-058 (provisional ID, TASK-025)", "P1", "AR 375, AR 1366 dark, EN 1366")
    for lang, w, th in VARIANTS:
        with page_for(b, t, lang, w, th) as page:
            map_open(page, lang, w, th)
            btn = V(page, "filter-button").first
            check(t, f"{vn(lang, w, th)}: filter button is a button with aria-expanded=false", btn.evaluate("e => e.tagName") == "BUTTON" and btn.get_attribute("aria-expanded") == "false")
            btn.click()
            wait(page, 500)
            check(t, f"{vn(lang, w, th)}: click opens filter-panel and stays on /map", cnt(page, "filter-panel") == 1 and page.url.rstrip("/").endswith("/map") and btn.get_attribute("aria-expanded") == "true", page.url)
            snap(page, t, lang, w, th)
    end_case(t)


def tc472(b):
    t = "TC-472"
    case(t, "Second press, Esc and the close button close the panel; focus returns to the button", "CR-01; FR-058 (provisional)", "P1", "EN 1366, AR 375")
    for lang, w, th in [("en", 1366, "light"), ("ar", 375, "light")]:
        with page_for(b, t, lang, w, th) as page:
            map_open(page, lang, w, th)
            btn = V(page, "filter-button").first
            btn.click(); wait(page); btn.click(); wait(page)
            check(t, f"{vn(lang, w, th)}: second press closes the panel", cnt(page, "filter-panel") == 0 and btn.get_attribute("aria-expanded") == "false")
            btn.click(); wait(page); page.keyboard.press("Escape"); wait(page)
            check(t, f"{vn(lang, w, th)}: Esc closes the panel", cnt(page, "filter-panel") == 0)
            check(t, f"{vn(lang, w, th)}: focus returns to filter-button after Esc", focus_is(page, "filter-button"), page.evaluate("document.activeElement && document.activeElement.outerHTML.slice(0,120)"))
            btn.click(); wait(page); V(page, "filter-close").first.click(); wait(page)
            check(t, f"{vn(lang, w, th)}: close button closes the panel", cnt(page, "filter-panel") == 0)
            check(t, f"{vn(lang, w, th)}: focus returns to filter-button after close", focus_is(page, "filter-button"))
    end_case(t)


def tc473(b):
    t = "TC-473"
    case(t, "Filter button shows the number of active filter groups", "CR-01; FR-058 (provisional)", "P1", "EN 1366, AR 1366 dark")
    for lang, w, th in [("en", 1366, "light"), ("ar", 1366, "dark")]:
        with page_for(b, t, lang, w, th) as page:
            map_open(page, lang, w, th)
            btn = V(page, "filter-button").first
            check(t, f"{vn(lang, w, th)}: no badge when no filter is active", norm(btn.inner_text()).strip() == "", repr(btn.inner_text()))
            open_panel(page)
            chip(page, "good").click(); wait(page, 500)
            check(t, f"{vn(lang, w, th)}: badge shows 1 after one status is chosen", norm(btn.inner_text()).strip() == "1", repr(btn.inner_text()))
            V(page, "filter-clear").first.click(); wait(page, 500)
            check(t, f"{vn(lang, w, th)}: Clear filters removes the badge", norm(btn.inner_text()).strip() == "", repr(btn.inner_text()))
            snap(page, t, lang, w, th)
    end_case(t)


def tc474(b):
    t = "TC-474"
    case(t, "Live count in the filter panel equals the number of assets the filters select", "CR-01; US-026; FR-058 (provisional)", "P1", "EN 1366, AR 375")
    for lang, w, th in [("en", 1366, "light"), ("ar", 375, "light")]:
        with page_for(b, t, lang, w, th) as page:
            map_open(page, lang, w, th)
            open_panel(page)
            chip(page, "good").click(); wait(page, 900)
            ui = digits(txt(page, "filter-count"))
            api = len(page.request.get(f"{BASE}/api/assets/map?status=good").json()["rows"])
            check(t, f"{vn(lang, w, th)}: count with Good condition = API count ({api})", ui == api, f"ui={ui} api={api} text={txt(page, 'filter-count')}")
            chip(page, "out").click(); wait(page, 900)
            ui2 = digits(txt(page, "filter-count"))
            api2 = len(page.request.get(f"{BASE}/api/assets/map?status=good,out").json()["rows"])
            check(t, f"{vn(lang, w, th)}: count with Good and Out = API count ({api2})", ui2 == api2, f"ui={ui2} api={api2}")
            snap(page, t, lang, w, th)
    end_case(t)


def tc475(b):
    t = "TC-475"
    case(t, "Status chips are only inside the filter panel", "CR-02; FR-058 (provisional); US-026", "P1", "EN 1366, AR 1366 dark")
    for lang, w, th in [("en", 1366, "light"), ("ar", 1366, "dark")]:
        with page_for(b, t, lang, w, th) as page:
            map_open(page, lang, w, th)
            check(t, f"{vn(lang, w, th)}: no status chips visible while the panel is closed", cnt(page, "chips") == 0)
            open_panel(page)
            check(t, f"{vn(lang, w, th)}: chips are inside filter-panel with All, Good, Needs maintenance, Out of service",
                  page.locator('[data-test="filter-panel"] [data-test="chips"]:visible').count() == 1 and page.locator('[data-test="filter-panel"] [data-chip]:visible').count() == 4)
            snap(page, t, lang, w, th)
    end_case(t)


def tc476(b):
    t = "TC-476"
    case(t, "Status is a multi-select; All clears the selection", "CR-02; US-026", "P1", "EN 1366")
    with page_for(b, t, "en", 1366) as page:
        map_open(page, "en", 1366, "light")
        open_panel(page)
        chip(page, "good").click(); wait(page, 300)
        p = lambda k: chip(page, k).get_attribute("aria-pressed")
        check(t, "Good is pressed after one click", p("good") == "true")
        chip(page, "out").click(); wait(page, 300)
        check(t, "Out is pressed as well, Good stays pressed (multi-select)", p("good") == "true" and p("out") == "true" and p("maint") == "false", f"{p('good')} {p('out')} {p('maint')}")
        chip(page, "all").click(); wait(page, 300)
        check(t, "All clears the selection", p("good") == "false" and p("out") == "false" and p("all") == "true", f"{p('good')} {p('out')} {p('all')}")
    end_case(t)


def tc477(b):
    t = "TC-477"
    case(t, "Filters are shared between the map and the asset list", "CR-02; US-026 AC (shared filters); FR-058 (provisional)", "P1", "EN 1366")
    with page_for(b, t, "en", 1366) as page:
        map_open(page, "en", 1366, "light")
        open_panel(page)
        chip(page, "good").click(); wait(page, 300)
        page.locator('a:visible').filter(has_text=re.compile(r"^\s*Assets\s*$")).first.click()
        page.wait_for_url("**/assets**", timeout=10000); wait(page, 1200)
        lst = V(page, "chips").locator("button").filter(has_text="Good condition").first
        check(t, "list page shows Good condition chosen on the map", lst.count() > 0 and lst.get_attribute("aria-pressed") == "true", str(lst.count()))
        V(page, "chips").locator("button").filter(has_text="Needs maintenance").first.click(); wait(page, 500)
        page.locator('a:visible').filter(has_text=re.compile(r"^\s*Map\s*$")).first.click()
        page.wait_for_url("**/map**", timeout=10000); S.map_ready(page); wait(page, 300)
        open_panel(page)
        check(t, "back on the map: only Needs maintenance chosen (the list replaced the choice)", chip(page, "maint").get_attribute("aria-pressed") == "true" and chip(page, "good").get_attribute("aria-pressed") == "false", f"good={chip(page, 'good').get_attribute('aria-pressed')} maint={chip(page, 'maint').get_attribute('aria-pressed')}")
        snap(page, t, "en", 1366)
    end_case(t)


def tc478(b):
    t = "TC-478"
    case(t, "Phone: the filter panel opens as a section above the bottom sheet", "CR-01 (phone rule, D-092)", "P1", "AR 375")
    with page_for(b, t, "ar", 375) as page:
        map_open(page, "ar", 375, "light")
        btn = V(page, "filter-button").first
        btn.click(); wait(page, 500)
        check(t, "bottom sheet hidden while the filter panel is open", cnt(page, "sheet") == 0)
        check(t, "filter panel with Clear filters visible and filter button still visible", cnt(page, "filter-panel") == 1 and cnt(page, "filter-clear") == 1 and V(page, "filter-button").count() == 1)
        pb = box(page, "filter-panel")
        check(t, "panel is full width and fits the screen height", pb is not None and pb["width"] >= 0.9 * 375 and pb["y"] + pb["height"] <= 780 + 1, str(pb))
        snap(page, t, "ar", 375)
    end_case(t)


# ------------------------------------------------------------------------------------------------ CR-03 popup
def tc479(b):
    t = "TC-479"
    case(t, "Selecting an asset opens the popup with photo, number, name, status, category, district, municipality, registration date, coordinates, last edit and actions", "CR-03; US-025; FR-028 (amended)", "P1", "EN 1366")
    with page_for(b, t, "en", 1366) as page:
        map_open(page, "en", 1366, "light")
        open_asset(page, "QA110 Lamp Dammam")
        popup_fields(page, t, "en", 1366, "light", "QA110 Lamp Dammam", "Good condition", "QA110 Lights")
        snap(page, t, "en", 1366)
    end_case(t)


def tc480(b):
    t = "TC-480"
    case(t, "Phone: the bottom sheet shows the same fields as the popup", "CR-03 (phone rule, D-092)", "P1", "AR 375")
    with page_for(b, t, "ar", 375) as page:
        map_open(page, "ar", 375, "light")
        open_asset(page, "QA110 Lamp Dammam")
        popup_fields(page, t, "ar", 375, "light", "QA110 Lamp Dammam", "بحالة جيدة", "QA110 أعمدة إنارة")
        pb = box(page, "popup")
        check(t, "AR 375: the card is a bottom sheet (lower part of the screen)", pb is not None and pb["y"] > 780 * 0.25, str(pb))
        snap(page, t, "ar", 375)
    end_case(t)


def tc481(b):
    t = "TC-481"
    case(t, "Popup fields in Arabic dark theme: Hijri and Gregorian dates, Arabic digits", "CR-03; US-048; D-025; D-026", "P1", "AR 1366 dark")
    with page_for(b, t, "ar", 1366, "dark") as page:
        map_open(page, "ar", 1366, "dark")
        open_asset(page, "QA110 Lamp Dammam")
        popup_fields(page, t, "ar", 1366, "dark", "QA110 Lamp Dammam", "بحالة جيدة", "QA110 أعمدة إنارة")
        snap(page, t, "ar", 1366, "dark")
    end_case(t)


def tc482(b):
    t = "TC-482"
    case(t, "Popup actions: View details opens the asset, Zoom to asset works, close button and Esc close the popup", "CR-03; US-025", "P2", "EN 1366")
    with page_for(b, t, "en", 1366) as page:
        map_open(page, "en", 1366, "light")
        open_asset(page, "QA110 Lamp Dammam")
        V(page, "view-details").first.click(); wait(page, 1200)
        check(t, "View details opens /assets/<id> of the asset", f"/assets/{IDS.get('dammam')}" in page.url and "QA110 Lamp Dammam" in page.content(), page.url)
        page.goto(BASE + "/map"); S.map_ready(page)
        open_asset(page, "QA110 Lamp Dammam")
        V(page, "popup-zoom").first.click(); wait(page, 1500)
        check(t, "Zoom to asset keeps the user on the map without an error", "/map" in page.url)
        snap(page, t, "en", 1366, tag="zoom")
        V(page, "popup-close").first.click(); wait(page, 400)
        check(t, "close button closes the popup", cnt(page, "popup") == 0)
        open_asset(page, "QA110 Lamp Dammam")
        page.keyboard.press("Escape"); wait(page, 500)
        check(t, "Esc closes the popup", cnt(page, "popup") == 0)
    end_case(t)


def tc483(b):
    t = "TC-483"
    case(t, "Edit in the popup is shown to the administrator and opens the edit form", "CR-03; US-023; role-permissions (Edit)", "P1", "EN 1366")
    with page_for(b, t, "en", 1366) as page:
        map_open(page, "en", 1366, "light", ADMIN)
        open_asset(page, "QA110 Lamp Dammam")
        check(t, "admin sees Edit in the popup", cnt(page, "popup-edit") == 1)
        V(page, "popup-edit").first.click(); wait(page, 1500)
        check(t, "Edit opens the edit form for the same asset", page.locator('[data-test="name"]:visible').first.input_value() == "QA110 Lamp Dammam" if cnt(page, "name") else False, page.url)
        snap(page, t, "en", 1366)
    end_case(t)


def tc484(b):
    t = "TC-484"
    case(t, "Edit in the popup for a Data Entry user: shown inside the district, hidden outside it; geofence off shows it everywhere; API blocks the outside edit", "CR-03; US-039; D-036; role-permissions", "P1", "EN 1366")
    with page_for(b, t, "en", 1366) as page:
        map_open(page, "en", 1366, "light", "qa110_geo")
        open_asset(page, "QA110 Lamp Dammam")
        check(t, "geofenced Data Entry: Edit shown for an asset inside Al Etsalat", cnt(page, "popup-edit") == 1)
        open_asset(page, "QA110 Lamp Khobar")
        check(t, "geofenced Data Entry: popup open for an asset outside the district, no Edit", cnt(page, "popup") == 1 and cnt(page, "popup-edit") == 0, txt(page, "popup-name"))
        snap(page, t, "en", 1366, tag="geo-outside")
        cur = page.request.get(f"{BASE}/api/assets/{IDS['khobar']}").json()["asset"]
        body, ctype = S.multipart({"version": cur["version"], "name": cur["name"], "category_id": IDS["cat"], "status": "maint", "latitude": 26.2794, "longitude": 50.2083, "notes": "", "confirm_nearby": "true"}, [])
        r = page.request.put(f"{BASE}/api/assets/{IDS['khobar']}", headers={"Origin": BASE, "Content-Type": ctype}, data=body)
        check(t, "API: geofenced edit of the outside asset is refused (403)", r.status == 403, f"status {r.status}")
    with page_for(b, t, "en", 1366) as page:
        map_open(page, "en", 1366, "light", "qa110_de")
        open_asset(page, "QA110 Lamp Khobar")
        check(t, "Data Entry with geofencing off: Edit shown for the same outside asset", cnt(page, "popup-edit") == 1)
    end_case(t)


def tc485(b):
    t = "TC-485"
    case(t, "Viewer: no Edit in the popup, no add-asset route, API writes return 403", "CR-03; role-permissions (Viewer); US-025", "P1", "EN 1366")
    with page_for(b, t, "en", 1366) as page:
        map_open(page, "en", 1366, "light", "qa110_viewer")
        open_asset(page, "QA110 Lamp Dammam")
        check(t, "viewer: popup shows details and View details, no Edit", cnt(page, "popup") == 1 and cnt(page, "view-details") == 1 and cnt(page, "popup-edit") == 0)
        snap(page, t, "en", 1366)
        page.goto(BASE + "/assets/new"); wait(page, 1200)
        check(t, "viewer typing /assets/new sees the forbidden page, not the form", cnt(page, "forbidden") == 1 and cnt(page, "asset-form") == 0)
        cur = page.request.get(f"{BASE}/api/assets/{IDS['dammam']}").json()["asset"]
        body, ctype = S.multipart({"version": cur["version"], "name": cur["name"], "category_id": IDS["cat"], "status": "good", "latitude": 26.4207, "longitude": 50.0888, "notes": ""}, [])
        r = page.request.put(f"{BASE}/api/assets/{IDS['dammam']}", headers={"Origin": BASE, "Content-Type": ctype}, data=body)
        check(t, "API: viewer PUT refused with 403", r.status == 403, f"status {r.status}")
        body, ctype = S.multipart({"name": "QA110 Viewer try", "category_id": IDS["cat"], "status": "good", "latitude": 26.3, "longitude": 50.0, "confirm_nearby": "true"}, [S.png(1, 2, 3)])
        r = page.request.post(f"{BASE}/api/assets", headers={"Origin": BASE, "Content-Type": ctype}, data=body)
        check(t, "API: viewer POST refused with 403", r.status == 403, f"status {r.status}")
    end_case(t)


def tc486(b):
    t = "TC-486"
    case(t, "Asset name in the popup is shown as text, never as HTML", "CR-03 (name as text); NFR-007", "P1", "EN 1366")
    with page_for(b, t, "en", 1366) as page:
        map_open(page, "en", 1366, "light")
        open_asset(page, "QA110 Tag")
        check(t, "name shows the literal characters <b>bold</b>", "<b>bold</b>" in txt(page, "popup-name"), txt(page, "popup-name"))
        check(t, "no bold element is rendered from the name (none nested inside popup-name)", V(page, "popup-name").first.locator("b").count() == 0)
        snap(page, t, "en", 1366)
    end_case(t)


def tc487(b):
    t = "TC-487"
    case(t, "Popup follows the asset when the map is panned or zoomed", "CR-03 (anchored popup)", "P2", "EN 1366")
    with page_for(b, t, "en", 1366) as page:
        map_open(page, "en", 1366, "light")
        open_asset(page, "QA110 Lamp Dammam")
        zoom_in(page, 1)
        check(t, "popup stays open after Zoom in", cnt(page, "popup") == 1)
        note(t, "Position follow after a pan is not measured by script; evidence TC-487-en-1366-zoomed.png for the Lead's visual check.")
        snap(page, t, "en", 1366, tag="zoomed")
    end_case(t)


# ------------------------------------------------------------------------------------------------ DEF-005 and CR-06
def tc488(b):
    t = "TC-488"
    case(t, "DEF-005: a click on a single asset's marker opens its popup (not the list) at 1:50,000 or closer", "DEF-005; D-093; US-025 AC (marker click)", "P1", "EN 1366, AR 375")
    for lang, w in [("en", 1366), ("ar", 375)]:
        with page_for(b, t, lang, w) as page:
            map_open(page, lang, w, "light")
            zoom_in(page, 8)
            cx, cy = map_target(page)
            page.mouse.click(cx, cy - 39)
            wait(page, 1800)
            check(t, f"{vn(lang, w, 'light')}: marker click opens the popup of QA110 Solo", cnt(page, "popup") == 1 and "QA110 Solo" in txt(page, "popup-name"), txt(page, "popup-name"))
            check(t, f"{vn(lang, w, 'light')}: no group list for a single asset", cnt(page, "popup-group") == 0)
            snap(page, t, lang, w)
    end_case(t)


def tc489(b):
    t = "TC-489"
    case(t, "Click on a cluster at about 1:150,000 lists its assets; a row opens the card; Back to the list; Esc closes", "CR-06 (D-093); FR-060 (provisional); DEF-005", "P1", "EN 1366")
    with page_for(b, t, "en", 1366) as page:
        map_open(page, "en", 1366, "light")
        zoom_in(page, 6)
        cx, cy = map_target(page)
        page.mouse.click(cx, cy)
        wait(page, 2200)
        check(t, "cluster click opens the list 'N assets at this place'", cnt(page, "popup-group") == 1 and "assets at this place" in txt(page, "popup-group"), txt(page, "popup-group")[:120])
        rows = V(page, "popup-group-row")
        names = " ".join(rows.nth(i).inner_text() for i in range(rows.count()))
        check(t, "the list has the three QA110 Stack assets and the Solo", rows.count() >= 4 and all(f"QA110 Stack {i}" in names for i in (1, 2, 3)) and "QA110 Solo" in names, f"{rows.count()} rows")
        snap(page, t, "en", 1366, tag="cluster-list")
        V(page, "popup-group-row").filter(has_text="QA110 Stack 2").first.click(); wait(page, 1200)
        check(t, "a row opens the card of that asset with Back to the list", cnt(page, "popup-name") == 1 and "QA110 Stack 2" in txt(page, "popup-name") and cnt(page, "popup-back") == 1)
        V(page, "popup-back").first.click(); wait(page, 800)
        check(t, "Back to the list returns to the list", cnt(page, "popup-group") == 1)
        page.keyboard.press("Escape"); wait(page, 600)
        check(t, "Esc closes the list", cnt(page, "popup-group") == 0 and cnt(page, "popup") == 0)
    end_case(t)


def tc490(b):
    t = "TC-490"
    case(t, "Markers drawn on top of each other (1:50,000 or closer) are listed; each row opens its card", "CR-06 (D-093); FR-060 (provisional)", "P1", "EN 1366")
    with page_for(b, t, "en", 1366) as page:
        map_open(page, "en", 1366, "light")
        zoom_in(page, 8)
        cx, cy = map_target(page)
        page.mouse.click(cx, cy)
        wait(page, 1800)
        rows = V(page, "popup-group-row")
        check(t, "three stacked assets listed under '3 assets at this place'", cnt(page, "popup-group") == 1 and rows.count() == 3 and "3 assets at this place" in txt(page, "popup-group"), f"{rows.count()} rows: {txt(page, 'popup-group')[:80]}")
        snap(page, t, "en", 1366, tag="stack-list")
        rows.nth(0).click(); wait(page, 1000)
        check(t, "row opens the card of its asset", cnt(page, "popup-name") == 1 and "QA110 Stack" in txt(page, "popup-name"), txt(page, "popup-name"))
        V(page, "popup-back").first.click(); wait(page, 700)
        check(t, "Back to the list works", cnt(page, "popup-group") == 1)
        page.keyboard.press("Escape"); wait(page, 500)
        check(t, "Esc closes the list", cnt(page, "popup-group") == 0)
    end_case(t)


def tc491(b):
    t = "TC-491"
    case(t, "Phone: the stacked-asset list and its card are shown in the bottom sheet", "CR-06 (D-093); D-092 (phone keeps the bottom sheet)", "P1", "AR 375")
    with page_for(b, t, "ar", 375) as page:
        map_open(page, "ar", 375, "light")
        zoom_in(page, 8)
        cx, cy = map_target(page)
        page.mouse.click(cx, cy)
        wait(page, 1800)
        rows = V(page, "popup-group-row")
        check(t, "AR 375: list titled '3 أصل في هذا الموقع' with 3 rows", cnt(page, "popup-group") == 1 and rows.count() == 3 and "3 أصل" in norm(txt(page, "popup-group")), txt(page, "popup-group")[:80])
        pb = box(page, "popup-group")
        check(t, "AR 375: the list is in the bottom part of the screen", pb is not None and pb["y"] > 780 * 0.25, str(pb))
        snap(page, t, "ar", 375, tag="stack-list")
        rows.nth(1).click(); wait(page, 1000)
        check(t, "AR 375: row opens the card with Back to the list", cnt(page, "popup-name") == 1 and cnt(page, "popup-back") == 1)
        V(page, "popup-back").first.click(); wait(page, 700)
        check(t, "AR 375: Back to the list returns", cnt(page, "popup-group") == 1)
    end_case(t)


def tc492(b):
    t = "TC-492"
    case(t, "No clustering at 1:50,000 or closer: each asset is its own marker", "CR-06 (D-093); FR-026 (amended)", "P1", "EN 1366")
    with page_for(b, t, "en", 1366) as page:
        map_open(page, "en", 1366, "light")
        zoom_in(page, 8)
        cx, cy = map_target(page)
        page.mouse.click(cx, cy - 39)
        wait(page, 1800)
        check(t, "at 1:50,000 or closer a lone marker 39 px from the stack opens its own card", cnt(page, "popup") == 1 and "QA110 Solo" in txt(page, "popup-name"))
        note(t, "Cluster rings are drawn on a canvas, so 'no cluster ring' is checked only by eye: evidence TC-492-en-1366.png (and TC-488 and TC-490 screenshots).")
        snap(page, t, "en", 1366)
    end_case(t)


# ------------------------------------------------------------------------------------------------ CR-04 login
def tc493(b):
    t = "TC-493"
    case(t, "Login at 1024 px and wider: split screen with the form on the start side and the image on the end side", "CR-04; FR-059 (provisional)", "P1", "AR 1366 dark, EN 1366")
    for lang, th in [("ar", "dark"), ("en", "light")]:
        with page_for(b, t, lang, 1366, th) as page:
            page.goto(BASE + "/login")
            page.wait_for_selector('[data-test="login-hero"]:visible', timeout=15000)
            hb, fb = box(page, "login-hero"), box(page, "login-form")
            W = 1366
            check(t, f"{vn(lang, 1366, th)}: image takes about 58% of the width", hb is not None and 0.5 <= hb["width"] / W <= 0.65, str(hb))
            hc = hb["x"] + hb["width"] / 2
            if lang == "ar":
                ok = hc < W / 2 and fb["x"] + fb["width"] / 2 > W / 2
            else:
                ok = hc > W / 2 and fb["x"] + fb["width"] / 2 < W / 2
            check(t, f"{vn(lang, 1366, th)}: form on the start side, image on the end side", ok, f"hero {hb} form {fb}")
            check(t, f"{vn(lang, 1366, th)}: Imagery credit visible", cnt(page, "login-credit") == 1)
            snap(page, t, lang, 1366, th)
    end_case(t)


def tc494(b):
    t = "TC-494"
    case(t, "Login at 768 to 1023 px: image fills the page, card centred over it", "CR-04; FR-059 (provisional)", "P2", "EN 820")
    with page_for(b, t, "en", 820) as page:
        page.goto(BASE + "/login")
        page.wait_for_selector('[data-test="login-hero"]:visible', timeout=15000)
        hb, fb = box(page, "login-hero"), box(page, "login-form")
        check(t, "EN 820: image spans the page width", hb is not None and hb["width"] >= 0.95 * 820, str(hb))
        check(t, "EN 820: form card centred horizontally (within 40 px)", fb is not None and abs((fb["x"] + fb["width"] / 2) - 410) <= 40, str(fb))
        snap(page, t, "en", 820)
    end_case(t)


def tc495(b):
    t = "TC-495"
    case(t, "Login on a phone: form only, with a short image band at the top; no horizontal scroll", "CR-04; FR-059 (provisional); NFR-002", "P1", "AR 375")
    with page_for(b, t, "ar", 375) as page:
        page.goto(BASE + "/login")
        page.wait_for_selector('[data-test="login-hero"]:visible', timeout=15000)
        hb, fb = box(page, "login-hero"), box(page, "login-form")
        check(t, "AR 375: image band is at most 40% of the screen height and at the top", hb is not None and hb["height"] <= 0.4 * 780 and hb["y"] < 20, str(hb))
        check(t, "AR 375: form below the band", fb is not None and hb is not None and fb["y"] >= hb["y"] + hb["height"] - 4)
        check(t, "AR 375: no horizontal scroll", not S.overflow(page))
        snap(page, t, "ar", 375)
    end_case(t)


def tc496(b):
    t = "TC-496"
    case(t, "Login page shows no asset data and makes no asset requests", "CR-04 (no asset data on the public page)", "P1", "EN 1366")
    with page_for(b, t, "en", 1366) as page:
        reqs = []
        page.on("request", lambda r: reqs.append(urllib_path(r.url)) if "/api/" in r.url else None)
        page.goto(BASE + "/login")
        page.wait_for_load_state("networkidle")
        wait(page, 800)
        api = sorted(set(reqs))
        check(t, f"only /api/auth/me is requested before login ({api})", all(p == "/api/auth/me" for p in api))
        body = page.inner_text("body")
        check(t, "no asset number or QA110 name on the page", not re.search(r"GA-\d{6}", body) and "QA110" not in body)
        snap(page, t, "en", 1366)
    end_case(t)


def urllib_path(url):
    return urllib.parse.urlparse(url).path


def tc497(b):
    t = "TC-497"
    case(t, "Login still works on the new layout: wrong password message, then a correct login", "CR-04 (behaviour unchanged); US-001", "P1", "EN 1366")
    with page_for(b, t, "en", 1366) as page:
        page.goto(BASE + "/login")
        page.get_by_test_id("username").fill("qa110_viewer")
        page.get_by_test_id("password").fill("not-the-password-" + str(int(time.time())))
        page.get_by_test_id("login-submit").click()
        page.wait_for_selector('[data-test="login-error"]:visible', timeout=10000)
        check(t, "wrong password shows the login error", cnt(page, "login-error") == 1 and txt(page, "login-error").strip() != "", txt(page, "login-error"))
        page.get_by_test_id("password").fill(PW)
        page.get_by_test_id("login-submit").click()
        page.wait_for_url("**/map", timeout=15000)
        check(t, "correct password opens the map", page.url.endswith("/map"))
    end_case(t)


def tc498(b):
    t = "TC-498"
    case(t, "Imagery credit on the login image", "CR-04 (Imagery © Esri credit)", "P2", "AR 375, EN 820")
    for lang, w in [("ar", 375), ("en", 820)]:
        with page_for(b, t, lang, w) as page:
            page.goto(BASE + "/login")
            page.wait_for_selector('[data-test="login-form"]:visible', timeout=15000)
            check(t, f"{vn(lang, w, 'light')}: credit visible and names Esri", cnt(page, "login-credit") == 1 and "Esri" in txt(page, "login-credit"), txt(page, "login-credit"))
            snap(page, t, lang, w)
    end_case(t)


# ------------------------------------------------------------------------------------------------ CR-05 dashboard
def dash(page):
    page.goto(BASE + "/dashboard")
    page.wait_for_selector('[data-test="kpi-total"]:visible', timeout=15000)
    wait(page, 600)
    return page.request.get(f"{BASE}/api/dashboard").json()


def tc499(b):
    t = "TC-499"
    case(t, "Dashboard KPI tiles show the totals from the API", "CR-05; US-032; FR-035 (amended)", "P1", "AR 1366 dark")
    with page_for(b, t, "ar", 1366, "dark") as page:
        map_open(page, "ar", 1366, "dark")
        d = dash(page)
        bs = d["by_status"]
        for tid_, val in [("kpi-total", d["total"]), ("kpi-good", bs["good"]), ("kpi-maint", bs["maint"]), ("kpi-out", bs["out"]), ("kpi-added", d["added_30d"])]:
            nums = [int(x) for x in re.findall(r"\d+", norm(txt(page, tid_)))]
            check(t, f"{tid_} shows {val} (numbers in tile: {nums})", val in nums, txt(page, tid_))
        snap(page, t, "ar", 1366, "dark")
    end_case(t)


def tc500(b):
    t = "TC-500"
    case(t, "Status donut: three slices, centre total, legend counts add up to the total", "CR-05 (status donut, D-092)", "P1", "EN 1366")
    with page_for(b, t, "en", 1366) as page:
        map_open(page, "en", 1366, "light")
        d = dash(page)
        check(t, "donut drawn with three slices", cnt(page, "donut-svg") == 1 and page.locator('[data-test="donut-slice"]').count() == 3)
        legend = V(page, "drill-status")
        vals = [[int(x) for x in re.findall(r"\d+", norm(legend.nth(i).inner_text()))][-1] for i in range(legend.count())]  # row: label, share %, count
        check(t, f"legend has three rows whose counts add up to the total {d['total']}", legend.count() == 3 and sum(vals) == d["total"], f"{vals}")
        snap(page, t, "en", 1366)
    end_case(t)


def tc501(b):
    t = "TC-501"
    case(t, "Every dashboard figure opens the filtered asset list", "CR-05 (every figure links to the list); US-032; D-080", "P1", "EN 1366")
    with page_for(b, t, "en", 1366) as page:
        map_open(page, "en", 1366, "light")
        dash(page)
        page.locator('[data-test="donut-slice"][data-status="out"]').first.click(force=True); wait(page, 1200)
        check(t, "slice Out opens the list with status Out", "/assets" in page.url and "status=out" in page.url, page.url)
        dash(page); V(page, "drill-category").first.click(); wait(page, 1200)
        check(t, "category bar opens the list filtered by category", "/assets" in page.url and "category=" in page.url, page.url)
        dash(page); V(page, "drill-municipality").first.click(); wait(page, 1200)
        check(t, "municipality bar opens the list filtered by municipality", "municipality=" in page.url, page.url)
        dash(page); V(page, "kpi-added").first.click(); wait(page, 1200)
        check(t, "Added in the last 30 days opens the list with a date range", "from=" in page.url, page.url)
    end_case(t)


def tc502(b):
    t = "TC-502"
    case(t, "Dashboard map panel shows the assets and links to the map", "CR-05 (map panel)", "P2", "EN 1366")
    with page_for(b, t, "en", 1366) as page:
        map_open(page, "en", 1366, "light")
        dash(page)
        check(t, "map panel visible with the map drawn", cnt(page, "panel-map") == 1 and page.locator('[data-test="panel-map"] canvas').count() >= 1)
        V(page, "dash-map-link").first.click(); wait(page, 1500)
        check(t, "the map link opens /map", page.url.rstrip("/").endswith("/map"), page.url)
        snap(page, t, "en", 1366)
    end_case(t)


def tc503(b):
    t = "TC-503"
    case(t, "Registrations per month: 12 columns, zero-filled, month names in the chosen language", "CR-05 (monthly chart); US-048", "P2", "AR 1366 dark")
    with page_for(b, t, "ar", 1366, "dark") as page:
        map_open(page, "ar", 1366, "dark")
        d = dash(page)
        bars = page.locator('[data-test="month-col"]').count()
        check(t, "12 monthly columns (month-col)", bars == 12 and len(d["monthly"]) == 12, f"{bars} columns")
        ct = txt(page, "chart-monthly")
        check(t, "Gregorian month names with Hijri month names (رجب and يناير shown)", "يناير" in ct and "رجب" in ct, ct[:80])
        snap(page, t, "ar", 1366, "dark")
    end_case(t)


def tc518(b):
    t = "TC-518"
    case(t, "Each monthly column opens the asset list filtered to that month; on a phone every third month name is shown, the newest always", "CR-05 (monthly chart, Q-076, TB-049 items 9 and 10); US-032; FR-035 (amended)", "P2", "EN 1366, AR 375")
    with page_for(b, t, "en", 1366) as page:
        map_open(page, "en", 1366, "light")
        dash(page)
        links = page.locator('[data-test="month-link"]:visible')
        check(t, "EN 1366: 12 monthly links", links.count() == 12, str(links.count()))
        href = links.nth(11).get_attribute("href") or ""
        check(t, "last column links to the list for December 2026 (from 2026-12-01, to 2026-12-31)", "from=2026-12-01" in href and "to=2026-12-31" in href, href)
        links.nth(11).click(); wait(page, 1200)
        check(t, "click opens /assets with the same date range", "/assets" in page.url and "from=2026-12-01" in page.url and "to=2026-12-31" in page.url, page.url)
        snap(page, t, "en", 1366)
    with page_for(b, t, "ar", 375) as page:
        map_open(page, "ar", 375, "light")
        dash(page)
        links = page.locator('[data-test="month-link"]:visible')
        names = [x.strip() for x in links.all_inner_texts()]
        shown = [x for x in names if x]
        check(t, "AR 375: 12 monthly columns, labels for about every third month (4 to 5 shown, newest included)", links.count() == 12 and 4 <= len(shown) <= 5 and bool(names[-1]), f"{len(shown)} labels: {shown}")
        snap(page, t, "ar", 375)
    end_case(t)


def tc504(b):
    t = "TC-504"
    case(t, "Recent assets: up to five, newest first; a row opens the asset", "CR-05 (recent assets); US-025", "P2", "EN 1366")
    with page_for(b, t, "en", 1366) as page:
        map_open(page, "en", 1366, "light")
        d = dash(page)
        n = cnt(page, "recent-asset")
        check(t, f"{min(5, len(d['recent']))} recent rows", n == min(5, len(d["recent"])), str(n))
        first_id = d["recent"][0]["id"]
        V(page, "recent-asset").first.click(); wait(page, 1200)
        check(t, "the first row opens its asset", f"/assets/{first_id}" in page.url, page.url)
    end_case(t)


def tc505(b):
    t = "TC-505"
    case(t, "Dashboard is for the System Administrator only (API and screen)", "CR-05; role-permissions (Dashboard); D-014", "P1", "EN 1366")
    with page_for(b, t, "en", 1366) as page:
        S.login(page, "qa110_de")
        r = page.request.get(f"{BASE}/api/dashboard")
        check(t, "API: Data Entry gets 403 on /api/dashboard", r.status == 403, f"status {r.status}")
        check(t, "no Dashboard item in the Data Entry menu", page.locator('a:visible').filter(has_text=re.compile(r"^\s*Dashboard\s*$")).count() == 0)
        page.goto(BASE + "/dashboard"); wait(page, 1200)
        check(t, "typed URL /dashboard shows the forbidden page, no figures", cnt(page, "kpi-total") == 0 and cnt(page, "forbidden") == 1)
        snap(page, t, "en", 1366, tag="data-entry")
    with page_for(b, t, "en", 1366) as page:
        S.login(page, "qa110_viewer")
        r = page.request.get(f"{BASE}/api/dashboard")
        check(t, "API: Viewer gets 403 on /api/dashboard", r.status == 403, f"status {r.status}")
    end_case(t)


def tc506(b):
    t = "TC-506"
    case(t, "Dashboard on a phone: one column of panels, no horizontal scroll", "CR-05 (grid: phone 1 column)", "P1", "AR 375")
    with page_for(b, t, "ar", 375) as page:
        map_open(page, "ar", 375, "light")
        dash(page)
        a, g = box(page, "kpi-total"), box(page, "kpi-good")
        m = box(page, "kpi-maint")
        check(t, "phone: total tile full width, the other tiles two per row (08-dashboard: .db-kpis .total spans 1 / -1 below 1024 px)",
              a and a["width"] >= 0.9 * 375 and g and m and abs(g["y"] - m["y"]) <= 8 and g["x"] != m["x"], f"total {a} good {g} maint {m}")
        check(t, "no horizontal scroll", not S.overflow(page))
        snap(page, t, "ar", 375)
    end_case(t)


def tc507(b):
    t = "TC-507"
    case(t, "Dashboard API: by_municipality top 10, monthly zero-filled, added_30d, recent 5, deleted assets not counted", "CR-05 (API fields, tests); FR-035 (amended)", "P1", "API, admin")
    with page_for(b, t, "en", 1366) as page:
        S.login(page, ADMIN)
        d = page.request.get(f"{BASE}/api/dashboard").json()
        bm = d["by_municipality"]
        check(t, "by_municipality: at most 10, sorted by count", len(bm) <= 10 and all(bm[i]["count"] >= bm[i + 1]["count"] for i in range(len(bm) - 1)), str(len(bm)))
        mo = d["monthly"]
        months = [m["month"] for m in mo]
        check(t, "monthly: 12 consecutive months ending in the current month (2026-12), zero-filled", len(mo) == 12 and months[-1] == "2026-12" and all(isinstance(m["count"], int) and m["count"] >= 0 for m in mo))
        check(t, "added_30d is a number not above the total", isinstance(d["added_30d"], int) and d["added_30d"] <= d["total"], str(d["added_30d"]))
        rec = d["recent"]
        check(t, "recent: at most 5, newest first", len(rec) <= 5 and all(rec[i]["registered_at"] >= rec[i + 1]["registered_at"] for i in range(len(rec) - 1)))
        check(t, "QA110 Deleted (soft-deleted) is not in recent", IDS.get("deleted") not in [x["id"] for x in rec])
        live = len(page.request.get(f"{BASE}/api/assets/map").json()["rows"])
        check(t, f"total equals the non-deleted assets on the map ({live})", d["total"] == live, f"total {d['total']}")
        deleted = page.request.get(f"{BASE}/api/assets/deleted?q=QA110%20Deleted").json()
        check(t, "the test asset is in the Deleted assets list (admin)", any(a["id"] == IDS.get("deleted") for a in deleted.get("assets", [])), str(deleted)[:120])
    end_case(t)


def tc508(b):
    t = "TC-508"
    case(t, "Dashboard empty state (zero assets): every number 0, no broken chart", "CR-05; FR-035 (0 assets); NFR-002", "P2", "AR 375, EN 1366")
    force(t, "NOT RUN", "Needs zero non-deleted assets. The shared dev database holds 144 assets, so emptying it is not allowed in this run. Run on a fresh database in Phase 05 sign-off.")
    end_case(t)


# ------------------------------------------------------------------------------------------------ RTL, popup and filters
def tc509(b):
    t = "TC-509"
    case(t, "Filter panel mirrored in Arabic: panel and close button on the correct side", "CR-01; bilingual-rtl (mirroring)", "P1", "AR 375, AR 1366 dark, EN 1366")
    for lang, w, th in VARIANTS:
        with page_for(b, t, lang, w, th) as page:
            map_open(page, lang, w, th)
            open_panel(page)
            pb, cb = box(page, "filter-panel"), box(page, "filter-close")
            if w >= 1024:
                c = pb["x"] + pb["width"] / 2
                side_ok = (c > w / 2) if lang == "ar" else (c < w / 2)
                close_ok = (cb["x"] < c) if lang == "ar" else (cb["x"] > c)
                check(t, f"{vn(lang, w, th)}: panel on the start side, close button at the end side", side_ok and close_ok, f"panel {pb} close {cb}")
            else:
                check(t, f"{vn(lang, w, th)}: full-width panel", pb is not None and pb["width"] >= 0.9 * w, str(pb))
            snap(page, t, lang, w, th)
    end_case(t)


def tc510(b):
    t = "TC-510"
    case(t, "Popup mirrored in Arabic; coordinates stay LTR; digits follow the interface language", "CR-03; bilingual-rtl; D-025", "P1", "AR 1366 dark, AR 375, EN 1366")
    for lang, w, th in [("ar", 1366, "dark"), ("ar", 375, "light"), ("en", 1366, "light")]:
        with page_for(b, t, lang, w, th) as page:
            map_open(page, lang, w, th)
            open_asset(page, "QA110 Lamp Dammam")
            direction = V(page, "popup").first.evaluate("e => getComputedStyle(e).direction")
            check(t, f"{vn(lang, w, th)}: popup direction {'rtl' if lang == 'ar' else 'ltr'}", direction == ("rtl" if lang == "ar" else "ltr"), direction)
            ltr = V(page, "popup-coordinates").first.evaluate("e => getComputedStyle(e).direction === 'ltr' || !!e.querySelector('[dir=ltr]')")
            check(t, f"{vn(lang, w, th)}: coordinates in an LTR isolate", ltr)
            ctext = txt(page, "popup-coordinates")
            if lang == "ar":
                if re.search(r"[٠-٩]", ctext):
                    log("   info: AR coordinates use Arabic-Indic digits")
                else:
                    note(t, "AR coordinates show Western digits (bilingual-rtl: LTR isolate; D-025 says Arabic-Indic digits in Arabic). Lead to decide; evidence is the popup screenshot.")
            else:
                check(t, f"{vn(lang, w, th)}: Western digits", bool(re.search(r"[0-9]", ctext)) and not re.search(r"[٠-٩]", ctext), ctext)
            snap(page, t, lang, w, th)
    end_case(t)


def tc511(b):
    t = "TC-511"
    case(t, "Viewer can use the map filters and read the popup, but has no Edit", "role-permissions (Viewer: view, search, map)", "P2", "EN 1366")
    with page_for(b, t, "en", 1366) as page:
        map_open(page, "en", 1366, "light", "qa110_viewer")
        open_panel(page)
        chip(page, "good").click(); wait(page, 800)
        check(t, "viewer: the filter count is shown after choosing Good", digits(txt(page, "filter-count")) is not None)
        open_panel(page).click()  # the panel covers the result rows: close it, as a user does, before choosing a result
        wait(page, 400)
        open_asset(page, "QA110 Lamp Dammam")
        check(t, "viewer: popup open, View details present, no Edit", cnt(page, "popup") == 1 and cnt(page, "view-details") == 1 and cnt(page, "popup-edit") == 0)
        snap(page, t, "en", 1366)
    end_case(t)


def tc512(b):
    t = "TC-512"
    case(t, "Phone: the filter badge counts active groups, not each chip", "CR-01 (active-filter count); FR-058 (provisional)", "P2", "AR 375")
    with page_for(b, t, "ar", 375) as page:
        map_open(page, "ar", 375, "light")
        btn = V(page, "filter-button").first
        open_panel(page)
        chip(page, "good").click(); wait(page, 300)
        chip(page, "out").click(); wait(page, 500)
        check(t, "two statuses chosen: badge reads 1 (one group)", norm(btn.inner_text()).strip() == "1", repr(btn.inner_text()))
        V(page, "filter-clear").first.click(); wait(page, 400)
        check(t, "cleared: no badge", norm(btn.inner_text()).strip() == "")
    end_case(t)


def tc513(b):
    t = "TC-513"
    case(t, "Filters that match no asset show 0 and do not break the panel", "CR-01 (live count); validation and empty states", "P2", "EN 1366")
    with page_for(b, t, "en", 1366) as page:
        map_open(page, "en", 1366, "light")
        open_panel(page)
        V(page, "search").locator("input").first.fill("QA110 Lamp Dammam"); wait(page, 800)
        chip(page, "out").click(); wait(page, 900)
        check(t, "Lamp Dammam is Good, so Out gives 0 assets", digits(txt(page, "filter-count")) == 0, txt(page, "filter-count"))
        check(t, "the panel stays usable (Clear filters enabled)", cnt(page, "filter-clear") == 1)
        note(t, f"Empty-state text on the map shown: {cnt(page, 'state-empty')} element(s); not required by FR-058 (count of 0 is the rule).")
        snap(page, t, "en", 1366)
        V(page, "filter-clear").first.click(); wait(page, 400)
    end_case(t)


# ------------------------------------------------------------------------------------------------ Q-074 navigation walk
def tc514(b):
    t = "TC-514"
    case(t, "Q-074: phone More list has Import, Categories, Dashboard, Users, Deleted assets; tab bar has Map and Assets", "Q-074; user guide sections 5, 7 (BA, TASK-018)", "P1", "AR 375")
    with page_for(b, t, "ar", 375) as page:
        map_open(page, "ar", 375, "light")
        tabs = [x.strip() for x in page.locator('[data-test="nav-phone"]:visible a').all_inner_texts()]
        log(f"   info: tab bar = {tabs}")
        V(page, "more").first.click(); wait(page, 600)
        items = [x.strip() for x in V(page, "more-menu").locator('[data-test="menu-item"]').all_inner_texts()]
        log(f"   info: More list = {items}")
        expect = ["استيراد", "التصنيفات", "لوحة المؤشرات", "المستخدمون", "الأصول المحذوفة"]
        check(t, "More list holds the five guide items", all(any(e in i for i in items) for e in expect), str(items))
        check(t, "tab bar holds the Map and Assets items", any("الخريطة" in x for x in tabs) and any("الأصول" in x for x in tabs), str(tabs))
        snap(page, t, "ar", 375, tag="more")
    end_case(t)


def tc515(b):
    t = "TC-515"
    case(t, "Q-074: desktop links: Assets, Categories, Dashboard, Users, Deleted assets and Import are reachable", "Q-074; user guide sections 5, 7", "P1", "EN 1366")
    with page_for(b, t, "en", 1366) as page:
        map_open(page, "en", 1366, "light")
        links = [x.strip() for x in page.locator('[data-test="nav-desktop"]:visible a, [data-test="nav-desktop"]:visible button').all_inner_texts() if x.strip()]
        log(f"   info: desktop nav = {links}")
        expect = ["Assets", "Import", "Categories", "Dashboard", "Users", "Deleted assets"]
        missing = [e for e in expect if not any(e in x for x in links)]
        if missing:
            more_btn = V(page, "more").count()
            note(t, f"Not in the desktop bar: {missing}; the More control is {'present' if more_btn else 'absent'}. Checked per item below.")
        for e, route in [("Dashboard", "/dashboard"), ("Users", "/users"), ("Deleted assets", "/deleted")]:
            page.goto(BASE + route); wait(page, 900)
            check(t, f"{e} is a route the admin can open (/ {route})", not page.url.endswith("/login") and cnt(page, "forbidden") == 0, page.url)
        snap(page, t, "en", 1366)
    end_case(t)


def tc516(b):
    t = "TC-516"
    case(t, "Q-074: map control names Zoom in, Zoom out, My location, placed on the start side", "Q-074; user guide section 3; bilingual-rtl (map controls)", "P1", "EN 1366, AR 375")
    expect = {"en": ("Zoom in", "Zoom out", "My location"), "ar": ("تكبير", "تصغير", "موقعي")}
    for lang, w in [("en", 1366), ("ar", 375)]:
        with page_for(b, t, lang, w) as page:
            map_open(page, lang, w, "light")
            names = [V(page, x).first.get_attribute("aria-label") for x in ("zoom-in", "zoom-out", "locate")]
            check(t, f"{vn(lang, w, 'light')}: control names {expect[lang]}", tuple(names) == expect[lang], str(names))
            cb = box(page, "ctrl-stack")
            c = cb["x"] + cb["width"] / 2
            ok = (c > w / 2) if lang == "ar" else (c < w / 2)
            check(t, f"{vn(lang, w, 'light')}: controls on the start side", ok, str(cb))
            snap(page, t, lang, w)
    end_case(t)


def tc517(b):
    t = "TC-517"
    case(t, "Performance with 10,000 assets on the map (new clustering, cluster list)", "NFR-006; CR-06; Q-058", "P1", "EN 1366")
    force(t, "NOT RUN", "The 10,000-asset seed (npm run seed:10k) is not part of this run: the task allows only QA110 data. Re-run smoke_012.py --perf with the seed before sign-off; the cluster list (TC-489) was not timed.")
    end_case(t)


CASES = [tc471, tc472, tc473, tc474, tc475, tc476, tc477, tc478, tc479, tc480, tc481, tc482, tc483, tc484, tc485,
         tc486, tc487, tc488, tc489, tc490, tc491, tc492, tc493, tc494, tc495, tc496, tc497, tc498, tc499, tc500,
         tc501, tc502, tc503, tc504, tc505, tc506, tc507, tc508, tc509, tc510, tc511, tc512, tc513, tc514, tc515,
         tc516, tc517, tc518]


def main():
    log(f"release_110 run {time.strftime('%Y-%m-%d %H:%M:%S')} base {BASE}")
    with sync_playwright() as p:
        p.selectors.set_test_id_attribute("data-test")
        browser = p.chromium.launch(headless=True)
        ensure_setup(browser)
        for fn in CASES:
            tid_ = "TC-" + fn.__name__[2:]
            try:
                fn(browser)
            except Exception as e:  # record and continue; the case shows FAIL with the reason
                if tid_ not in RES:
                    case(tid_, "(not registered)", "", "", "")
                check(tid_, f"no exception ({type(e).__name__})", False, str(e).splitlines()[0][:300])
                if tid_ == "TC-517":
                    pass
            # PARTIAL cases that ran into an exception still get their console check
            if tid_ in RES and not any(n.startswith("no console") for n, _, _ in RES[tid_]["checks"]):
                end_case(tid_)
        browser.close()

    rows = []
    log("")
    log("RESULT TABLE")
    for tid_ in sorted(RES):
        st, reason = verdict(tid_)
        r = RES[tid_]
        ok_n = sum(1 for _, ok, _ in r["checks"] if ok)
        rows.append({"tc": tid_, "title": r["title"], "pri": r["pri"], "variants": r["variants"], "status": st, "checks_pass": ok_n, "checks_total": len(r["checks"]), "reason": reason})
        log(f"{tid_}  {st:9s} {ok_n}/{len(r['checks'])}  {reason[:200]}")
    totals = {}
    for r in rows:
        totals[r["status"]] = totals.get(r["status"], 0) + 1
    log(f"TOTALS {json.dumps(totals)}")
    (EVID / "release-110-results.json").write_text(json.dumps(rows, ensure_ascii=False, indent=2), encoding="utf-8")
    (EVID / "release-110-run.log").write_text("\n".join(LINES) + "\n", encoding="utf-8")
    return 0


if __name__ == "__main__":
    sys.exit(main())
