"""Render every Phase 02 screen and report layout defects.
Usage: .venv/Scripts/python tools/qa/probe_screens.py [screen-glob] [--shots]
Checks per screen x theme (light/dark) x view (AR 375, AR 360, EN 1366):
console errors, elements wider than the device frame, icon <svg> under 12 px,
missing <use> targets, tap targets under 40 px (visual box only; a ::before hit area is not seen, so this is reported, not failed), and data-test hooks found.
--shots also saves PNGs to docs/05-testing/evidence/p02/stepb/."""
import sys, glob, pathlib, json
from playwright.sync_api import sync_playwright

pat = next((a for a in sys.argv[1:] if not a.startswith("--")), "*.html")
shots = "--shots" in sys.argv
files = sorted(glob.glob(f"docs/02-product-design/screens/{pat}"))
out = pathlib.Path("docs/05-testing/evidence/p02/stepb"); out.mkdir(parents=True, exist_ok=True)
VIEWS = [("ar", 375, 480), ("ar", 360, 470), ("en", 1366, 1500)]
JS = """() => {
 const dev = document.querySelector('.device'); if (!dev) return {err: 'no .device'};
 const d = dev.getBoundingClientRect(), ids = new Set([...document.querySelectorAll('[id]')].map(s => s.id));
 const vis = e => e.getClientRects().length && getComputedStyle(e).visibility != 'hidden';
 const clipped = e => { for (let a = e.parentElement; a && a !== dev; a = a.parentElement) { const o = getComputedStyle(a); if (/(hidden|clip|auto|scroll)/.test(o.overflowX + o.overflow)) return true; } return false; };
 const inDev = [...dev.querySelectorAll('*')].filter(e => !e.closest('svg') || e.tagName.toLowerCase() == 'svg').filter(vis).filter(e => !clipped(e));
 const over = inDev.filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > d.right + 2 || r.left < d.left - 2) && getComputedStyle(e).position != 'fixed'; })
   .slice(0, 5).map(e => (e.className.baseVal ?? e.className) + ' ' + e.tagName);
 const icons = [...dev.querySelectorAll('svg:has(use)')].filter(vis);
 const tiny = icons.filter(s => s.getBoundingClientRect().width < 12).length;
 const missing = [...new Set([...document.querySelectorAll('use')].map(u => (u.getAttribute('href') || '').slice(1)).filter(h => h && !ids.has(h)))];
 const taps = [...dev.querySelectorAll('button, a[href], [role=button], input:not([type=hidden]), select')].filter(vis)
   .filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.width < 40 || r.height < 40) && !e.closest('.wf'); }).length;
 const hooks = [...new Set([...dev.querySelectorAll('[data-test]')].map(e => e.dataset.test))];
 return {over, tiny, icons: icons.length, missing, smallTaps: taps, hooks: hooks.length};
}"""
with sync_playwright() as p:
    b = p.chromium.launch()
    for f in files:
        name = pathlib.Path(f).stem
        for theme in ("light", "dark"):
            for lang, w, vw in VIEWS:
                pg = b.new_page(viewport={"width": vw, "height": 900}); errs = []
                pg.on("console", lambda m: m.type == "error" and errs.append(m.text)); pg.on("pageerror", lambda e: errs.append(str(e)))
                pg.goto(pathlib.Path(f).resolve().as_uri() + f"#lang={lang}&w={w}&theme={theme}&role=admin"); pg.wait_for_timeout(500)
                r = pg.evaluate(JS); r["errors"] = errs
                bad = r.get("err") or r["over"] or r["tiny"] or r["missing"] or errs
                print(("FAIL " if bad else "ok   ") + f"{name} {theme} {lang}{w} " + json.dumps(r, ensure_ascii=False))
                if shots and w != 360: pg.screenshot(path=str(out / f"{name}-{lang}{w}-{theme}.png"), full_page=False)
                pg.close()
    b.close()
