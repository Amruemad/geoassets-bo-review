"""TASK-003: check that the date strings literally written in US-048 AC1 match what
browser Intl produces in headless Chromium (D-026 says format with Intl only)."""
import json, sys
from playwright.sync_api import sync_playwright

JS = r"""() => {
  const d = new Date('2026-12-10T12:00:00+03:00');
  const f = (loc, opt) => new Intl.DateTimeFormat(loc, Object.assign({dateStyle:'long', timeZone:'Asia/Riyadh'}, opt||{})).format(d);
  const late = new Date('2026-12-09T22:30:00Z'); // 01:30 on 10 Dec in Riyadh, still 9 Dec in UTC
  const g = (loc, tz) => new Intl.DateTimeFormat(loc, {dateStyle:'long', timeZone: tz}).format(late);
  return {
    ar_hijri: f('ar-SA-u-ca-islamic-umalqura-nu-arab'),
    ar_greg:  f('ar-SA-u-ca-gregory-nu-arab'),
    en_us_hijri: f('en-US-u-ca-islamic-umalqura'),
    en_us_greg:  f('en-US'),
    en_gb_hijri: f('en-GB-u-ca-islamic-umalqura'),
    en_gb_greg:  f('en-GB'),
    ar_num_10000: new Intl.NumberFormat('ar-SA-u-nu-arab').format(10000),
    ar_num_coord: new Intl.NumberFormat('ar-SA-u-nu-arab',{minimumFractionDigits:6}).format(24.7136),
    tz_utc_greg_en: g('en-GB','UTC'),
    tz_riyadh_greg_en: g('en-GB','Asia/Riyadh'),
  };
}"""

with sync_playwright() as p:
    b = p.chromium.launch(headless=True)
    pg = b.new_page()
    pg.set_content('<html></html>')
    res = pg.evaluate(JS)
    res['chromium'] = b.version
    b.close()
out = json.dumps(res, ensure_ascii=False, indent=2)
print(out)
if len(sys.argv) > 1:
    open(sys.argv[1], 'w', encoding='utf-8').write(out)
