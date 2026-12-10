"""SPIKE CODE (TASK-005), not the product.
Loads spikes/map/index.html in headless Chromium (project Playwright venv), measures time to first
cluster render, checks the base map loads without an API key, checks map-control positions in RTL/LTR,
and saves screenshots to docs/05-testing/evidence/TASK-005-*.png and metrics to spikes/map/out/metrics.json.

Run: .venv/Scripts/python spikes/map/run_map_spike.py   (needs spikes/map/points.json from the loader)
"""
import functools
import json
import statistics
import sys
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse

from playwright.sync_api import sync_playwright

HERE = Path(__file__).parent
ROOT = HERE.parent.parent
EVIDENCE = ROOT / "docs" / "05-testing" / "evidence"
OUT = HERE / "out"
DESKTOP = {"width": 1366, "height": 768}
PHONE = {"width": 375, "height": 812}


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def serve():
    srv = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(QuietHandler, directory=str(HERE)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, f"http://127.0.0.1:{srv.server_address[1]}/index.html"


def run(browser, url, viewport, shot=None, zoom_to=None):
    ctx = browser.new_context(viewport=viewport, device_scale_factor=1)  # fresh context = cold cache
    page = ctx.new_page()
    net = []
    page.on("response", lambda r: net.append((r.url, r.status)))
    failed = []
    page.on("requestfailed", lambda r: failed.append((r.url, r.failure)))
    console_errors = []
    page.on("console", lambda m: m.type == "error" and console_errors.append(m.text))
    page.goto(url)
    page.wait_for_function("window.__ready === true", timeout=90000)
    page.wait_for_load_state("networkidle", timeout=60000)
    if zoom_to:
        page.evaluate("([c, z]) => window.__view.goTo({center: c, zoom: z}, {animate: false})", zoom_to)
        page.wait_for_function("!window.__view.updating", timeout=60000)
        page.wait_for_timeout(1500)
    metrics = page.evaluate("window.__metrics")
    metrics["webgl"] = page.evaluate("""() => { const g = document.createElement('canvas').getContext('webgl2');
        const e = g && g.getExtension('WEBGL_debug_renderer_info');
        return g ? (e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER)) : null; }""")
    ui = page.evaluate("""() => {
        const w = document.documentElement.clientWidth, r = {};
        for (const [k, sel] of [['zoom', '.esri-zoom'], ['layerlist', '.esri-expand'],
                                 ['attribution', '.esri-attribution']]) {
          const e = document.querySelector(sel); if (!e) continue;
          const b = e.getBoundingClientRect();
          r[k] = {left: Math.round(b.left), right: Math.round(w - b.right),
                  side: (b.left + b.width / 2) < w / 2 ? 'left' : 'right'};
        }
        r.dir = getComputedStyle(document.documentElement).direction; return r; }""")
    if shot:
        page.screenshot(path=str(EVIDENCE / shot))
    ctx.close()
    hosts = {}
    for u, st in net:
        h = urlparse(u).netloc
        d = hosts.setdefault(h, {"ok": 0, "error": 0, "statuses": {}})
        d["ok" if st < 400 else "error"] += 1
        if st >= 400:
            d["statuses"][st] = d["statuses"].get(st, 0) + 1
    return {"metrics": metrics, "ui": ui, "hosts": hosts,
            "token_in_any_url": any("token=" in u for u, _ in net),
            "key_endpoints_hit": sorted({urlparse(u).netloc for u, _ in net
                                         if "basemapstyles" in u or "ibasemaps-api" in u}),
            "imagery_tiles_ok": sum(1 for u, st in net if "World_Imagery" in u and "/tile/" in u and st == 200),
            "reference_tiles_ok": sum(1 for u, st in net if "Reference" in u and "/tile/" in u and st == 200),
            "boundary_exports_ok": sum(1 for u, st in net if "MAPVIEWR_PUBLIC" in u and "/export" in u
                                       and st == 200),
            "failed_requests": failed[:10], "console_errors": console_errors[:10]}


def feature_runs(browser, url, results):
    """Variant B: boundaries as client-drawn FeatureLayers with domain-name labels."""
    q = url + "?boundaries=feature"
    results["ar_feature_desktop"] = run(browser, q, DESKTOP, shot="TASK-005-map-ar-feature-z6.png")
    results["ar_feature_dammam"] = run(browser, q, DESKTOP, shot="TASK-005-map-ar-feature-dammam-z12.png",
                                       zoom_to=[[50.10, 26.38], 12])
    results["en_feature_dammam"] = run(browser, q + "&lang=en", DESKTOP,
                                       shot="TASK-005-map-en-feature-dammam-z12.png", zoom_to=[[50.10, 26.38], 12])
    results["ar_feature_z9"] = run(browser, q, DESKTOP, shot="TASK-005-map-ar-feature-z9.png",
                                   zoom_to=[[50.0, 26.4], 9])


def main():
    EVIDENCE.mkdir(parents=True, exist_ok=True)
    OUT.mkdir(exist_ok=True)
    srv, url = serve()
    results = {}
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        if "--feature-only" in sys.argv:  # boundary variant B only; merge into the existing metrics.json
            results = json.loads((OUT / "metrics.json").read_text(encoding="utf-8"))
            feature_runs(browser, url, results)
            browser.close()
            srv.shutdown()
            (OUT / "metrics.json").write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding="utf-8")
            return
        results["chromium_version"] = browser.version
        cold = [run(browser, url, DESKTOP, shot="TASK-005-map-ar-desktop.png" if i == 0 else None)
                for i in range(3)]
        results["ar_desktop_cold_runs"] = cold
        t = [r["metrics"].get("clustersRendered") for r in cold]
        results["clusters_rendered_ms"] = {"runs": [round(x) for x in t if x],
                                           "median": round(statistics.median([x for x in t if x]))}
        d = [r["metrics"].get("clustersDrawn") for r in cold]
        results["clusters_drawn_ms"] = {"runs": [round(x) for x in d if x],
                                        "median": round(statistics.median([x for x in d if x]))}
        results["webgl_renderer"] = cold[0]["metrics"].get("webgl")
        results["en_desktop"] = run(browser, url + "?lang=en", DESKTOP, shot="TASK-005-map-en-desktop.png")
        results["ar_phone"] = run(browser, url, PHONE, shot="TASK-005-map-ar-phone.png")
        results["ar_default_ui"] = run(browser, url + "?ui=default", DESKTOP,
                                       shot="TASK-005-map-ar-default-ui.png")
        results["ar_zoom_dammam"] = run(browser, url, DESKTOP, shot="TASK-005-map-ar-dammam-z12.png",
                                        zoom_to=[[50.10, 26.38], 12])
        results["ar_tiles_fallback"] = run(browser, url + "?basemap=tiles", DESKTOP,
                                           shot="TASK-005-map-ar-tiles-fallback.png")
        feature_runs(browser, url, results)
        browser.close()
    srv.shutdown()
    (OUT / "metrics.json").write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(results, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
