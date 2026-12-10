"""QA toolchain smoke test: headless Chromium renders Arabic RTL, Arabic-Indic digits and Hijri dates.
Run: .venv/Scripts/python tools/qa/smoke_playwright.py"""
from playwright.sync_api import sync_playwright

HTML = """<html lang="ar" dir="rtl"><body><p id="t">أصل</p><script>
const d = new Date('2026-12-10T12:00:00Z');
document.body.dataset.num = new Intl.NumberFormat('ar-SA').format(10000);
document.body.dataset.greg = new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-arab', {dateStyle:'long'}).format(d);
document.body.dataset.hijri = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-arab', {dateStyle:'long'}).format(d);
</script></body></html>"""

with sync_playwright() as p:
    b = p.chromium.launch(headless=True)
    pg = b.new_page()
    pg.set_content(HTML)
    for k in ("num", "greg", "hijri"):
        print(k, pg.evaluate(f"document.body.dataset.{k}"))
    print("dir", pg.evaluate("getComputedStyle(document.getElementById('t')).direction"))
    b.close()
