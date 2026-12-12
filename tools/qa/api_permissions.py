"""TASK-017 API permission matrix: every route of architecture.md section 6, called directly (no UI).

Roles: admin (SMOKE_USERNAME from app/.env), data_entry (smoke_de), viewer (smoke_viewer), anonymous.
The two non-admin accounts use the same password as the admin test account (created by smoke_010).

Rules checked per call:
  - allowed role: the permission passes (status is neither 401 nor 403, and never 5xx);
  - forbidden role: 403 with code msg.forbidden; anonymous: 401 with code msg.unauthorized;
  - every write is sent with an invalid or empty body or an id that does not exist (999999), so no
    data can change even when the role is allowed; the admin-visible snapshot (users, categories,
    deleted assets, asset list total) must be identical before and after each write call.
  - the Origin check (D-083): a POST with a foreign Origin is 403 for every role.
  - logout is tested last on its own login (it would end the session the other rows use).
  - POST /api/boundaries/refresh is not called as admin: it rewrites the boundary table from the BO's
    map service. Only the refusals of data_entry, viewer and anonymous are checked.

Run from the repo root (dev servers running, web on :5173):
  PYTHONIOENCODING=utf-8 .venv/Scripts/python.exe tools/qa/api_permissions.py
Writes docs/05-testing/evidence/p05/api-permission-matrix.json and prints one line per check.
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
ROLES = ["admin", "data_entry", "viewer"]
ALL = ROLES
ADMIN = ["admin"]
WRITERS = ["admin", "data_entry"]

# (id, method, path, body, roles allowed, is_write)
ROWS = [
    ("auth-me", "GET", "/api/auth/me", None, ALL, False),
    ("auth-language", "PUT", "/api/auth/me/language", {"language": "xx"}, ALL, True),
    ("users-list", "GET", "/api/users", None, ADMIN, False),
    ("users-create", "POST", "/api/users", {}, ADMIN, True),
    ("users-update", "PUT", "/api/users/999999", {}, ADMIN, True),
    ("users-password", "POST", "/api/users/999999/password", {"password": "x"}, ADMIN, True),
    ("categories-list", "GET", "/api/categories", None, ALL, False),
    ("categories-create", "POST", "/api/categories", {}, WRITERS, True),
    ("categories-update", "PUT", "/api/categories/999999", {}, WRITERS, True),
    ("categories-delete", "DELETE", "/api/categories/999999", None, WRITERS, True),
    ("assets-list", "GET", "/api/assets", None, ALL, False),
    ("assets-map", "GET", "/api/assets/map", None, ALL, False),
    ("assets-deleted", "GET", "/api/assets/deleted", None, ADMIN, False),
    ("assets-create", "POST", "/api/assets", {}, WRITERS, True),
    ("assets-details", "GET", "/api/assets/999999", None, ALL, False),
    ("assets-update", "PUT", "/api/assets/999999", {}, WRITERS, True),
    ("assets-delete", "DELETE", "/api/assets/999999", None, ADMIN, True),
    ("assets-restore", "POST", "/api/assets/999999/restore", None, ADMIN, True),
    ("assets-history", "GET", "/api/assets/999999/history", None, ADMIN, False),
    ("boundaries-list", "GET", "/api/boundaries?layer=district", None, ALL, False),
    ("boundaries-status", "GET", "/api/boundaries/status", None, ALL, False),
    ("dashboard", "GET", "/api/dashboard", None, ADMIN, False),
    ("imports-template", "GET", "/api/imports/template.xlsx", None, WRITERS, False),
    ("imports-create", "POST", "/api/imports", {}, WRITERS, True),
    ("imports-job", "GET", "/api/imports/999999", None, WRITERS, False),
    ("imports-report", "GET", "/api/imports/999999/report.csv", None, WRITERS, False),
    ("photos", "GET", "/api/photos/nope.jpg", None, ALL, False),
]
# Refusal-only rows (admin not called, see the module docstring).
REFUSAL_ONLY = [("boundaries-refresh", "POST", "/api/boundaries/refresh", None, [], True)]
# Unsupported method on an asset (architecture section 6: 405).
METHOD_ROWS = [("assets-patch", "PATCH", "/api/assets/999999", {"name": "x"}, ALL, True)]

results: list[dict] = []


def check(name: str, ok: bool, detail: str = "") -> None:
    results.append({"check": name, "ok": ok, "detail": detail})
    print(("PASS " if ok else "FAIL ") + name + (f"  [{detail}]" if detail and not ok else ""))


def code_of(resp) -> str:
    try:
        return str(resp.json().get("code", ""))
    except Exception:
        return ""


def snapshot(admin_ctx) -> str:
    """Admin-visible state that every write must leave unchanged."""
    parts = []
    for path in ["/api/users", "/api/categories", "/api/assets/deleted", "/api/assets?page=1", "/api/assets/map"]:
        r = admin_ctx.get(f"{BASE}{path}")
        parts.append(f"{path}={r.status}:{r.text()}")
    return "|".join(parts)


def login(p, role: str):
    ctx = p.request.new_context()
    r = ctx.post(f"{BASE}/api/auth/login", data={"username": ACCOUNTS[role], "password": PW}, headers={"Origin": BASE})
    check(f"login {role} (account in app/.env or smoke_*)", r.status == 200, f"status {r.status}")
    return ctx


def call(ctx, method, path, body, as_role_for_log):
    url = f"{BASE}{path}"
    headers = {"Origin": BASE}
    kwargs = {"headers": headers, "fail_on_status_code": False, "max_redirects": 0}
    if body is not None:
        kwargs["data"] = body
    return ctx.fetch(url, method=method, **kwargs)


def main() -> int:
    with sync_playwright() as p:
        ctxs = {role: login(p, role) for role in ROLES}
        anon = p.request.new_context()
        admin = ctxs["admin"]
        allrows = ROWS + REFUSAL_ONLY + METHOD_ROWS
        matrix = {}
        for rid, method, path, body, allowed, is_write in allrows:
            matrix[rid] = {}
            for role in ROLES + ["anon"]:
                if role == "anon":
                    ctx = anon
                else:
                    ctx = ctxs[role]
                if rid == "boundaries-refresh" and role == "admin":
                    continue
                before = snapshot(admin) if is_write else None
                r = call(ctx, method, path, body, role)
                st = r.status
                code = code_of(r)
                matrix[rid][role] = {"status": st, "code": code}
                tag = f"{rid} {method} {path} as {role}"
                if rid == "assets-patch":
                    ok = st == 405 if role != "anon" else st == 401
                    check(f"{tag}: 405 for a logged-in role (401 when anonymous)", ok, f"{st} {code}")
                elif role == "anon":
                    ok = st == 401 and code == "msg.unauthorized"
                    check(f"{tag}: 401 msg.unauthorized", ok, f"{st} {code}")
                elif role in allowed:
                    ok = st not in (401, 403) and st < 500
                    check(f"{tag}: permitted (not 401/403, no 5xx)", ok, f"{st} {code}")
                else:
                    ok = st == 403 and code == "msg.forbidden"
                    check(f"{tag}: 403 msg.forbidden", ok, f"{st} {code}")
                if is_write and before is not None:
                    after = snapshot(admin)
                    check(f"{tag}: admin-visible state unchanged", after == before)
        # Origin check (D-083): foreign Origin on a POST is refused for every role, even a logged-in admin.
        for role in ROLES:
            r = ctxs[role].fetch(f"{BASE}/api/categories", method="POST", data={}, headers={"Origin": "http://evil.example"}, fail_on_status_code=False)
            check(f"Origin check: POST /api/categories with a foreign Origin as {role}: 403", r.status == 403, f"{r.status} {code_of(r)}")
        # Logout last, on its own login (ends that session on the server).
        for role in ROLES:
            c = login(p, role)
            r = c.post(f"{BASE}/api/auth/logout", headers={"Origin": BASE})
            check(f"logout as {role}: 2xx", r.status < 300, f"{r.status}")
            r2 = c.get(f"{BASE}/api/auth/me")
            check(f"logout as {role}: old session cookie now 401", r2.status == 401, f"{r2.status}")
            c.dispose()
        for c in ctxs.values():
            c.dispose()
        anon.dispose()
        p.request  # keep the driver alive until here
    out = {"base": BASE, "checks": results, "matrix": matrix,
           "passed": sum(1 for r in results if r["ok"]), "failed": sum(1 for r in results if not r["ok"])}
    (OUT / "api-permission-matrix.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"\n{out['passed']} passed, {out['failed']} failed; evidence {OUT / 'api-permission-matrix.json'}")
    return 0 if out["failed"] == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
