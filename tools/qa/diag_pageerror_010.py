"""DEF-001 diagnostic (TASK-019): smoke_010 with the page error handler printing the page URL (PAGEERR-AT lines).
Same checks as smoke_010.py. Run: PYTHONIOENCODING=utf-8 .venv/Scripts/python.exe tools/qa/diag_pageerror_010.py
"""
"""TASK-010 smoke test against the running dev servers (API on :3000, web on :5173).

Logs in with the test admin from app/.env (SMOKE_USERNAME, SMOKE_PASSWORD; never printed) and checks:
  login screen, wrong password, users list, new-user form (geofence switch + district picker), categories list and
  dialog, the no-permission page for a Viewer and a Data Entry user, the role menus, language and theme switches.
Screenshots (AR 375 and EN 1366, light and dark) go to docs/05-testing/evidence/p04/task-010/.

Run from the repo root:  .venv/Scripts/python.exe tools/qa/smoke_010.py
"""
import pathlib
import sys

from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "docs/05-testing/evidence/p04/task-010"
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
USER, PASSWORD = ENV["SMOKE_USERNAME"], ENV["SMOKE_PASSWORD"]
results: list[tuple[str, bool, str]] = []
console_errors: list[str] = []


def check(name: str, ok: bool, detail: str = "") -> None:
    results.append((name, bool(ok), detail))
    print(("PASS " if ok else "FAIL ") + name + (f"  [{detail}]" if detail and not ok else ""))


def new_page(browser, lang: str, width: int, theme: str):
    height = 780 if width < 600 else 900
    ctx = browser.new_context(viewport={"width": width, "height": height}, locale="ar-SA" if lang == "ar" else "en-GB")
    ctx.add_init_script(f"if(!localStorage.getItem('ga-lang')){{localStorage.setItem('ga-lang','{lang}');localStorage.setItem('ga-theme','{theme}');}}")
    page = ctx.new_page()
    page.on("console", lambda m: m.type == "error" and console_errors.append(f"{m.text} @ {m.location}"))
    page.on("pageerror", lambda e: (console_errors.append(f"PAGEERR {e} URL {page.url}"), print("PAGEERR-AT", page.url, flush=True)))
    return ctx, page


def login(page, username: str, password: str) -> None:
    page.goto(f"{BASE}/login")
    page.get_by_test_id("username").fill(username)
    page.get_by_test_id("password").fill(password)
    page.get_by_test_id("login-submit").click()
    page.wait_for_url("**/map")
    page.wait_for_selector("[data-test=nav-phone], [data-test=nav-desktop]", state="attached")


def overflow(page) -> bool:
    return page.evaluate("document.documentElement.scrollWidth > document.documentElement.clientWidth + 1")


def seed_users(browser) -> None:
    """A Data Entry user, a Viewer and a user whose name contains HTML, so the lists look real. Existing ones are kept."""
    ctx, page = new_page(browser, "en", 1366, "light")
    login(page, USER, PASSWORD)
    for username, name, role in [
        ("smoke_de", "Khalid Al-Dosari", "data_entry"),
        ("smoke_viewer", "Sami Al-Shehri", "viewer"),
        ("smoke_sara", "<b>Sara</b>", "data_entry"),
    ]:
        r = ctx.request.post(
            f"{BASE}/api/users",
            data={"username": username, "full_name": name, "password": PASSWORD, "role": role, "geofence_on": False, "districts": []},
            headers={"Origin": BASE},
        )
        if r.status not in (201, 422):
            check(f"seed {username}", False, f"status {r.status}")
    ctx.close()


def shots_for(browser, lang: str, width: int, theme: str) -> None:
    tag = f"{lang}-{width}-{theme}"
    ctx, page = new_page(browser, lang, width, theme)
    dir_expected = "rtl" if lang == "ar" else "ltr"

    page.goto(f"{BASE}/login")
    page.get_by_test_id("login-form").wait_for()
    check(f"[{tag}] login: dir and lang", page.evaluate("document.documentElement.dir") == dir_expected and page.evaluate("document.documentElement.lang") == lang)
    check(f"[{tag}] login: theme applied", page.evaluate("document.documentElement.dataset.theme") == theme)
    check(f"[{tag}] login: language and theme switches visible", page.get_by_test_id("language-switch").is_visible() and page.get_by_test_id("theme-switch").is_visible())
    check(f"[{tag}] login: no horizontal scroll", not overflow(page))
    page.screenshot(path=str(OUT / f"01-login-{tag}.png"))

    # wrong password: one message, never says which field
    page.get_by_test_id("username").fill(USER)
    page.get_by_test_id("password").fill("wrong-password-1")
    page.get_by_test_id("login-submit").click()
    page.get_by_test_id("login-error").wait_for()
    expected = "اسم المستخدم أو كلمة المرور غير صحيحة." if lang == "ar" else "Incorrect username or password."
    check(f"[{tag}] login: wrong password message", page.get_by_test_id("login-error").inner_text().strip() == expected)
    if theme == "light":
        page.screenshot(path=str(OUT / f"01-login-error-{tag}.png"))

    login(page, USER, PASSWORD)
    check(f"[{tag}] login: lands on the map", page.url.endswith("/map"))

    # users list
    page.goto(f"{BASE}/users")
    page.get_by_test_id("add-user").wait_for()
    page.locator("[data-test=user-row]:visible").first.wait_for()
    check(f"[{tag}] users: list shows rows", page.get_by_test_id("user-row").count() >= 2)
    visible_rows = page.locator("[data-test=user-row]:visible").count()
    check(f"[{tag}] users: one set of rows per layout", visible_rows >= 2)
    check(f"[{tag}] users: name with HTML is literal text", "<b>Sara</b>" in page.locator("body").inner_text())
    check(f"[{tag}] users: no horizontal scroll", not overflow(page))
    check(f"[{tag}] users: admin sees all menu items (desktop) or More (phone)", (page.get_by_test_id("menu-item").count() == 7) if width >= 1024 else page.get_by_test_id("more").is_visible())
    page.screenshot(path=str(OUT / f"10-users-{tag}.png"))

    # new user form: geofence section only for Data Entry
    page.get_by_test_id("add-user").click()
    page.get_by_test_id("full-name").wait_for()
    check(f"[{tag}] user form: no geofence section before a role is chosen", page.get_by_test_id("geofence").count() == 0)
    page.get_by_role("radio", name="Data Entry" if lang == "en" else "مستخدم إدخال البيانات").check()
    page.get_by_test_id("geofence").wait_for()
    check(f"[{tag}] user form: geofence section for Data Entry", page.get_by_test_id("geofence").is_visible())
    page.get_by_test_id("geofence-switch").check()
    picker = page.get_by_test_id("district-picker")
    picker.wait_for()
    page.wait_for_timeout(500)
    boxes = picker.locator("input[type=checkbox]").count()
    check(f"[{tag}] user form: district list loaded or unavailable warning shown", boxes > 0 or page.get_by_test_id("state-error").count() > 0, f"boxes={boxes}")
    if boxes > 0:
        picker.locator("input[type=checkbox]").nth(0).check()
        picker.locator("input[type=checkbox]").nth(1).check()
        check(f"[{tag}] user form: chips for chosen districts", page.get_by_test_id("district-chip").count() == 2)
    check(f"[{tag}] user form: no horizontal scroll", not overflow(page))
    page.screenshot(path=str(OUT / f"10-user-form-geofence-{tag}.png"))
    # empty save shows errors, nothing created
    page.locator("[data-test=save]:visible").first.click()
    page.wait_for_timeout(300)
    check(f"[{tag}] user form: required errors shown", page.locator(".ferr:visible").count() >= 1)

    # categories
    page.goto(f"{BASE}/categories")
    page.get_by_test_id("add-category").wait_for()
    page.locator("[data-test=category-row]:visible").first.wait_for()
    check(f"[{tag}] categories: three seed categories listed", page.locator("[data-test=category-row]:visible").count() >= 3)
    check(f"[{tag}] categories: no horizontal scroll", not overflow(page))
    page.screenshot(path=str(OUT / f"07-categories-{tag}.png"))
    page.get_by_test_id("add-category").click()
    page.get_by_test_id("category-dialog").wait_for()
    page.get_by_test_id("name-en").fill("x" * 61)
    check(f"[{tag}] category dialog: Save disabled over 60 with the message", page.get_by_test_id("save").is_disabled() and page.locator("[data-test=state-error]").count() >= 1)
    page.wait_for_timeout(500)  # the dialog fades in
    page.screenshot(path=str(OUT / f"07-category-dialog-{tag}.png"))
    page.keyboard.press("Escape")
    check(f"[{tag}] category dialog: Esc closes it", page.get_by_test_id("category-dialog").count() == 0)

    # account menu
    page.locator("[data-test=account]:visible").first.click()
    page.get_by_test_id("account-menu").wait_for()
    check(f"[{tag}] account menu: theme, language and logout", page.get_by_test_id("theme-switch").is_visible() and page.get_by_test_id("logout").is_visible())
    page.wait_for_timeout(400)
    page.screenshot(path=str(OUT / f"02-account-menu-{tag}.png"))
    page.get_by_test_id("logout").click()
    page.get_by_test_id("login-form").wait_for()
    check(f"[{tag}] logout: back at login without the session-ended message", page.get_by_test_id("session-ended").count() == 0)
    ctx.close()


def role_checks(browser) -> None:
    for username, label in [("smoke_viewer", "Viewer"), ("smoke_de", "Data Entry")]:
        for lang, width, theme in [("ar", 375, "light"), ("en", 1366, "dark")]:
            tag = f"{label}-{lang}-{width}-{theme}"
            ctx, page = new_page(browser, lang, width, theme)
            login(page, username, PASSWORD)
            labels = [e.inner_text().strip() for e in page.get_by_test_id("menu-item").all()] if width >= 1024 else []
            if width >= 1024:
                expected = ["Map", "Assets"] if label == "Viewer" else ["Map", "Assets", "Import", "Categories"]
                check(f"[{tag}] menu shows only allowed items", labels == expected, str(labels))
            else:
                check(f"[{tag}] phone: More tab {'absent' if label == 'Viewer' else 'present'}", (page.get_by_test_id("more").count() == 0) == (label == "Viewer"))
            blocked = ["/users", "/dashboard", "/deleted"] if label == "Data Entry" else ["/users", "/categories", "/import", "/assets/new", "/dashboard"]
            for path in blocked:
                page.goto(f"{BASE}{path}")
                page.get_by_test_id("forbidden").wait_for()
                check(f"[{tag}] {path} shows the no-permission page", page.get_by_test_id("forbidden").is_visible() and page.get_by_test_id("add-user").count() == 0)
            # the server refuses too (direct API call)
            r = page.context.request.get(f"{BASE}/api/users")
            check(f"[{tag}] GET /api/users is 403", r.status == 403, str(r.status))
            if label == "Viewer":
                page.goto(f"{BASE}/users")
                page.get_by_test_id("forbidden").wait_for()
                page.screenshot(path=str(OUT / f"13-no-permission-{tag}.png"))
            ctx.close()


def logged_out_check(browser) -> None:
    ctx, page = new_page(browser, "en", 1366, "light")
    page.goto(f"{BASE}/users")
    page.get_by_test_id("login-form").wait_for()
    check("logged out: /users goes to login with the session-ended message", page.get_by_test_id("session-ended").is_visible())
    page.get_by_test_id("username").fill(USER)
    page.get_by_test_id("password").fill(PASSWORD)
    page.get_by_test_id("login-submit").click()
    page.get_by_test_id("add-user").wait_for()
    check("logged out: after login the user lands on the page they asked for", page.url.endswith("/users"))
    ctx.close()


def switches_check(browser) -> None:
    ctx, page = new_page(browser, "ar", 1366, "light")
    login(page, USER, PASSWORD)
    page.locator("[data-test=account]:visible").first.click()
    sw = page.get_by_test_id("theme-switch")
    sw.get_by_role("button", name="داكن").click()
    check("theme: dark applied and saved on the device", page.evaluate("document.documentElement.dataset.theme") == "dark" and page.evaluate("localStorage.getItem('ga-theme')") == "dark")
    sw.get_by_role("button", name="تلقائي").click()
    check("theme: System follows the device (light here)", page.evaluate("document.documentElement.dataset.theme") == "light")
    page.get_by_test_id("account-menu").get_by_role("button", name="English").click()
    check("language: switch to English flips to ltr", page.evaluate("document.documentElement.dir") == "ltr" and page.evaluate("localStorage.getItem('ga-lang')") == "en")
    page.reload()
    page.get_by_test_id("nav-desktop").wait_for()
    check("language: remembered after reload", page.evaluate("document.documentElement.lang") == "en")
    page.locator("[data-test=account]:visible").first.click()
    page.get_by_test_id("account-menu").get_by_role("button", name="العربية").click()
    ctx.close()


def flows_check(browser) -> None:
    """Real writes against the real API: create, edit, reset password, deactivate a user; add, edit, delete a category."""
    import time

    suffix = str(int(time.time()))[-6:]
    uname = f"smoke_g{suffix}"
    ctx, page = new_page(browser, "en", 1366, "light")
    login(page, USER, PASSWORD)
    page.goto(f"{BASE}/users/new")
    page.get_by_test_id("full-name").fill("Smoke Geo User")
    page.get_by_test_id("username").fill(uname.upper())  # upper case is accepted and stored in lower case
    page.get_by_test_id("password").fill(PASSWORD)
    page.get_by_role("radio", name="Data Entry").check()
    page.get_by_test_id("geofence-switch").check()
    picker = page.get_by_test_id("district-picker")
    picker.locator("input[type=checkbox]").nth(2).wait_for()
    picker.locator("input[type=checkbox]").nth(2).check()
    page.locator("[data-test=save]:visible").first.click()
    page.wait_for_url("**/users")
    page.locator("[data-test=user-row]:visible", has_text=uname).wait_for()
    check("flow: new geofenced user is created and the list shows it with a toast", page.get_by_test_id("toast").is_visible() and uname in page.locator("body").inner_text())
    check("flow: list shows geofencing on with 1 district", "Geofencing on: 1 districts" in page.locator("[data-test=user-row]:visible", has_text=uname).inner_text())

    page.locator("[data-test=user-row]:visible", has_text=uname).get_by_role("button", name="Edit").click()
    page.get_by_test_id("geofence").wait_for()
    check("flow: edit form keeps the district chip", page.get_by_test_id("district-chip").count() == 1)
    page.get_by_test_id("reset-password").click()
    page.get_by_test_id("new-password").fill("short")
    page.get_by_test_id("confirm-reset").click()
    check("flow: weak new password is refused in the dialog", page.get_by_test_id("reset-dialog").is_visible())
    page.get_by_test_id("new-password").fill(PASSWORD + "x")
    page.get_by_test_id("confirm-reset").click()
    page.wait_for_url("**/users")
    check("flow: password reset saved", page.get_by_test_id("toast").is_visible())

    page.locator("[data-test=user-row]:visible", has_text=uname).get_by_role("button", name="Edit").click()
    page.get_by_test_id("deactivate").click()
    page.get_by_test_id("deactivate-dialog").wait_for()
    page.get_by_test_id("confirm-deactivate").click()
    page.wait_for_url("**/users")
    check("flow: user deactivated", "Deactivated" in page.locator("[data-test=user-row]:visible", has_text=uname).inner_text())
    page.locator("[data-test=user-row]:visible", has_text=uname).get_by_role("button", name="Edit").click()
    page.get_by_test_id("reactivate").click()
    page.wait_for_url("**/users")
    check("flow: user reactivated", "Active" in page.locator("[data-test=user-row]:visible", has_text=uname).inner_text())

    # last-admin lock: smoke_admin is not the only admin in a shared dev database, so only check the lock when it is
    rows = page.locator("[data-test=user-row]:visible")
    admins = [r for r in rows.all() if "System Administrator" in r.inner_text() and "Active" in r.inner_text()]
    if len(admins) == 1:
        admins[0].get_by_role("button", name="Edit").click()
        page.get_by_test_id("last-admin-note").wait_for()
        check("flow: last active admin has the role lock and no Deactivate", page.get_by_test_id("deactivate").count() == 0)

    # categories
    cat = f"Smoke {suffix}"
    page.goto(f"{BASE}/categories")
    page.get_by_test_id("add-category").click()
    page.get_by_test_id("name-ar").fill(f"تصنيف {suffix}")
    page.get_by_test_id("name-en").fill(cat)
    page.get_by_test_id("distance").fill("25")
    page.get_by_test_id("save").click()
    page.get_by_test_id("toast").wait_for()
    row = page.locator("[data-test=category-row]:visible", has_text=cat)
    row.wait_for()
    check("flow: new category listed with 25 m", row.count() == 1 and "25 m" in row.inner_text())
    page.get_by_test_id("add-category").click()
    page.get_by_test_id("name-ar").fill(f"تصنيف {suffix}")
    page.get_by_test_id("name-en").fill(cat.upper())
    page.get_by_test_id("save").click()
    page.get_by_test_id("category-dialog").locator(".ferr").first.wait_for()
    check("flow: duplicate name shows msg.category_exists", "already exists" in page.get_by_test_id("category-dialog").inner_text())
    page.keyboard.press("Escape")
    row.get_by_role("button", name="Edit").click()
    page.get_by_test_id("distance").fill("٣٠")  # Arabic-Indic digits
    page.get_by_test_id("save").click()
    page.get_by_test_id("toast").wait_for()
    page.wait_for_function("document.body.innerText.includes('30 m')")
    check("flow: distance typed in Arabic digits saved as 30", "30 m" in page.locator("[data-test=category-row]:visible", has_text=cat).inner_text())
    page.locator("[data-test=category-row]:visible", has_text=cat).get_by_role("button", name="Edit").click()
    page.get_by_test_id("delete").click()
    page.get_by_test_id("delete-dialog").wait_for()
    check("flow: delete confirmation focuses Cancel", page.evaluate("document.activeElement.textContent") == "Cancel")
    page.get_by_test_id("confirm-delete").click()
    page.wait_for_timeout(600)
    check("flow: unused category deleted", page.locator("[data-test=category-row]:visible", has_text=cat).count() == 0)
    ctx.close()


def main() -> int:
    with sync_playwright() as p:
        p.selectors.set_test_id_attribute("data-test")
        browser = p.chromium.launch()
        seed_users(browser)
        for lang, width in [("ar", 375), ("en", 1366)]:
            for theme in ["light", "dark"]:
                shots_for(browser, lang, width, theme)
        role_checks(browser)
        logged_out_check(browser)
        flows_check(browser)
        switches_check(browser)
        browser.close()
    print("RAW", [repr(e)[:700] for e in console_errors if "401" not in e and "403" not in e and "Failed to load resource" not in e][:4], flush=True)
    real_errors = [e for e in console_errors if "401" not in e and "403" not in e and "Failed to load resource" not in e]
    check("no console errors on any page", not real_errors, "; ".join(real_errors[:3]))
    failed = [r for r in results if not r[1]]
    print(f"\n{len(results) - len(failed)} passed, {len(failed)} failed; screenshots in {OUT}")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
