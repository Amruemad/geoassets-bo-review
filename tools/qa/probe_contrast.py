"""Contrast spot-check of rendered text on the Phase 02 screens (WCAG ratio, composited backgrounds).
Usage: probe_contrast.py [glob] ; output: per screen x theme x view the number of text elements below 4.5:1 (3:1 for large text).
Elements whose background chain includes an image or gradient are counted as 'skipped' (cannot be computed without pixels)."""
import pathlib, sys, glob, json
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding="utf-8")
pat = sys.argv[1] if len(sys.argv) > 1 else "*.html"
JS = """()=>{
const parse=c=>{const m=c.match(/rgba?\\(([^)]+)\\)/);if(!m)return null;const p=m[1].split(/[ ,\\/]+/).filter(Boolean).map(Number);return {r:p[0],g:p[1],b:p[2],a:p.length>3?p[3]:1}};
const over=(f,b)=>({r:f.r*f.a+b.r*(1-f.a),g:f.g*f.a+b.g*(1-f.a),b:f.b*f.a+b.b*(1-f.a),a:1});
const lum=c=>{const f=v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)};return 0.2126*f(c.r)+0.7152*f(c.g)+0.0722*f(c.b)};
const vis=e=>e.getClientRects().length&&getComputedStyle(e).visibility!='hidden'&&!e.closest('[hidden]');
const dev=document.querySelector('.device');const out={n:0,fail:[],skipped:0};
const w=document.createTreeWalker(dev,NodeFilter.SHOW_TEXT);let n;const seen=new Set();
while(n=w.nextNode()){const t=n.nodeValue.trim();if(!t)continue;const e=n.parentElement;if(!e||seen.has(e)||!vis(e)||e.closest('svg,script,style,.wf,[aria-hidden=true]'))continue;seen.add(e);
 const cs=getComputedStyle(e);if(parseFloat(cs.opacity)==0)continue;
 let chain=[];let img=false;let op=1;for(let a=e;a&&a!==document.documentElement.parentElement;a=a.parentElement){const s=getComputedStyle(a);op*=parseFloat(s.opacity);if(s.backgroundImage&&s.backgroundImage!='none'&&a!==document.body)img=true;const bg=parse(s.backgroundColor);if(bg&&bg.a>0){chain.push(bg);if(bg.a>=0.99)break}}
 if(img){out.skipped++;continue}
 let b={r:255,g:255,b:255,a:1};for(let i=chain.length-1;i>=0;i--)b=over(chain[i],b);
 let f=parse(cs.color);if(!f)continue;f.a*=op;const fc=over(f,b);
 const L1=lum(fc),L2=lum(b);const ratio=(Math.max(L1,L2)+0.05)/(Math.min(L1,L2)+0.05);
 const px=parseFloat(cs.fontSize);const bold=parseInt(cs.fontWeight)>=700;const large=px>=24||(px>=18.66&&bold);
 out.n++;if(ratio<(large?3:4.5))out.fail.push({t:t.slice(0,24),r:+ratio.toFixed(2),px,cls:(e.className||'').toString().slice(0,20)});
}
out.fail=out.fail.slice(0,6);return out}"""
res = []
with sync_playwright() as p:
    b = p.chromium.launch()
    for f in sorted(glob.glob(f"docs/02-product-design/screens/{pat}")):
        n = pathlib.Path(f).stem; uri = pathlib.Path(f).resolve().as_uri()
        st = "add" if n[:2] == "05" else "default"
        for theme in ("light", "dark"):
            for lang, w in (("ar", 375), ("en", 1366)):
                pg = b.new_page(viewport={"width": 1500, "height": 900})
                pg.goto(uri + f"#lang={lang}&w={w}&role=admin&state={st}&theme={theme}"); pg.reload(); pg.wait_for_timeout(300)
                r = pg.evaluate(JS); print(n, theme, lang, w, "checked", r["n"], "skipped", r["skipped"], "FAIL", len(r["fail"]), json.dumps(r["fail"], ensure_ascii=False) if r["fail"] else ""); pg.close()
    b.close()
