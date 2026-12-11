"""Open the account menu on each screen (admin, AR 375 and EN 1366) and inspect the theme switch and Log out."""
import pathlib, sys, glob, json
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding="utf-8")
JS = """()=>{const vis=e=>e.getClientRects().length&&getComputedStyle(e).visibility!='hidden';
const s=[...document.querySelectorAll('[data-test=theme-switch]')].filter(vis)[0]; if(!s) return {sw:null};
const opts=[...s.querySelectorAll('button,[role=radio],[role=menuitemradio],label,input')];
return {role:s.getAttribute('role'),label:s.getAttribute('aria-label'),n:opts.length,checked:[...s.querySelectorAll('[aria-checked=true],[aria-pressed=true],input:checked')].length,
 texts:[...s.querySelectorAll('button,[role=radio],[role=menuitemradio],label')].map(e=>(e.textContent||'').trim()).filter(Boolean),
 check:s.querySelectorAll('use[href*=check]').length, logout:!![...document.querySelectorAll('[data-test=logout]')].filter(vis).length,
 sel:[...s.querySelectorAll('[aria-checked=true],[aria-pressed=true]')].map(e=>e.textContent.trim())}}"""
with sync_playwright() as p:
    b = p.chromium.launch()
    for f in sorted(glob.glob("docs/02-product-design/screens/*.html")):
        n = pathlib.Path(f).stem; uri = pathlib.Path(f).resolve().as_uri()
        if n[:2] == "01": continue
        for lang, w in (("ar", 375), ("en", 1366)):
            pg = b.new_page(viewport={"width": 1500, "height": 900})
            pg.goto(uri + f"#lang={lang}&w={w}&role=admin&theme=dark"); pg.reload(); pg.wait_for_timeout(250)
            btn = pg.locator(".device [data-test=account]:visible, .device button[aria-label*='الحساب']:visible, .device button[aria-label=Account]:visible").first
            try:
                if n[:2] == "02": pg.evaluate("()=>document.querySelector('.wf [data-sel=state]').value='account'") ; 
                btn.click(timeout=1500)
            except Exception as e:
                try:
                    pg.locator(".device [aria-haspopup]:visible").first.click(timeout=1500)
                except Exception as e2: print(n, lang, "no account button", str(e2)[:60])
            pg.wait_for_timeout(300)
            print(n, lang, json.dumps(pg.evaluate(JS), ensure_ascii=False)); pg.close()
    b.close()
