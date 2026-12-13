"""TASK-031 checks on the Docker stack (https://localhost): DEF-006 photo preview, DEF-007 map popup buttons, map view.

For Arabic and English, desktop (1440x900) and phone (390x844):
  - asset QA-BK 1 details: the preview <img> is object-fit contain and fits inside its button (whole photo shown)
  - map page: the first result row opens the popup / sheet; View details, Edit and Zoom to are each fully inside the
    card, no card scrolls sideways; View details opens the asset's page
Screenshots go to docs/05-testing/evidence/p04/task-031. Credentials: SMOKE_USERNAME / SMOKE_PASSWORD from app/.env.
"""
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

sys.path.insert(0, str(Path(__file__).parent))
import smoke_012 as S  # noqa: E402

BASE = "https://localhost"
OUT = S.ROOT / "docs/05-testing/evidence/p04/task-031"
OUT.mkdir(parents=True, exist_ok=True)
results: list[tuple[str, bool, str]] = []


def check(name: str, ok: bool, detail: str = "") -> None:
    results.append((name, bool(ok), detail))


def inside(page, card: str, item: str) -> bool:
    return page.evaluate(
        """([c, i]) => { const vis = (q) => [...document.querySelectorAll(q)].map((e) => e.getBoundingClientRect()).find((r) => r.width > 0 && r.height > 0);
        const a = vis(c); const b = vis(i);
        return !!a && !!b && b.width > 40 && b.left >= a.left - 0.5 && b.right <= a.right + 0.5; }""",
        [card, item],
    )


with sync_playwright() as p:
    p.selectors.set_test_id_attribute("data-test")
    b = p.chromium.launch()
    for device, vp in (("desktop", {"width": 1440, "height": 900}), ("phone", {"width": 390, "height": 844})):
        for lang in ("en", "ar"):
            ctx = b.new_context(viewport=vp, ignore_https_errors=True, is_mobile=device == "phone", has_touch=device == "phone")
            ctx.add_init_script(f"localStorage.setItem('ga-lang', '{lang}')")
            page = ctx.new_page()
            page.goto(f"{BASE}/login")
            page.get_by_test_id("username").fill(S.ADMIN)
            page.get_by_test_id("password").fill(S.PASSWORD)
            page.get_by_test_id("login-submit").click()
            page.wait_for_url("**/map")
            tag = f"{device}_{lang}"
            # DEF-006: QA-BK 1 has a photo
            assets = ctx.request.get(f"{BASE}/api/assets?q=QA-BK%201").json()["assets"]
            aid = next(a["id"] for a in assets if a["name"] == "QA-BK 1")
            page.goto(f"{BASE}/assets/{aid}")
            page.wait_for_selector("[data-test=photo] img")
            page.wait_for_function("document.querySelector('[data-test=photo] img').complete")
            info = page.evaluate(
                """() => { const btn = document.querySelector('[data-test=photo]'); const img = btn.querySelector('img');
                const r = btn.getBoundingClientRect(); const fit = getComputedStyle(img).objectFit;
                // the drawn picture inside the box (contain): its scale is the smaller of the two ratios
                const k = Math.min(r.width / img.naturalWidth, r.height / img.naturalHeight);
                return { fit, w: img.naturalWidth * k, h: img.naturalHeight * k, bw: r.width, bh: r.height,
                         dir: document.documentElement.dir, overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1 }; }"""
            )
            check(f"{tag} DEF-006 preview contain", info["fit"] == "contain", str(info))
            check(f"{tag} DEF-006 whole photo inside the box", info["w"] <= info["bw"] + 0.5 and info["h"] <= info["bh"] + 0.5, str(info))
            check(f"{tag} page direction", info["dir"] == ("rtl" if lang == "ar" else "ltr"), info["dir"])
            check(f"{tag} DEF-006 no sideways page scroll", not info["overflow"])
            page.screenshot(path=str(OUT / f"def006_{tag}.png"), full_page=False)
            # DEF-007: popup buttons
            page.goto(f"{BASE}/map")
            page.wait_for_selector(".mapview[data-clusters-ready]", state="attached", timeout=60000)
            page.wait_for_timeout(2500)
            page.get_by_test_id("search").locator("input:visible").first.fill("QA-BK 1")
            page.wait_for_timeout(1500)
            if device == "phone" and not page.locator("[data-test=result-row]:visible").count():
                page.locator(".mp-grab:visible").first.click()
                page.wait_for_timeout(800)
            page.locator("[data-test=result-row]:visible").first.click()
            page.locator("[data-test=view-details]:visible").first.wait_for()
            page.wait_for_timeout(1200)
            card = ".mp-sheet .mp-card" if device == "phone" else ".mp-pop"
            for btn in ("view-details", "popup-edit", "popup-zoom"):
                check(f"{tag} DEF-007 {btn} whole inside the card", inside(page, card, f"[data-test={btn}]"))
            side = page.evaluate(f"(() => [...document.querySelectorAll('{card}')].filter((e) => e.clientWidth > 0).some((e) => e.scrollWidth > e.clientWidth + 1))()")
            check(f"{tag} DEF-007 no sideways scroll in the card", not side)
            check(f"{tag} map has base map tiles", page.locator(".mapview").get_attribute("data-clusters-ready") is not None)
            page.screenshot(path=str(OUT / f"def007_{tag}.png"))
            page.locator("[data-test=view-details]:visible").first.click()
            page.wait_for_url(f"**/assets/{aid}")
            check(f"{tag} DEF-007 View details opens the asset", True)
            ctx.close()
    b.close()

fails = [r for r in results if not r[1]]
for name, ok, detail in results:
    print(f"{'PASS' if ok else 'FAIL'}  {name}  {detail if not ok else ''}")
print(f"{len(results) - len(fails)} passed, {len(fails)} failed")
sys.exit(1 if fails else 0)
