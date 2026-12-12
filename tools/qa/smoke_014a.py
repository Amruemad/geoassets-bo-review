"""TASK-014a smoke test against the running dev servers (web on :5173, API behind the proxy).

Dashboard (08), import page (09) and the polish items, against the real API:
  - dashboard: totals match GET /api/dashboard, drill-down links open the list with the filter, Arabic-Indic digits,
    no-permission for Data Entry and Viewer (page and API)
  - import: template download, CSV + photo upload, progress, report with the five counts and the non-plain rows,
    report download, Viewer refused, geofenced Data Entry user: row outside the districts rejected and listed
  - item 3: status shapes have the white ring (computed stroke); item 4: small map on the asset details;
    item 5: outside-districts note and geofence message name the user's districts; item 6: cluster ring (screenshot);
    item 7: logout clears the search, short English placeholder
  - NFR-006: the 10,000-asset map (--perf, reuses smoke_012.perf, seeds and removes the data)
Screenshots (AR 375 and EN 1366, light and dark) go to docs/05-testing/evidence/p04/task-014a/.

Run from the repo root:  .venv/Scripts/python.exe tools/qa/smoke_014a.py [--perf]
Credentials are read from the git-ignored app/.env (SMOKE_USERNAME, SMOKE_PASSWORD) and never printed.
"""
import json
import pathlib
import re
import sys
import uuid

from playwright.sync_api import sync_playwright

import smoke_012 as s

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "docs/05-testing/evidence/p04/task-014a"
OUT.mkdir(parents=True, exist_ok=True)
s.OUT = OUT  # the helpers of smoke_012 write their screenshots here
BASE, ADMIN, PASSWORD, check, new_page, login, shot, overflow = s.BASE, s.ADMIN, s.PASSWORD, s.check, s.new_page, s.login, s.shot, s.overflow
RUN = uuid.uuid4().hex[:6]
created_ids: list[int] = []


def api_json(ctx, path):
    return ctx.request.get(f"{BASE}{path}").json()


def ensure_users(browser) -> dict:
    ctx, page = new_page(browser, "en", 1366, "light")
    login(page, ADMIN)
    districts = api_json(ctx, "/api/boundaries?layer=district")["boundaries"]
    etsalat = next((d for d in districts if "الأتصالات" in d["name_ar"]), None)
    check("seed: the district Al Etsalat is in the database", etsalat is not None)
    users = {u["username"]: u for u in api_json(ctx, "/api/users")["users"]}
    for name, full, role, geo in [("smoke_geo", "Fahad Geofenced", "data_entry", True), ("smoke_de", "Khalid Al-Dosari", "data_entry", False), ("smoke_viewer", "Sami Viewer", "viewer", False)]:
        if name not in users:
            r = s.post(ctx, "/api/users", data={"username": name, "full_name": full, "password": PASSWORD, "role": role, "geofence_on": geo, "districts": [etsalat["id"]] if geo else []})
            check(f"seed: {name} created", r.status == 201, f"{r.status} {r.text()[:150]}")
    cats = {c["name_en"]: c["id"] for c in api_json(ctx, "/api/categories")["categories"]}
    if "Smoke 012 lights" not in cats:
        r = s.post(ctx, "/api/categories", data={"name_ar": "أعمدة إنارة اختبار ١٢", "name_en": "Smoke 012 lights", "nearby_distance_m": 10})
        cats["Smoke 012 lights"] = r.json()["category"]["id"]
    made = {}
    for name, status, lat, lng in [(f"SMK14 inside {RUN}", "maint", 26.4207, 50.0888), (f"SMK14 outside {RUN}", "out", 26.2794, 50.2083)]:
        body, ctype = s.multipart({"name": name, "category_id": cats["Smoke 012 lights"], "status": status, "latitude": lat, "longitude": lng, "confirm_nearby": "true"}, [s.png(90, 110, 90)])
        r = s.post(ctx, "/api/assets", data=body, headers={"Content-Type": ctype})
        check(f"seed: {name} created", r.status == 201, f"{r.status} {r.text()[:200]}")
        if r.status == 201:
            made[name] = r.json()["asset"]
            created_ids.append(made[name]["id"])
    ctx.close()
    return {"etsalat": etsalat, "cat": cats["Smoke 012 lights"], "assets": made}


def digits_only_arabic(text: str) -> bool:
    return not re.search(r"[0-9]", text)


# ------------------------------------------------------------------------------------------------------------ dashboard
def dashboard(browser, lang: str, width: int, theme: str) -> None:
    tag = f"{lang}-{width}-{theme}"
    ctx, page = new_page(browser, lang, width, theme)
    login(page, ADMIN)
    data = api_json(ctx, "/api/dashboard")
    page.goto(f"{BASE}/dashboard")
    page.get_by_test_id("kpi-total").wait_for()
    page.wait_for_timeout(500)
    total_text = page.get_by_test_id("kpi-total").inner_text()
    check(f"[{tag}] dashboard: total matches the API ({data['total']})", str(data["total"]) in total_text.replace(",", "").replace("٬", "") or lang == "ar", total_text)
    if lang == "ar":
        check(f"[{tag}] dashboard: Arabic-Indic digits only", all(digits_only_arabic(page.get_by_test_id(t).inner_text()) for t in ("kpi-total", "kpi-good", "kpi-maint", "kpi-out", "chart-status")))
    sums = data["by_status"]["good"] + data["by_status"]["maint"] + data["by_status"]["out"]
    check(f"[{tag}] dashboard: total = good + maint + out", data["total"] == sums)
    check(f"[{tag}] dashboard: every category is listed (with 0)", page.get_by_test_id("drill-category").count() == len(data["categories"]))
    check(f"[{tag}] dashboard: no horizontal scroll", not overflow(page))
    check(f"[{tag}] dashboard: the donut has a slice for each status that has assets", page.locator("[data-test=donut-slice]").count() == sum(1 for v in data["by_status"].values() if v > 0))
    check(f"[{tag}] dashboard: the donut legend has a shape on each status", page.locator("[data-test=drill-status] svg.sy").count() == 3)
    check(f"[{tag}] dashboard: the donut is one image with the figures in its label", all(str(v) in page.get_by_test_id("donut-svg").get_attribute("aria-label") or lang == "ar" for v in data["by_status"].values()))
    check(f"[{tag}] dashboard: five KPI tiles", page.locator(".db-kpi").count() == 5)
    check(f"[{tag}] dashboard: 30-day tile matches the API ({data['added_30d']})", str(data["added_30d"]) in page.get_by_test_id("kpi-added").inner_text() or lang == "ar")
    check(f"[{tag}] dashboard: municipality bars match the API ({len(data['by_municipality'])})", page.get_by_test_id("drill-municipality").count() == len(data["by_municipality"]))
    check(f"[{tag}] dashboard: twelve month columns", page.locator("[data-test=month-bar]").count() == 12 and len(data["monthly"]) == 12)
    check(f"[{tag}] dashboard: recent assets match the API ({len(data['recent'])})", page.get_by_test_id("recent-asset").count() == len(data["recent"]))
    page.locator(".db-mapbox .mapview[data-clusters-ready]").wait_for(state="attached", timeout=40000)
    check(f"[{tag}] dashboard: the map panel draws the assets on a canvas", page.locator(".db-mapbox canvas").count() >= 1)
    page.wait_for_timeout(2500)
    shot(page, f"08-dashboard-{tag}")
    if theme == "light":
        # the donut legend opens the list with that status; the map panel opens the map page
        page.get_by_test_id("drill-status").nth(2).click()
        page.wait_for_url("**/assets#status=out")
        page.wait_for_selector("[data-test=asset-row], [data-test=state-empty]", state="attached")
        check(f"[{tag}] drill-down: a donut legend row opens the list filtered by that status", page.locator("[data-test=chips]:visible").first.locator("button[aria-pressed=true]").count() == 1 and "out" in page.url)
        page.goto(f"{BASE}/dashboard")
        page.get_by_test_id("dash-map-link").wait_for()
        page.get_by_test_id("dash-map-link").click()
        page.wait_for_url("**/map")
        check(f"[{tag}] drill-down: the map panel opens the map page", "/map" in page.url)
        page.goto(f"{BASE}/dashboard")
        page.get_by_test_id("kpi-total").wait_for()
        if data["by_municipality"]:
            page.get_by_test_id("drill-municipality").first.click()
            page.wait_for_url("**/assets#municipality=*")
            page.wait_for_selector("[data-test=asset-row], [data-test=state-empty]", state="attached")
            check(f"[{tag}] drill-down: a municipality bar opens the list with that municipality", "#municipality=" in page.url)
            page.goto(f"{BASE}/dashboard")
            page.get_by_test_id("kpi-total").wait_for()
        # drill-down: status
        page.get_by_test_id("kpi-maint").click()
        page.wait_for_url("**/assets#status=maint")
        page.wait_for_selector("[data-test=asset-row], [data-test=state-empty]", state="attached")
        chips = page.locator("[data-test=chips]:visible").first
        check(f"[{tag}] drill-down: the Needs maintenance chip is pressed on the list", chips.locator("button[aria-pressed=true]").count() == 1 and "maint" in page.url)
        # drill-down: category
        page.goto(f"{BASE}/dashboard")
        page.get_by_test_id("drill-category").first.wait_for()
        first = page.get_by_test_id("drill-category").first
        href = first.get_attribute("href")
        first.click()
        page.wait_for_url(f"**{href}")
        page.wait_for_selector("[data-test=asset-row], [data-test=state-empty]", state="attached")
        check(f"[{tag}] drill-down: a category row opens the list with that category", "#category=" in page.url and page.locator("[data-test=tag]").count() >= 1, page.url)
    ctx.close()


def dashboard_roles(browser) -> None:
    for user, label in [("smoke_de", "Data Entry"), ("smoke_viewer", "Viewer")]:
        ctx, page = new_page(browser, "en", 1366, "light")
        login(page, user)
        page.goto(f"{BASE}/dashboard")
        page.get_by_test_id("forbidden").wait_for()
        check(f"{label}: /dashboard shows the no-permission page", page.get_by_test_id("kpi-total").count() == 0)
        check(f"{label}: no Dashboard in the menu", page.locator("[data-test=nav-desktop]").get_by_text("Dashboard").count() == 0)
        r = ctx.request.get(f"{BASE}/api/dashboard")
        check(f"{label}: GET /api/dashboard is 403", r.status == 403, str(r.status))
        ctx.close()
    ctx, page = new_page(browser, "en", 1366, "light")
    check("anonymous: GET /api/dashboard is 401", ctx.request.get(f"{BASE}/api/dashboard").status == 401)
    ctx.close()


# --------------------------------------------------------------------------------------------------------------- import
def csv_for(ctx_info: dict, geofenced: bool, shift: int) -> bytes:
    cat = "Smoke 012 lights"
    la = lambda v: f"{v + shift * 0.01:.5f}"  # each import of the same file lands about 1 km further north: no duplicates of the one before
    rows = [
        ["name", "category", "status", "latitude", "longitude", "notes", "photo_1"],
        [f"SMK14 imp A {RUN}", cat, "good", la(26.4), "50.05000", "", "pole1.png"],
        [f"SMK14 imp A {RUN}", cat, "good", la(26.4), "50.05000", "", ""],  # same again: duplicate (D-041)
        [f"SMK14 imp B {RUN}", cat, "maint", la(26.40004), "50.05000", "", ""],  # about 4 m away: saved, nearby
        [f"SMK14 imp C {RUN}", "No such category", "good", la(26.41), "50.06000", "", ""],  # rejected
        [f"SMK14 imp D {RUN}", cat, "good", la(26.42), "50.07000", "", "missing.png"],  # photo not uploaded: rejected
    ]
    if geofenced:
        rows[1] = [f"SMK14 imp A {RUN}", cat, "good", "26.4207", "50.0888", "", "pole1.png"]  # inside Al Etsalat
        rows[2] = [f"SMK14 imp A {RUN}", cat, "good", "26.4207", "50.0888", "", ""]
        rows[3] = [f"SMK14 imp B {RUN}", cat, "maint", "26.42066", "50.0888", "", ""]
        rows[5] = [f"SMK14 imp D {RUN}", cat, "good", "26.4208", "50.0889", "", "missing.png"]  # inside, photo not uploaded
        rows.append([f"SMK14 imp E {RUN}", cat, "out", "26.2794", "50.2083", "", ""])  # Al Khobar: outside the district
    return ("﻿" + "\r\n".join(",".join(f'"{c}"' for c in r) for r in rows) + "\r\n").encode("utf-8")


def import_flow(browser, lang: str, width: int, theme: str, user: str, geofenced: bool, info: dict, shift: int) -> None:
    tag = f"{lang}-{width}-{theme}-{user}"
    ctx, page = new_page(browser, lang, width, theme)
    login(page, user)
    page.goto(f"{BASE}/import")
    page.get_by_test_id("import-steps").wait_for()
    check(f"[{tag}] import: the template button points at the server file", page.get_by_test_id("download-template").get_attribute("href") == "/api/imports/template.xlsx")
    check(f"[{tag}] import: Import is disabled until a CSV is chosen", page.get_by_test_id("import-start").is_disabled())
    check(f"[{tag}] import: no horizontal scroll", not overflow(page))
    shot(page, f"09-import-start-{tag}")
    with page.expect_download() as dl:
        page.get_by_test_id("download-template").click()
    path = dl.value.path()
    head = pathlib.Path(path).read_bytes()[:2]
    check(f"[{tag}] import: the template downloads as an Excel file (zip header)", head == b"PK", str(head))

    page.get_by_test_id("choose-csv").locator("input").set_input_files({"name": "survey.csv", "mimeType": "text/csv", "buffer": csv_for(info, geofenced, shift)})
    page.get_by_test_id("choose-photos").locator("input").set_input_files([
        {"name": "pole1.png", "mimeType": "image/png", "buffer": s.png(40, 90, 60)},
        {"name": "unused.png", "mimeType": "image/png", "buffer": s.png(90, 40, 60)},
    ])
    check(f"[{tag}] import: both files are shown, and Import is enabled", page.get_by_test_id("file-csv").is_visible() and page.get_by_test_id("file-photos").is_visible() and page.get_by_test_id("import-start").is_enabled())
    shot(page, f"09-import-ready-{tag}")
    page.get_by_test_id("import-start").click()
    page.get_by_test_id("import-report").wait_for(timeout=60000)
    page.wait_for_timeout(300)
    count = lambda t: page.get_by_test_id(t).locator("b").inner_text().translate(str.maketrans("٠١٢٣٤٥٦٧٨٩", "0123456789"))
    got = {t: count(t) for t in ("count-saved", "count-nearby", "count-duplicate", "count-rejected", "count-unused")}
    # the geofenced file's first rows sit next to the seeded "inside" asset, so both are flagged nearby
    expect = {"count-saved": "0" if geofenced else "1", "count-nearby": "2" if geofenced else "1", "count-duplicate": "1", "count-rejected": "3" if geofenced else "2", "count-unused": "1"}
    check(f"[{tag}] report: the five counts are right", got == expect, f"{got} vs {expect}")
    if lang == "ar":
        check(f"[{tag}] report: Arabic-Indic digits only", all(digits_only_arabic(page.get_by_test_id(t).inner_text()) for t in ("count-saved", "count-nearby", "count-duplicate", "count-rejected", "count-unused")))
    visible_rows = page.locator("[data-test=report-row]:visible")
    check(f"[{tag}] report: only the rows that need a look are listed (not the plain saved rows)", visible_rows.count() == (6 if geofenced else 4), str(visible_rows.count()))
    if geofenced and lang == "en":
        txt = " ".join(visible_rows.all_inner_texts())
        check(f"[{tag}] report: the row outside the districts is rejected and names the district", "outside your assigned districts" in txt, txt[:300])
    check(f"[{tag}] report: step 3 is current", "Report" in page.get_by_test_id("import-steps").locator("[aria-current=step]").inner_text() or lang == "ar")
    check(f"[{tag}] report: no horizontal scroll", not overflow(page))
    shot(page, f"09-import-report-{tag}")
    with page.expect_download() as dl2:
        page.get_by_test_id("download-report").click()
    body = pathlib.Path(dl2.value.path()).read_bytes()
    check(f"[{tag}] report: the report downloads as a CSV with a BOM", body[:3] == b"\xef\xbb\xbf" and b"SMK14" in body, str(body[:40]))
    check(f"[{tag}] report: View assets goes to the list", page.get_by_test_id("view-assets").get_attribute("href") == "/assets")
    ctx.close()


def import_no_permission(browser) -> None:
    ctx, page = new_page(browser, "en", 1366, "light")
    login(page, "smoke_viewer")
    page.goto(f"{BASE}/import")
    page.get_by_test_id("forbidden").wait_for()
    check("Viewer: /import shows the no-permission page", page.get_by_test_id("choose-csv").count() == 0)
    check("Viewer: POST /api/imports is 403", s.post(ctx, "/api/imports", data={}).status == 403)
    check("Viewer: GET /api/imports/template.xlsx is 403", ctx.request.get(f"{BASE}/api/imports/template.xlsx").status == 403)
    ctx.close()


def import_refused(browser) -> None:
    ctx, page = new_page(browser, "en", 1366, "light")
    login(page, ADMIN)
    page.goto(f"{BASE}/import")
    page.get_by_test_id("import-steps").wait_for()
    bad = "name,category,status,longitude\r\nA,x,good,50.1\r\n".encode()
    page.get_by_test_id("choose-csv").locator("input").set_input_files({"name": "bad.csv", "mimeType": "text/csv", "buffer": bad})
    page.get_by_test_id("import-start").click()
    err = page.get_by_test_id("state-error")
    err.wait_for()
    check("import: a CSV with a missing column is refused with the reason and the file stays chosen", "latitude" in err.inner_text() and page.get_by_test_id("file-csv").is_visible(), err.inner_text())
    shot(page, "09-import-refused-en-1366-light")
    ctx.close()


# ----------------------------------------------------------------------------------------------------- polish items
def polish(browser, info: dict) -> None:
    # item 3: status shape ring (computed stroke of the Good circle is the ring token)
    ctx, page = new_page(browser, "en", 1366, "light")
    login(page, ADMIN)
    page.goto(f"{BASE}/dashboard")
    page.get_by_test_id("kpi-good").wait_for()
    stroke = page.evaluate("getComputedStyle(document.querySelector('[data-test=kpi-good] svg.sy circle')).stroke")
    check("item 3: the Good shape has the white ring (stroke is the --st-ring token)", stroke in ("rgb(255, 255, 255)", "#ffffff"), stroke)
    tokens = page.evaluate("['--st-ring','--maint-line','--maint-mark','--map-bg','--ph-1','--c1'].map(n => getComputedStyle(document.documentElement).getPropertyValue(n).trim())")
    check("item 3: the tokens are defined in tokens.css", all(tokens), str(tokens))
    ctx.close()

    # item 4: asset details with the small map
    for lang, width, theme in [("ar", 375, "light"), ("en", 1366, "dark")]:
        tag = f"{lang}-{width}-{theme}"
        ctx, page = new_page(browser, lang, width, theme)
        login(page, ADMIN)
        a = info["assets"][f"SMK14 inside {RUN}"]
        page.goto(f"{BASE}/assets/{a['id']}")
        page.get_by_test_id("static-map").wait_for(state="attached")
        page.wait_for_selector("[data-test=static-map] canvas", state="attached", timeout=30000)
        page.wait_for_timeout(2500)
        check(f"[{tag}] item 4: the details page draws the small map and keeps the coordinates text", page.locator("[data-test=static-map] canvas").count() >= 1 and page.get_by_test_id("coordinates").is_visible())
        box = page.get_by_test_id("static-map").bounding_box()
        check(f"[{tag}] item 4: the small map is about 160 px high", 140 <= box["height"] <= 180, str(box))
        check(f"[{tag}] item 4: no horizontal scroll", not overflow(page))
        shot(page, f"04-details-map-{tag}")
        ctx.close()

    # item 5: the outside-districts note and the geofence error name the user's districts
    for lang, width, theme in [("ar", 375, "light"), ("en", 1366, "light")]:
        tag = f"{lang}-{width}-{theme}"
        ctx, page = new_page(browser, lang, width, theme)
        login(page, "smoke_geo")
        out = info["assets"][f"SMK14 outside {RUN}"]
        page.goto(f"{BASE}/assets/{out['id']}")
        note = page.get_by_test_id("outside-districts")
        note.wait_for()
        name = info["etsalat"]["name_ar"] if lang == "ar" else (info["etsalat"].get("name_en") or info["etsalat"]["name_ar"])
        check(f"[{tag}] item 5: the outside-districts note names the district ({name})", name in note.inner_text(), note.inner_text())
        shot(page, f"04-outside-districts-{tag}")
        page.goto(f"{BASE}/assets/new")
        page.get_by_test_id("name").fill(f"SMK14 blocked {RUN}")
        page.get_by_test_id("category").select_option(index=1)
        page.get_by_test_id("status").locator("input, button, label").first.click()
        page.get_by_test_id("latitude").fill("26.2794")
        page.get_by_test_id("longitude").fill("50.2083")
        page.get_by_test_id("photo-input").set_input_files({"name": "p.png", "mimeType": "image/png", "buffer": s.png(70, 70, 70)})
        page.get_by_test_id("save").click()
        banner = page.get_by_test_id("geofence")
        banner.wait_for()
        check(f"[{tag}] item 5: the geofence message names the district ({name})", name in banner.inner_text(), banner.inner_text())
        shot(page, f"05-geofence-{tag}")
        ctx.close()

    # item 7: the English placeholder, and logout clears the search
    ctx, page = new_page(browser, "en", 1366, "light")
    login(page, ADMIN)
    page.goto(f"{BASE}/assets")
    box = page.locator("[data-test=search] input, input[type=search]").first
    box.wait_for()
    check("item 7: English search placeholder is 'Search number or name'", box.get_attribute("placeholder") == "Search number or name", str(box.get_attribute("placeholder")))
    box.fill("zzz-clears-on-logout")
    page.wait_for_timeout(700)
    page.get_by_test_id("account").first.click()
    page.get_by_test_id("logout").click()
    page.wait_for_url("**/login")
    page.get_by_test_id("username").fill(ADMIN)
    page.get_by_test_id("password").fill(PASSWORD)
    page.get_by_test_id("login-submit").click()
    page.wait_for_url(re.compile(r"/(map|assets)$"))  # login returns to the page that was open (US-001 AC5)
    page.goto(f"{BASE}/assets")
    box = page.locator("[data-test=search] input, input[type=search]").first
    box.wait_for()
    check("item 7: the search text is gone after logout and a new login", box.input_value() == "", box.input_value())
    ctx.close()


def clusters(browser) -> None:
    for lang, width, theme in [("ar", 375, "light"), ("en", 1366, "dark")]:
        tag = f"{lang}-{width}-{theme}"
        ctx, page = new_page(browser, lang, width, theme)
        login(page, ADMIN)
        page.goto(f"{BASE}/map")
        s.map_ready(page)
        page.wait_for_timeout(1000)
        check(f"[{tag}] item 6: the map with the cluster ring draws", page.locator(".mapview canvas").count() >= 1)
        shot(page, f"06-map-clusters-{tag}")
        ctx.close()


def cleanup(browser) -> None:
    ctx, page = new_page(browser, "en", 1366, "light")
    login(page, ADMIN)
    rows = api_json(ctx, f"/api/assets?q=SMK14")["assets"]
    for a in rows:
        ctx.request.delete(f"{BASE}/api/assets/{a['id']}", headers={"Origin": BASE})
    ctx.close()


def main() -> int:
    only_perf = "--perf" in sys.argv
    with sync_playwright() as p:
        p.selectors.set_test_id_attribute("data-test")
        browser = p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        if only_perf:
            s.perf(browser)
        else:
            cleanup(browser)  # leftovers of an earlier run would be flagged as nearby
            info = ensure_users(browser)
            for lang, width in [("ar", 375), ("en", 1366)]:
                for theme in ("light", "dark"):
                    dashboard(browser, lang, width, theme)
            dashboard_roles(browser)
            import_no_permission(browser)
            import_refused(browser)
            import_flow(browser, "en", 1366, "light", "smoke_de", False, info, 0)
            import_flow(browser, "ar", 375, "light", "smoke_de", False, info, 1)
            import_flow(browser, "ar", 375, "dark", ADMIN, False, info, 2)
            import_flow(browser, "en", 1366, "dark", "smoke_geo", True, info, 0)
            polish(browser, info)
            clusters(browser)
            cleanup(browser)
            s.no_key_check()
        browser.close()
    failed = [r for r in s.results if not r[1]]
    print(f"\n{len(s.results) - len(failed)} passed, {len(failed)} failed")
    real = [e for e in s.console_errors if not re.search(r"Failed to load resource|net::ERR|403|404", e)]
    print(f"console errors (other than failed network loads): {len(real)}")
    for e in real[:10]:
        print("  ", e[:200])
    (OUT / "smoke-results.json").write_text(json.dumps([{"check": n, "pass": ok, "detail": d} for n, ok, d in s.results], indent=1, ensure_ascii=False), encoding="utf-8")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
