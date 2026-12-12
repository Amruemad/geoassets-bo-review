"""TASK-017 clean-up: soft-deletes the live asset named "DIAG save fail" (a diagnostic asset) through the API as admin.
Lists what remains live with a QA17 or DIAG name so the report can state it. Credentials come from app/.env (not printed).
Run:  PYTHONIOENCODING=utf-8 .venv/Scripts/python.exe tools/qa/cleanup_17.py
"""
import pathlib
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
BASE = "http://localhost:5173"
env = {}
for line in (ROOT / "app/.env").read_text(encoding="utf-8").splitlines():
    if "=" in line and not line.lstrip().startswith("#"):
        k, _, v = line.partition("=")
        env[k.strip()] = v.strip()

with sync_playwright() as p:
    api = p.request.new_context()
    r = api.post(f"{BASE}/api/auth/login", data={"username": env["SMOKE_USERNAME"], "password": env["SMOKE_PASSWORD"]}, headers={"Origin": BASE})
    print("login", r.status)
    items = []
    for q in ["DIAG", "QA17"]:
        body = api.get(f"{BASE}/api/assets?search={q}&pageSize=100", headers={"Origin": BASE}).json()
        items += body.get("items", body.get("assets", []))
    seen = set()
    for a in items:
        if a["id"] in seen:
            continue
        seen.add(a["id"])
        name = a.get("name", "")
        if name.startswith("DIAG save fail"):
            d = api.delete(f"{BASE}/api/assets/{a['id']}", headers={"Origin": BASE})
            print("deleted DIAG asset", a.get("asset_no"), d.status)
        else:
            print("left live:", a.get("asset_no"), name)
    api.dispose()
