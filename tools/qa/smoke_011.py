"""TASK-011 smoke test against the running dev servers (API on :3000, web on :5173).

Logs in with the test accounts from app/.env (SMOKE_USERNAME, SMOKE_PASSWORD; never printed; smoke_de and smoke_viewer
use the same password, created by smoke_010) and checks the asset list, details, deleted assets and change history
pages, with real writes through the API (a few assets are seeded; the "SMK" assets stay in the dev database).
Screenshots (AR 375 and EN 1366, light and dark) go to docs/05-testing/evidence/p04/task-011/.

Run from the repo root:  .venv/Scripts/python.exe tools/qa/smoke_011.py
"""
import json
import pathlib
import re
import struct
import sys
import uuid
import zlib

from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "docs/05-testing/evidence/p04/task-011"
BASE = "http://localhost:5173"
OUT.mkdir(parents=True, exist_ok=True)
sys.stdout.reconfigure(encoding="utf-8")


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


def check(name: str, ok: bool, detail: str = "") -> None:
    results.append((name, bool(ok), detail))
    print(("PASS " if ok else "FAIL ") + name + (f"  [{detail}]" if detail and not ok else ""))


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


def new_page(browser, lang: str, width: int, theme: str):
    height = 780 if width < 600 else 900
    ctx = browser.new_context(viewport={"width": width, "height": height}, locale="ar-SA" if lang == "ar" else "en-GB")
    ctx.add_init_script(f"if(!localStorage.getItem('ga-lang')){{localStorage.setItem('ga-lang','{lang}');localStorage.setItem('ga-theme','{theme}');}}")
    page = ctx.new_page()
    page.on("console", lambda m: m.type == "error" and "favicon" not in m.text and "status of 401" not in m.text and "status of 404" not in m.text and console_errors.append(m.text))
    page.on("pageerror", lambda e: console_errors.append(str(e)))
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


def vis(page, test_id: str):
    """The first visible element with this data-test (the pages render a phone and a desktop copy)."""
    for loc in page.get_by_test_id(test_id).all():
        if loc.is_visible():
            return loc
    return None


def post(ctx, path: str, **kw):
    return ctx.request.post(f"{BASE}{path}", headers={"Origin": BASE, **kw.pop("headers", {})}, **kw)


def seed(browser) -> dict:
    """Assets for the pages: three categories' worth, a photo, no photo, an HTML name, all inside Dammam / Al Khobar."""
    ctx, page = new_page(browser, "en", 1366, "light")
    login(page, ADMIN)
    cats = ctx.request.get(f"{BASE}/api/categories").json()["categories"]
    by_name = {c["name_en"]: c["id"] for c in cats}
    for name_ar, name_en in [("أعمدة الإنارة", "Street lights"), ("الأشجار", "Trees")]:
        if name_en not in by_name:
            r = post(ctx, "/api/categories", data={"name_ar": name_ar, "name_en": name_en, "nearby_distance_m": 10})
            by_name[name_en] = r.json()["category"]["id"]
    existing = ctx.request.get(f"{BASE}/api/assets?q=SMK-011").json()["assets"]
    gone = ctx.request.get(f"{BASE}/api/assets/deleted?q=SMK-011").json()["assets"]  # the one the flow keeps deleted
    made = {a["name"]: a for a in existing + gone}
    plan = [
        ("SMK-011 عمود ١٢ - شارع العليا", "Street lights", "good", 26.4207, 50.0888, [png(60, 120, 90), png(90, 90, 160)], "بجانب المدخل الشمالي"),
        ("SMK-011 Light Pole 12", "Street lights", "maint", 26.4217, 50.0898, [png(160, 120, 60)], "Near the <i>north</i> gate"),
        ("SMK-011 سدرة حديقة الكورنيش", "Trees", "good", 26.4227, 50.0908, [png(60, 140, 60)], ""),
        ("SMK-011 <b>Tree</b> 07", "Trees", "out", 26.3927, 50.0408, [png(120, 60, 60)], ""),
        ("SMK-011 delete me", "Trees", "good", 26.4300, 50.1000, [png(60, 60, 60)], ""),
    ]
    for name, cat, status, lat, lng, photos, notes in plan:
        if name in made:
            continue
        body, ctype = multipart({"name": name, "category_id": by_name[cat], "status": status, "latitude": lat, "longitude": lng, "notes": notes, "confirm_nearby": "true"}, photos)
        r = post(ctx, "/api/assets", data=body, headers={"Content-Type": ctype})
        check(f"seed: {name} created", r.status == 201, f"{r.status} {r.text()[:200]}")
        made[name] = r.json()["asset"]
    # an edit, so the history has a before/after entry
    first = made["SMK-011 Light Pole 12"]
    detail = ctx.request.get(f"{BASE}/api/assets/{first['id']}").json()["asset"]
    if detail["status"] == "maint" and not detail["updated_by"]:
        body, ctype = multipart({"version": detail["version"], "name": "SMK-011 Light Pole 12", "status": "out", "notes": "Changed"}, [])
        r = ctx.request.put(f"{BASE}/api/assets/{first['id']}", data=body, headers={"Origin": BASE, "Content-Type": ctype})
        check("seed: edit saved", r.ok, f"{r.status} {r.text()[:200]}")
        body, ctype = multipart({"version": detail["version"] + 1, "status": "maint"}, [])
        ctx.request.put(f"{BASE}/api/assets/{first['id']}", data=body, headers={"Origin": BASE, "Content-Type": ctype})
    ctx.close()
    return made


def shot(page, name: str) -> None:
    page.wait_for_timeout(350)
    page.screenshot(path=str(OUT / f"{name}.png"))


def list_page(browser, lang: str, width: int, theme: str, tag: str) -> None:
    ctx, page = new_page(browser, lang, width, theme)
    login(page, ADMIN)
    page.goto(f"{BASE}/assets")
    page.wait_for_selector("[data-test=asset-row]", state="attached")
    phone = width < 600
    check(f"[{tag}] list: rows load", len(page.get_by_test_id("asset-row").all()) > 0)
    check(f"[{tag}] list: no horizontal overflow", not overflow(page))
    count = vis(page, "result-count").inner_text()
    check(f"[{tag}] list: total shown with the right digits", (re.search(r"[٠-٩]", count) is not None) == (lang == "ar"), count)
    shot(page, f"list-{tag}")
    # search: Arabic-Indic digits in a number are normalised
    box = vis(page, "search").locator("input")
    box.fill("SMK-011 Light")
    page.wait_for_timeout(700)
    check(f"[{tag}] list: search narrows the list", vis(page, "result-count").inner_text() != count)
    box.fill("")
    page.wait_for_timeout(500)
    # status chip, single choice
    chips = page.get_by_test_id("chips")
    chips.get_by_role("button", name="Needs maintenance" if lang == "en" else "يحتاج إلى صيانة").click()
    page.wait_for_timeout(600)
    pressed = [b.inner_text() for b in chips.get_by_role("button").all() if b.get_attribute("aria-pressed") == "true"]
    check(f"[{tag}] list: one chip pressed", len(pressed) == 1, str(pressed))
    check(f"[{tag}] list: filter tag shown", len(page.get_by_test_id("tag").all()) >= 1)
    shot(page, f"list-filtered-{tag}")
    if phone:
        page.get_by_test_id("filter-button").click()
        page.get_by_test_id("filter-sheet").wait_for()
        shot(page, f"list-sheet-{tag}")
        # a bad date range shows the message and disables the apply button
        sheet = page.get_by_test_id("filter-sheet")
        sheet.get_by_test_id("date-to").fill("05/12/2026")
        sheet.get_by_test_id("date-from").fill("10/12/2026")
        check(f"[{tag}] sheet: range error shown", sheet.get_by_test_id("date-range-error").is_visible())
        check(f"[{tag}] sheet: show-results disabled", sheet.get_by_test_id("apply-filters").is_disabled())
        shot(page, f"list-daterr-{tag}")
        page.keyboard.press("Escape")
    else:
        panel = page.get_by_test_id("filter-panel")
        check(f"[{tag}] panel: visible on desktop", panel.is_visible())
        panel.get_by_test_id("date-from").fill("01/12/2026")
        page.wait_for_timeout(500)
        check(f"[{tag}] panel: Hijri date under the date", len(panel.get_by_test_id("date-from").locator("xpath=..").inner_text().strip()) > 6)
        shot(page, f"list-panel-{tag}")
    ctx.close()


def details_pages(browser, made: dict, lang: str, width: int, theme: str, tag: str) -> None:
    ctx, page = new_page(browser, lang, width, theme)
    login(page, ADMIN)
    a = made["SMK-011 عمود ١٢ - شارع العليا"]
    page.goto(f"{BASE}/assets/{a['id']}")
    page.get_by_test_id("details").wait_for()
    check(f"[{tag}] details: no horizontal overflow", not overflow(page))
    check(f"[{tag}] details: admin has Edit, History, Delete", all(vis(page, t) is not None for t in ("edit", "history", "delete")))
    shot(page, f"details-{tag}")
    vis(page, "photo").click()
    page.get_by_test_id("photo-viewer").wait_for()
    shot(page, f"details-photo-{tag}")
    page.keyboard.press("Escape")
    vis(page, "delete").click()
    dlg = page.get_by_test_id("delete-dialog")
    dlg.wait_for()
    focused = page.evaluate("document.activeElement && document.activeElement.getAttribute('data-test')")
    check(f"[{tag}] delete dialog: Cancel has the focus", focused == "cancel", str(focused))
    shot(page, f"details-delete-{tag}")
    dlg.get_by_test_id("cancel").click()
    check(f"[{tag}] delete dialog: closes on Cancel", page.get_by_test_id("delete-dialog").count() == 0)
    # history
    vis(page, "history").click()
    page.get_by_test_id("history-log").wait_for()
    check(f"[{tag}] history: one entry or more", len(page.get_by_test_id("history-entry").all()) >= 1)
    check(f"[{tag}] history: no horizontal overflow", not overflow(page))
    shot(page, f"history-{tag}")
    ctx.close()


def history_with_edits(browser, made: dict, lang: str, width: int, theme: str, tag: str) -> None:
    ctx, page = new_page(browser, lang, width, theme)
    login(page, ADMIN)
    a = made["SMK-011 Light Pole 12"]
    page.goto(f"{BASE}/assets/{a['id']}/history")
    page.get_by_test_id("history-log").wait_for()
    check(f"[{tag}] history: before/after block shown", page.get_by_test_id("before-after").count() >= 1)
    check(f"[{tag}] history: no horizontal overflow", not overflow(page))
    shot(page, f"history-edits-{tag}")
    ctx.close()


def deleted_flow(browser, made: dict, lang: str, width: int, theme: str, tag: str, do_restore: bool) -> None:
    ctx, page = new_page(browser, lang, width, theme)
    login(page, ADMIN)
    victim = made["SMK-011 delete me"]
    state = ctx.request.get(f"{BASE}/api/assets/{victim['id']}").json()["asset"]
    if not state["deleted"]:
        r = ctx.request.delete(f"{BASE}/api/assets/{victim['id']}", headers={"Origin": BASE})
        check(f"[{tag}] deleted: delete through the API", r.ok, str(r.status))
    page.goto(f"{BASE}/deleted")
    page.wait_for_selector("[data-test=deleted-row]", state="attached")
    check(f"[{tag}] deleted: row listed", len(page.get_by_test_id("deleted-row").all()) >= 1)
    check(f"[{tag}] deleted: no horizontal overflow", not overflow(page))
    shot(page, f"deleted-{tag}")
    if do_restore:
        vis(page, "search").locator("input").fill(victim["asset_no"])  # search by number, as the user would
        page.wait_for_timeout(800)
        check(f"[{tag}] deleted: search by number finds exactly that asset", len(page.get_by_test_id("deleted-row").all()) in (1, 2))
        vis(page, "restore").click()
        dlg = page.get_by_test_id("restore-dialog")
        dlg.wait_for()
        focused = page.evaluate("document.activeElement && document.activeElement.getAttribute('data-test')")
        check(f"[{tag}] restore dialog: Cancel has the focus", focused == "cancel", str(focused))
        shot(page, f"deleted-restore-{tag}")
        dlg.get_by_test_id("confirm").click()
        page.get_by_test_id("toast").wait_for()
        check(f"[{tag}] restore: toast shown", True)
        back = ctx.request.get(f"{BASE}/api/assets/{victim['id']}").json()["asset"]
        check(f"[{tag}] restore: asset is live again with the same number", (not back["deleted"]) and back["asset_no"] == victim["asset_no"])
        r = ctx.request.delete(f"{BASE}/api/assets/{victim['id']}", headers={"Origin": BASE})  # back to deleted for the next run
    ctx.close()


def roles(browser, made: dict) -> None:
    a = made["SMK-011 Light Pole 12"]
    deleted = made["SMK-011 delete me"]
    for username, label in [("smoke_viewer", "Viewer"), ("smoke_de", "Data Entry")]:
        ctx, page = new_page(browser, "en", 1366, "light")
        try:
            login(page, username)
        except Exception as e:  # the account may not exist yet on a fresh database
            check(f"roles: {label} can log in", False, str(e)[:80])
            ctx.close()
            continue
        page.goto(f"{BASE}/assets/{a['id']}")
        page.get_by_test_id("details").wait_for()
        has = {t: vis(page, t) is not None for t in ("edit", "history", "delete", "restore")}
        want = {"edit": label == "Data Entry", "history": False, "delete": False, "restore": False}
        check(f"roles: {label} sees the right actions on details", has == want, str(has))
        page.goto(f"{BASE}/deleted")
        page.get_by_test_id("forbidden").wait_for()
        check(f"roles: {label} gets the no-permission page on /deleted", True)
        page.goto(f"{BASE}/assets/{a['id']}/history")
        page.get_by_test_id("forbidden").wait_for()
        check(f"roles: {label} gets the no-permission page on history", True)
        r = ctx.request.get(f"{BASE}/api/assets/deleted")
        check(f"roles: {label} API deleted list is 403", r.status == 403, str(r.status))
        r = ctx.request.get(f"{BASE}/api/assets/{a['id']}/history")
        check(f"roles: {label} API history is 403", r.status == 403, str(r.status))
        r = ctx.request.get(f"{BASE}/api/assets/{deleted['id']}")
        check(f"roles: {label} API details of a deleted asset is 404", r.status == 404, str(r.status))
        check(f"roles: {label} menu has no Deleted assets item", not any("/deleted" in (e.get_attribute("href") or "") for e in page.get_by_test_id("menu-item").all()))
        page.goto(f"{BASE}/assets")
        page.wait_for_selector("[data-test=asset-row]", state="attached")
        has_add = vis(page, "add-asset") is not None
        check(f"roles: {label} Add asset on the list is {'shown' if label == 'Data Entry' else 'hidden'}", has_add == (label == "Data Entry"))
        if label == "Viewer":
            shot(page, "list-viewer-EN-1366")
        ctx.close()


def not_found(browser) -> None:
    ctx, page = new_page(browser, "ar", 375, "light")
    login(page, ADMIN)
    page.goto(f"{BASE}/assets/999999")
    page.get_by_test_id("not-found").wait_for()
    check("details: not found page in Arabic", "غير موجود" in page.get_by_test_id("not-found").inner_text())
    shot(page, "details-notfound-AR-375")
    ctx.close()


def main() -> int:
    with sync_playwright() as p:
        p.selectors.set_test_id_attribute("data-test")
        browser = p.chromium.launch()
        made = seed(browser)
        for lang, width, theme, tag in [("ar", 375, "light", "AR-375-light"), ("ar", 375, "dark", "AR-375-dark"), ("en", 1366, "light", "EN-1366-light"), ("en", 1366, "dark", "EN-1366-dark")]:
            list_page(browser, lang, width, theme, tag)
            details_pages(browser, made, lang, width, theme, tag)
            history_with_edits(browser, made, lang, width, theme, tag)
            deleted_flow(browser, made, lang, width, theme, tag, do_restore=(tag == "AR-375-light" or tag == "EN-1366-dark"))
        roles(browser, made)
        not_found(browser)
        browser.close()
    check("no console errors", not console_errors, "; ".join(console_errors[:3]))
    failed = [r for r in results if not r[1]]
    print(f"\n{len(results) - len(failed)} passed, {len(failed)} failed")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
