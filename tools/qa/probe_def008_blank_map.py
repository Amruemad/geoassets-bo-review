"""DEF-008 probe: is the base map drawn after moving between pages in the app (no page reload)?

Logs in on the Docker stack (https://localhost, SMOKE_USERNAME / SMOKE_PASSWORD from app/.env, never printed), then
goes Map -> <other page> -> Map many times, with slow and fast clicks, and after each return looks at the map:
the number of distinct colours in a strip of the map with no markers (a blank base map is one flat beige colour).
Usage:  .venv\\Scripts\\python tools/qa/probe_def008_blank_map.py [rounds] [tag]   (tag prefixes the screenshots of blank rounds)
"""
import base64
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

sys.path.insert(0, str(Path(__file__).parent))
import smoke_012 as S  # noqa: E402

BASE = "https://localhost"
ROUNDS = int(sys.argv[1]) if len(sys.argv) > 1 else 12
TAG = sys.argv[2] if len(sys.argv) > 2 else "run"
OUT = S.ROOT / "docs/05-testing/evidence/p04/task-031"
OUT.mkdir(parents=True, exist_ok=True)
PAGES = ["assets", "dashboard", "categories", "import", "users"]


def colours(page) -> int:
    box = page.locator(".mapview").bounding_box()
    png = page.screenshot(clip={"x": box["x"] + 120, "y": box["y"] + box["height"] - 160, "width": 260, "height": 100})
    # Decoded in the page (no image library needed): colours rounded to 16 levels per channel, then counted.
    return page.evaluate(
        """async (b64) => { const i = new Image(); i.src = 'data:image/png;base64,' + b64; await i.decode();
        const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d');
        x.drawImage(i, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data; const s = new Set();
        for (let k = 0; k < d.length; k += 4) s.add((d[k] >> 4) + ',' + (d[k + 1] >> 4) + ',' + (d[k + 2] >> 4)); return s.size; }""",
        base64.b64encode(png).decode(),
    )


with sync_playwright() as p:
    p.selectors.set_test_id_attribute("data-test")
    b = p.chromium.launch()
    page = b.new_page(viewport={"width": 1440, "height": 900}, ignore_https_errors=True)
    log: list[str] = []
    page.on("console", lambda m: log.append(f"console {m.type}: {m.text[:200]}"))
    page.on("pageerror", lambda e: log.append(f"pageerror: {str(e)[:200]}"))
    page.on("requestfailed", lambda r: log.append(f"failed: {r.url[:120]} {r.failure}"))
    page.on("response", lambda r: log.append(f"{r.status} {r.url[:120]}") if ("arcgis" in r.url and "arcgis-assets" not in r.url) else None)
    page.goto(f"{BASE}/login")
    page.get_by_test_id("username").fill(S.ADMIN)
    page.get_by_test_id("password").fill(S.PASSWORD)
    page.get_by_test_id("login-submit").click()
    page.wait_for_url("**/map")
    blank = 0
    for i in range(ROUNDS):
        other = PAGES[i % len(PAGES)]
        fast = i % 2 == 1
        page.locator(f"[data-test=nav-desktop] a[href='/{other}']").first.click()
        page.wait_for_url(f"**/{other}*")
        if not fast:
            page.wait_for_timeout(1500)
        log.clear()
        page.locator("[data-test=nav-desktop] a[href='/map']").first.click()
        page.wait_for_selector(".mapview[data-clusters-ready]", state="attached", timeout=30000)
        page.wait_for_timeout(4000)  # tiles
        n = colours(page)
        ok = n > 4
        blank += 0 if ok else 1
        if not ok:
            page.screenshot(path=str(OUT / f"{TAG}_blank_round_{i}.png"))
            notice = page.locator("[role=status], .toast, .mp-toast").all_inner_texts()
            (OUT / f"{TAG}_blank_round_{i}.log").write_text("notice: " + repr(notice) + "\n" + "\n".join(log), encoding="utf-8")
        print(f"round {i:2} via /{other:10} {'fast' if fast else 'slow'}: {n:3} colours {'OK' if ok else 'BLANK'}")
    print(f"blank: {blank} of {ROUNDS}")
    b.close()
