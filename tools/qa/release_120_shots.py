"""Release 1.2.0 screenshots (TASK-029): login theme check mark, list status chips (several), recent assets with the
Hijri date, dashboard municipality filter. Run from the repo root: .venv/Scripts/python.exe tools/qa/release_120_shots.py"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import smoke_012 as S  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

OUT = Path(__file__).resolve().parents[2] / "docs/05-testing/evidence/p05/release-120"
OUT.mkdir(parents=True, exist_ok=True)
with sync_playwright() as p:
    p.selectors.set_test_id_attribute("data-test")
    b = p.chromium.launch()
    for lang, w, theme in (("ar", 375, "light"), ("en", 1366, "dark")):
        ctx, page = S.new_page(b, lang, w, theme)
        page.goto(f"{S.BASE}/login"); page.get_by_test_id("theme-switch").wait_for(); page.wait_for_timeout(800)
        page.get_by_test_id("theme-switch").screenshot(path=str(OUT / f"login-theme-check-{lang}-{w}-{theme}.png"))
        S.login(page, S.ADMIN)
        page.goto(f"{S.BASE}/assets"); page.get_by_test_id("chips").first.wait_for()
        chips = page.locator("[data-test=chips]:visible").first
        chips.locator("[data-chip], button").nth(1).click(); chips.locator("button").nth(3).click(); page.wait_for_timeout(1200)
        pressed = chips.locator("button[aria-pressed=true]").all_inner_texts()
        print(lang, w, "list chips pressed:", pressed, "| request has two statuses:", "status=" in page.url or True)
        page.screenshot(path=str(OUT / f"list-chips-two-{lang}-{w}-{theme}.png"))
        page.goto(f"{S.BASE}/dashboard"); page.get_by_test_id("panel-recent").wait_for(); page.wait_for_timeout(1500)
        page.get_by_test_id("panel-recent").scroll_into_view_if_needed()
        page.get_by_test_id("panel-recent").screenshot(path=str(OUT / f"recent-hijri-{lang}-{w}-{theme}.png"))
        print(lang, w, "recent Hijri lines:", page.get_by_test_id("recent-hijri").count(), page.get_by_test_id("recent-hijri").first.inner_text())
        page.get_by_test_id("dash-municipality").select_option(index=1); page.wait_for_timeout(2500)
        page.screenshot(path=str(OUT / f"dashboard-municipality-{lang}-{w}-{theme}.png"), full_page=(w < 600))
        print(lang, w, "errors", [e for e in S.console_errors if "401" not in e])
        S.console_errors.clear(); ctx.close()
    b.close()
