"""Phase 02 testability probe: for every screen, list state-bar options, hooks, and per state/role what is visible,
dialog focus, raw keys. Output JSON to the path given as argv[1]."""
import sys, glob, pathlib, json, re
from playwright.sync_api import sync_playwright
out = sys.argv[1]
files = sorted(glob.glob("docs/02-product-design/screens/*.html"))
JS = """() => {
 const vis = e => e.getClientRects().length && getComputedStyle(e).visibility != 'hidden' && !e.closest('[hidden]');
 const dev = document.querySelector('.device');
 const hooks = [...dev.querySelectorAll('[data-test]')].filter(vis).map(e => e.dataset.test);
 const dlg = [...dev.querySelectorAll('[role=dialog],[role=alertdialog],dialog')].filter(vis).map(e => ({role: e.getAttribute('role'), modal: e.getAttribute('aria-modal'), test: e.dataset.test||null, labelled: !!(e.getAttribute('aria-labelledby')||e.getAttribute('aria-label'))}));
 const a = document.activeElement; const ad = a ? {tag: a.tagName, test: a.dataset && a.dataset.test || null, k: a.dataset && a.dataset.k || null, text: (a.textContent||'').trim().slice(0,30), insideDialog: !!a.closest('[role=dialog],[role=alertdialog],dialog')} : null;
 const raw = [...dev.querySelectorAll('*')].filter(e => e.children.length==0 && vis(e)).map(e=>(e.textContent||'').trim()).filter(t => /^[a-z][a-z0-9_]*(\\.[a-z0-9_]+)+$/.test(t));
 const empty = [...dev.querySelectorAll('[data-k]')].filter(vis).filter(e => !(e.textContent||'').trim() && !e.matches('input,select,textarea,option') && !e.querySelector('svg')).map(e=>e.dataset.k).slice(0,5);
 return {hooks, dlg, ad, raw, empty};
}"""
res = {}
with sync_playwright() as p:
    b = p.chromium.launch()
    for f in files:
        name = pathlib.Path(f).stem; uri = pathlib.Path(f).resolve().as_uri()
        pg = b.new_page(viewport={"width": 1400, "height": 900})
        pg.goto(uri + "#lang=ar&w=375&role=admin"); pg.wait_for_timeout(300)
        sels = pg.evaluate("() => [...document.querySelectorAll('.wf [data-sel]')].map(s => ({sel: s.dataset.sel, opts: [...s.options].map(o => o.value)}))")
        btns = pg.evaluate("() => [...document.querySelectorAll('.wf [data-s]')].map(b => b.dataset.s)")
        allhooks = pg.evaluate("() => [...new Set([...document.querySelectorAll('[data-test]')].map(e=>e.dataset.test))]")
        r = {"selects": sels, "buttons": btns, "allhooks": allhooks, "states": {}}
        d = {s["sel"]: s["opts"] for s in sels}
        for role in d.get("role", ["admin"]):
            for st in d.get("state", ["default"]):
                for lang in ("ar", "en"):
                    pg.goto(uri + f"#lang={lang}&w={375 if lang=='ar' else 1366}&role={role}&state={st}"); pg.reload(); pg.wait_for_timeout(250)
                    try: r["states"][f"{role}|{st}|{lang}"] = pg.evaluate(JS)
                    except Exception as e: r["states"][f"{role}|{st}|{lang}"] = {"err": str(e)[:100]}
        res[name] = r; pg.close()
    b.close()
json.dump(res, open(out, "w", encoding="utf-8"), ensure_ascii=False)
