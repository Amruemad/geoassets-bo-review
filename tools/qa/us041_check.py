"""US-041 (TC-320…TC-322): a geofenced Data Entry user's districts outlined on the asset form map, AR 375 and EN 1366;
the admin sees no outline. Makes or reuses the user qa110_us041 (2 Dammam districts) with a random password that is
never printed, and deactivates it at the end. Run from the repo root: .venv/Scripts/python.exe tools/qa/us041_check.py
"""
import sys, secrets, string
sys.path.insert(0, str(__import__("pathlib").Path(__file__).parent))
from playwright.sync_api import sync_playwright
import smoke_012 as s
from pathlib import Path
SP = str(Path(__file__).resolve().parents[2] / "docs/05-testing/evidence/p05/release-120")
Path(SP).mkdir(parents=True, exist_ok=True)
pw = "Qa!" + "".join(secrets.choice(string.ascii_letters + string.digits) for _ in range(14)) + "9a"
with sync_playwright() as p:
    p.selectors.set_test_id_attribute("data-test"); b = p.chromium.launch()
    ctx, page = s.new_page(b, "en", 1366, "light"); s.login(page, s.ADMIN)
    js = """async ([pw]) => {
      const j = (r) => r.json();
      const ds = (await j(await fetch('/api/boundaries?layer=district'))).boundaries.filter(d => d.muni_code === '10506').slice(0, 2);
      const users = (await j(await fetch('/api/users'))).users || [];
      let u = users.find(x => x.username === 'qa110_us041');
      const body = { username: 'qa110_us041', full_name: 'QA110 US-041', role: 'data_entry', language: 'ar', geofence_on: true, districts: ds.map(d => d.id), password: pw, active: true };
      let r;
      if (u) { r = await fetch('/api/users/' + u.id, { method: 'PUT', headers: {'content-type':'application/json'}, body: JSON.stringify({ ...body, password: undefined }) });
               await fetch('/api/users/' + u.id + '/password', { method: 'POST', headers: {'content-type':'application/json'}, body: JSON.stringify({ password: pw }) }); }
      else r = await fetch('/api/users', { method: 'POST', headers: {'content-type':'application/json'}, body: JSON.stringify(body) });
      const out = await r.json();
      return { status: r.status, id: (out.user || out).id, code: out.code, districts: ds.map(d => d.name_en) };
    }"""
    res = page.evaluate(js, [pw]); print("user", {k: v for k, v in res.items()})
    uid = res["id"]
    for lang, w in (("ar", 375), ("en", 1366)):
        c2, pg = s.new_page(b, lang, w, "light")
        s.login(pg, "qa110_us041", pw)
        pg.goto(s.BASE + "/assets/new")
        if w < 768: pg.wait_for_timeout(1500); pg.get_by_test_id("set-on-map").click()
        try:
            pg.wait_for_selector("[data-own-districts]", state="attached", timeout=15000)
        except Exception:
            print("pickers", pg.locator("[data-test=picker-map]").count(), pg.evaluate("[...document.querySelectorAll('[data-test=picker-map]')].map(e => e.outerHTML.slice(0,200))"))
            pg.screenshot(path=SP + "\\TC-320-debug.png"); raise
        print(lang, w, "own districts:", pg.locator("[data-own-districts]").first.get_attribute("data-own-districts"), "| errors", [e for e in s.console_errors if "401" not in e])
        pg.wait_for_timeout(8000); pg.screenshot(path=SP + f"\\TC-320-us041-{lang}-{w}.png")
        c2.close()
    page.goto(s.BASE + "/assets/new"); page.get_by_test_id("asset-form").wait_for(); page.wait_for_timeout(5000)
    print("TC-321 admin outlines:", page.locator("[data-own-districts]").count(), "(expected 0)")
    st = page.evaluate("async (id) => (await fetch('/api/users/' + id, { method: 'PUT', headers: {'content-type':'application/json'}, body: JSON.stringify({ active: false }) })).status", uid)
    print("deactivated", st)
    b.close()
