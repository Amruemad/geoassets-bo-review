"""HTTP half of the Excel 2016 checks (TC-239, TC-283); excel_check.ps1 drives Excel itself.

  python excel_http.py template <out.xlsx>                 the import template, in the admin's language (Arabic)
  python excel_http.py import <file.csv> <photo> <report>  imports the CSV with one photo, waits, saves the report CSV,
                                                           prints the result counts as JSON
Runs against the dev build (BASE in smoke_012.py) as SMOKE_USERNAME; the password is never printed.
"""
import json
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import smoke_012 as S  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402


def main() -> None:
    with sync_playwright() as p:
        ctx = p.request.new_context(base_url=S.BASE, extra_http_headers={"Origin": S.BASE, "Accept-Language": "ar"})
        r = ctx.post("/api/auth/login", data={"username": S.ADMIN, "password": S.PASSWORD})
        assert r.ok, f"login {r.status}"
        # The account's language decides the template and report language; run in Arabic and put the old one back.
        before = r.json()["user"]["language"]
        ctx.put("/api/auth/me/language", data={"language": "ar"})
        try:
            run(ctx)
        finally:
            ctx.put("/api/auth/me/language", data={"language": before})


def run(ctx) -> None:
    if True:
        if sys.argv[1] == "template":
            r = ctx.get("/api/imports/template.xlsx")
            Path(sys.argv[2]).write_bytes(r.body())
            print(json.dumps({"status": r.status, "bytes": len(r.body())}))
            return
        csv, photo, report = Path(sys.argv[2]), Path(sys.argv[3]), Path(sys.argv[4])
        r = ctx.post("/api/imports", multipart={
            "csv": {"name": csv.name, "mimeType": "text/csv", "buffer": csv.read_bytes()},
            "photos": {"name": photo.name, "mimeType": "image/jpeg", "buffer": photo.read_bytes()},
        })
        job = r.json().get("import", {})
        if r.status != 202:
            print(json.dumps({"status": r.status, "body": r.json()}, ensure_ascii=False))
            return
        for _ in range(60):
            st = ctx.get(f"/api/imports/{job['id']}").json()["import"]
            if st["status"] != "running":
                break
            time.sleep(1)
        rep = ctx.get(f"/api/imports/{job['id']}/report.csv")
        report.write_bytes(rep.body())
        counts = st.get("counts") or st
        print(json.dumps({"status": st["status"], "result": {k: counts.get(k) for k in ("total", "saved", "saved_nearby", "duplicate", "rejected")}}, ensure_ascii=False))


if __name__ == "__main__":
    main()
