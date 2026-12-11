"""Phase 02 review probe: html lang/dir, Western digits in Arabic text, dates, theme switch, per screen (default state, admin)."""
import pathlib, sys, glob, json
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding="utf-8")
JS = """()=>{const dev=document.querySelector('.device');const vis=e=>e.getClientRects().length&&getComputedStyle(e).visibility!='hidden'&&!e.closest('[hidden]');
const w=document.createTreeWalker(dev,NodeFilter.SHOW_TEXT);const west=[];const dates=[];let n;
while(n=w.nextNode()){const t=n.nodeValue.trim();if(!t)continue;const p=n.parentElement;if(!p||!vis(p)||p.closest('script,style,svg,.wf'))continue;
 if(/[0-9]/.test(t))west.push(t.slice(0,40)); if(/هـ|AH\\b/.test(t))dates.push(t.slice(0,60));}
const sw=[...dev.querySelectorAll('[data-test=theme-switch]')].filter(vis).map(e=>({opts:e.querySelectorAll('button,[role=radio],[role=menuitemradio],input').length,checked:e.querySelectorAll('[aria-checked=true],[aria-pressed=true],input:checked').length,txt:(e.textContent||'').trim().replace(/\\s+/g,' ').slice(0,40)}));
return {lang:document.documentElement.lang,dir:document.documentElement.dir,theme:document.documentElement.dataset.theme,west:west.slice(0,6),westN:west.length,dates:dates.slice(0,3),sw}}"""
with sync_playwright() as p:
    b = p.chromium.launch()
    for f in sorted(glob.glob("docs/02-product-design/screens/*.html")):
        n = pathlib.Path(f).stem; uri = pathlib.Path(f).resolve().as_uri()
        for lang, w in (("ar", 375), ("en", 1366)):
            for st in ("default",) if n[:2] not in ("05",) else ("add",):
                pg = b.new_page(viewport={"width": 1500, "height": 900})
                pg.goto(uri + f"#lang={lang}&w={w}&role=admin&state={st}&theme=dark"); pg.reload(); pg.wait_for_timeout(250)
                r = pg.evaluate(JS); print(n, lang, w, json.dumps(r, ensure_ascii=False)); pg.close()
    b.close()
