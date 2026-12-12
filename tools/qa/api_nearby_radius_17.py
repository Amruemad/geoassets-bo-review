"""TASK-017 nearby boundary for the 1 m and 100 m category radii (TC-102, TC-103), through the API as admin.

Two QA categories are created ("QA17 r1 <stamp>" with 1 m, "QA17 r100 <stamp>" with 100 m). In each, one asset
is placed at P = 26.420700, 50.088800; then the points of test-plan.md section 5.3 are saved:
  radius 1 m:   N-01 (0.8864 m) warns; N-01x (1.1079 m) saves with no warning.
  radius 100 m: N-100 (99.9366 m) warns; N-100x (100.0474 m) saves with no warning.
Created assets are soft-deleted at the end. Evidence: docs/05-testing/evidence/p05/api-nearby-radius.json
Run:  PYTHONIOENCODING=utf-8 .venv/Scripts/python.exe tools/qa/api_nearby_radius_17.py
"""
import base64
import json
import pathlib
import sys
import time

from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "docs/05-testing/evidence/p05"
BASE = "http://localhost:5173"
PHOTO = base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==")
OUT.mkdir(parents=True, exist_ok=True)
results = []


def read_env() -> dict:
    env = {}
    for line in (ROOT / "app/.env").read_text(encoding="utf-8").splitlines():
        if "=" in line and not line.lstrip().startswith("#"):
            k, _, v = line.partition("=")
            env[k.strip()] = v.strip()
    return env


ENV = read_env()


def check(name, ok, detail=""):
    results.append({"check": name, "ok": bool(ok), "detail": str(detail)[:200]})
    print(("PASS " if ok else "FAIL ") + name + (f"  [{detail}]" if detail and not ok else ""))


def post(api, cat, name, lat, lng):
    return api.post(f"{BASE}/api/assets", multipart={"name": name, "category_id": str(cat), "status": "good",
                    "latitude": f"{lat:.6f}", "longitude": f"{lng:.6f}",
                    "photos": {"name": "photo.png", "mimeType": "image/png", "buffer": PHOTO}},
                    headers={"Origin": BASE}, fail_on_status_code=False)


def main() -> int:
    created = []
    with sync_playwright() as p:
        api = p.request.new_context()
        r = api.post(f"{BASE}/api/auth/login", data={"username": ENV["SMOKE_USERNAME"], "password": ENV["SMOKE_PASSWORD"]}, headers={"Origin": BASE})
        check("login as admin", r.status == 200)
        stamp = time.strftime("%H%M%S")
        try:
            for radius, near, far, label in [(1, (26.420700 + 0.8864 / 110800, None), None, "1 m"),
                                             (100, None, None, "100 m")]:
                name = f"QA17 r{radius} {stamp}"
                cat = api.post(f"{BASE}/api/categories", data={"name_ar": f"فئة نصف القطر {radius} {stamp}", "name_en": name, "nearby_distance_m": radius}, headers={"Origin": BASE}).json()
                cid = cat["category"]["id"]
                a = post(api, cid, "QA17 radius base", 26.420700, 50.088800)
                check(f"{label}: base asset at P saved", a.status == 201, str(a.status))
                if a.status == 201:
                    created.append(a.json()["asset"]["id"])
                if radius == 1:
                    cases = [("N-01 0.89 m", 26.420708, 50.088800, True), ("N-01x 1.11 m", 26.420710, 50.088800, False)]
                else:
                    cases = [("N-100 99.94 m", 26.421602, 50.088800, True), ("N-100x 100.05 m", 26.421603, 50.088800, False)]
                for tag, lat, lng, warn in cases:
                    rr = post(api, cid, f"QA17 {tag}", lat, lng)
                    if warn:
                        ok = rr.status == 409 and rr.json().get("code") == "msg.nearby_warning"
                        check(f"{label} radius: {tag} warns (409 msg.nearby_warning)", ok, f"{rr.status}")
                    else:
                        ok = rr.status == 201
                        check(f"{label} radius: {tag} saves with no warning (201)", ok, f"{rr.status} {rr.text()[:120]}")
                        if rr.status == 201:
                            created.append(rr.json()["asset"]["id"])
                # cleanup of the category's own base asset is done below with the rest
        finally:
            for aid in created:
                api.delete(f"{BASE}/api/assets/{aid}", headers={"Origin": BASE}, fail_on_status_code=False)
            api.dispose()
    out = {"checks": results, "passed": sum(c["ok"] for c in results), "failed": sum(not c["ok"] for c in results)}
    (OUT / "api-nearby-radius.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"\n{out['passed']} passed, {out['failed']} failed")
    return 0 if out["failed"] == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
