"""TASK-017 probes for routes that must NOT exist (D-070, TC-392, TC-393, TC-460, TC-470) and for the 405 rules.

Every call is made as admin, data_entry, viewer and anonymous. Expected:
  - removed routes (photo sub-routes, the import list, any reset route): 404 or 405 for every role, nothing changed;
  - the history route with PUT, PATCH, DELETE: 405 for logged-in roles (TC-391);
  - the status is recorded per role; anonymous 401 is recorded when a global guard answers first (TC-392, TC-393).
Run:  PYTHONIOENCODING=utf-8 .venv/Scripts/python.exe tools/qa/api_routes_17.py
Evidence: docs/05-testing/evidence/p05/api-routes-17.json
"""
import json
import pathlib
import sys

from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "docs/05-testing/evidence/p05"
BASE = "http://localhost:5173"
OUT.mkdir(parents=True, exist_ok=True)


def read_env() -> dict:
    env = {}
    for line in (ROOT / "app/.env").read_text(encoding="utf-8").splitlines():
        if "=" in line and not line.lstrip().startswith("#"):
            k, _, v = line.partition("=")
            env[k.strip()] = v.strip()
    return env


ENV = read_env()
PW = ENV["SMOKE_PASSWORD"]
ACCOUNTS = {"admin": ENV["SMOKE_USERNAME"], "data_entry": "smoke_de", "viewer": "smoke_viewer"}
REMOVED = [
    ("TC-392", "POST", "/api/assets/999999/photos", {}),
    ("TC-393", "DELETE", "/api/assets/999999/photos/1", None),
    ("TC-460", "GET", "/api/imports", None),
    ("TC-470", "POST", "/api/db/reset", {}),
    ("TC-470", "POST", "/api/test/reset", {}),
    ("TC-437", "GET", "/api/theme", None),
    ("TC-437", "PUT", "/api/theme", {"theme": "dark"}),
    ("TC-437", "PUT", "/api/auth/me/theme", {"theme": "dark"}),
]
HISTORY_405 = [
    ("TC-391", "PUT", "/api/assets/999999/history", {"action": "x"}),
    ("TC-391", "PATCH", "/api/assets/999999/history", {"action": "x"}),
    ("TC-391", "DELETE", "/api/assets/999999/history", None),
]
checks = []


def check(name, ok, detail=""):
    checks.append({"check": name, "ok": ok, "detail": detail})
    print(("PASS " if ok else "FAIL ") + name + f"  [{detail}]")


def main() -> int:
    with sync_playwright() as p:
        ctxs = {}
        for role, user in ACCOUNTS.items():
            c = p.request.new_context()
            r = c.post(f"{BASE}/api/auth/login", data={"username": user, "password": PW}, headers={"Origin": BASE})
            check(f"login {role}", r.status == 200, str(r.status))
            ctxs[role] = c
        ctxs["anon"] = p.request.new_context()
        seen = {}
        for tc, method, path, body in REMOVED + HISTORY_405:
            for role, c in ctxs.items():
                r = c.fetch(f"{BASE}{path}", method=method, data=body, headers={"Origin": BASE}, fail_on_status_code=False)
                seen[f"{tc} {method} {path} {role}"] = r.status
                if path.endswith("/history"):
                    ok = r.status == 405 if role != "anon" else r.status in (401, 405)
                    check(f"{tc} {method} {path} as {role}: 405 (401 when anonymous)", ok, str(r.status))
                else:
                    ok = r.status in (404, 405) or (role == "anon" and r.status == 401)
                    check(f"{tc} {method} {path} as {role}: removed route answers 404/405 (401 when anonymous guard runs first)", ok, str(r.status))
        me = ctxs["data_entry"].get(f"{BASE}/api/auth/me").json()
        check("TC-437: /api/auth/me has no theme field (data_entry)", "theme" not in json.dumps(me), json.dumps(me)[:160])
        for c in ctxs.values():
            c.dispose()
    out = {"checks": checks, "statuses": seen, "passed": sum(c["ok"] for c in checks), "failed": sum(not c["ok"] for c in checks)}
    (OUT / "api-routes-17.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"\n{out['passed']} passed, {out['failed']} failed")
    return 0 if out["failed"] == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
