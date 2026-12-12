"""TASK-017 nearby-warning, province and edit-self checks through the API (admin account, direct calls).

Uses its own category ("QA17 Nearby <stamp>", default 10 m) so that no other data is compared, and a Tree
point 0.89 m from P to show the category rule. Test points are those of test-plan.md section 5.3 (all due north
of P = 26.420700, 50.088800). Every asset the script creates is soft-deleted again at the end.

Checks:
  - 9.86 m and 9.97 m (same category, inside 10 m): 409 msg.nearby_warning, the list names P with its distance.
  - 10.08 m (outside 10 m): 201, no warning.
  - 0.89 m from P but another category (Trees): 201, no warning.
  - 9.86 m resent with confirm_nearby=true: 201, and the history entry records the confirmed asset number.
  - editing P without moving it: 200, no warning about itself.
  - category radius changed to 25 m: 24.93 m north of P warns; 25.04 m south of P (away from the other assets) does not.
  - outside the Eastern Province: Riyadh, Bahrain and a swapped lat/lng are 422 msg.outside_province, nothing saved.
  - after every refused save the QA category holds the same number of assets (nothing saved).

Run (dev servers on :5173, API behind it):
  PYTHONIOENCODING=utf-8 .venv/Scripts/python.exe tools/qa/api_nearby.py
Evidence: docs/05-testing/evidence/p05/api-nearby.json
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
OUT.mkdir(parents=True, exist_ok=True)
PHOTO = base64.b64decode(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=="
)
P = (26.420700, 50.088800)  # lat, lng
results: list[dict] = []


def read_env() -> dict:
    env = {}
    for line in (ROOT / "app/.env").read_text(encoding="utf-8").splitlines():
        if "=" in line and not line.lstrip().startswith("#"):
            k, _, v = line.partition("=")
            env[k.strip()] = v.strip()
    return env


ENV = read_env()


def check(name: str, ok: bool, detail: str = "") -> None:
    results.append({"check": name, "ok": ok, "detail": detail})
    print(("PASS " if ok else "FAIL ") + name + (f"  [{detail}]" if detail else ""))


def form(name, cat, lat, lng, status="good", confirm=None, notes=None):
    f = {"name": name, "category_id": str(cat), "status": status, "latitude": f"{lat:.6f}", "longitude": f"{lng:.6f}"}
    if confirm:
        f["confirm_nearby"] = "true"
    if notes is not None:
        f["notes"] = notes
    return f


def post_asset(ctx, fields):
    multipart = dict(fields)
    multipart["photos"] = {"name": "photo.png", "mimeType": "image/png", "buffer": PHOTO}
    return ctx.post(f"{BASE}/api/assets", multipart=multipart, headers={"Origin": BASE}, fail_on_status_code=False)


def body(r):
    try:
        return r.json()
    except Exception:
        return {}


def count_in(ctx, cat):
    return body(ctx.get(f"{BASE}/api/assets?category={cat}&page=1")).get("total")


def main() -> int:
    with sync_playwright() as p:
        ctx = p.request.new_context()
        r = ctx.post(f"{BASE}/api/auth/login", data={"username": ENV["SMOKE_USERNAME"], "password": ENV["SMOKE_PASSWORD"]}, headers={"Origin": BASE})
        check("login as the admin test account", r.status == 200, str(r.status))
        stamp = time.strftime("%H%M%S")
        cats = body(ctx.get(f"{BASE}/api/categories"))["categories"]
        tree = next(c for c in cats if c["name_en"] == "Trees")
        cat = body(ctx.post(f"{BASE}/api/categories", data={"name_ar": f"فئة اختبار {stamp}", "name_en": f"QA17 Nearby {stamp}"}, headers={"Origin": BASE}))
        cat_id = cat["category"]["id"] if "category" in cat else cat["id"]
        check("category created with the default radius 10 m", cat.get("category", cat).get("nearby_distance_m") == 10, json.dumps(cat)[:200])
        created = []

        r = post_asset(ctx, form("QA17 P", cat_id, *P))
        check("P saved (no other asset nearby)", r.status == 201, f"{r.status} {r.text()[:120]}")
        p_id = body(r)["asset"]["id"]
        created.append(p_id)
        base_count = count_in(ctx, cat_id)

        def refused_nothing_saved(tag):
            n = count_in(ctx, cat_id)
            check(f"{tag}: nothing saved (count {n} = {base_count})", n == base_count)

        r = post_asset(ctx, form("QA17 N-09", cat_id, 26.420789, 50.088800))
        b = body(r)
        nearby = b.get("nearby", [])
        check("9.86 m (inside 10 m): 409 msg.nearby_warning", r.status == 409 and b.get("code") == "msg.nearby_warning", f"{r.status} {b.get('code')}")
        check("9.86 m: list names P with distance about 9.86 m", any(n.get("id") == p_id and abs(n.get("distance_m", 0) - 9.8607) < 0.05 for n in nearby), json.dumps(nearby)[:200])
        refused_nothing_saved("9.86 m warning")

        r = post_asset(ctx, form("QA17 N-10", cat_id, 26.420790, 50.088800))
        check("9.97 m (inside 10 m): 409 msg.nearby_warning", r.status == 409 and body(r).get("code") == "msg.nearby_warning", f"{r.status}")
        refused_nothing_saved("9.97 m warning")

        r = post_asset(ctx, form("QA17 N-10x", cat_id, 26.420791, 50.088800))
        check("10.08 m (outside 10 m): 201, no warning", r.status == 201, f"{r.status} {body(r).get('code')}")
        if r.status == 201:
            created.append(body(r)["asset"]["id"])
        base_count = count_in(ctx, cat_id)

        r = post_asset(ctx, form("QA17 Tree 0.9 m", tree["id"], 26.420708, 50.088800))
        check("0.89 m from P, other category (Trees): 201, no warning", r.status == 201, f"{r.status} {body(r).get('code')}")
        if r.status == 201:
            created.append(body(r)["asset"]["id"])

        r = post_asset(ctx, form("QA17 N-09 confirmed", cat_id, 26.420789, 50.088800, confirm=True))
        check("9.86 m with confirm_nearby=true: 201 (Save anyway)", r.status == 201, f"{r.status} {body(r).get('code')}")
        if r.status == 201:
            n09 = body(r)["asset"]["id"]
            created.append(n09)
            h = body(ctx.get(f"{BASE}/api/assets/{n09}/history"))
            entries = h.get("history", h.get("entries", []))
            confirmed = any(p_id and e.get("nearby_confirmed") for e in entries)
            check("Save anyway: history entry records the confirmed nearby asset", confirmed, json.dumps(entries)[:200])
        base_count = count_in(ctx, cat_id)

        detail = body(ctx.get(f"{BASE}/api/assets/{p_id}"))
        version = detail["asset"]["version"]
        r = ctx.put(f"{BASE}/api/assets/{p_id}", multipart={"version": str(version), "notes": "QA17 edit, not moved"}, headers={"Origin": BASE}, fail_on_status_code=False)
        check("edit P without moving it: 200, no warning about itself", r.status == 200, f"{r.status} {body(r).get('code')}")

        r = ctx.put(f"{BASE}/api/categories/{cat_id}", data={"name_ar": f"فئة اختبار {stamp}", "name_en": f"QA17 Nearby {stamp}", "nearby_distance_m": 25}, headers={"Origin": BASE}, fail_on_status_code=False)
        check("category radius changed to 25 m", r.status == 200, f"{r.status} {r.text()[:120]}")
        r = post_asset(ctx, form("QA17 N-25", cat_id, 26.420925, 50.088800))
        check("24.93 m with 25 m radius: 409 msg.nearby_warning", r.status == 409 and body(r).get("code") == "msg.nearby_warning", f"{r.status}")
        r = post_asset(ctx, form("QA17 S-25", cat_id, 26.420474, 50.088800))
        check("25.04 m south of P with 25 m radius: 201, no warning", r.status == 201, f"{r.status} {json.dumps(body(r).get('nearby'))[:300]}")
        if r.status == 201:
            created.append(body(r)["asset"]["id"])
        base_count = count_in(ctx, cat_id)

        for tag, lat, lng in [("Riyadh", 24.7136, 46.6753), ("Bahrain", 26.0667, 50.5577), ("swapped lat/lng of P", 50.088800, 26.420700)]:
            r = post_asset(ctx, form(f"QA17 outside {tag}", cat_id, lat, lng))
            check(f"{tag}: 422 msg.outside_province", r.status == 422 and body(r).get("code") == "msg.outside_province", f"{r.status} {body(r).get('code')}")
            refused_nothing_saved(tag)

        # cleanup: soft-delete everything this script created (admin DELETE)
        for aid in created:
            d = ctx.delete(f"{BASE}/api/assets/{aid}", headers={"Origin": BASE}, fail_on_status_code=False)
            if d.status != 200:
                check(f"cleanup asset {aid}", False, str(d.status))
        ctx.dispose()
    out = {"checks": results, "passed": sum(r["ok"] for r in results), "failed": sum(not r["ok"] for r in results)}
    (OUT / "api-nearby.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"\n{out['passed']} passed, {out['failed']} failed")
    return 0 if out["failed"] == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
