"""Screenshot local HTML pages. Usage: shot.py out.png file.html[#hash] width [height]"""
import sys, pathlib
from playwright.sync_api import sync_playwright
out, f, w = sys.argv[1], sys.argv[2], int(sys.argv[3]); h = int(sys.argv[4]) if len(sys.argv) > 4 else 900
path, _, hs = f.partition('#'); url = pathlib.Path(path).resolve().as_uri() + ('#' + hs if hs else '')
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': w, 'height': h}); errs = []
    pg.on('console', lambda m: m.type == 'error' and errs.append(m.text)); pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(url); pg.wait_for_timeout(800); pg.screenshot(path=out, full_page=True); b.close()
print(out, 'errors:', errs)
