"""Seed or count data on the Docker stack at https://localhost (TC-364 backup and restore check).

Usage:  python stack_seed.py seed     3 assets with 1 photo each (one edited, so there is history), names start with QA-BK
        python stack_seed.py count    prints the API view: assets (with photo counts), categories, users
The admin is SMOKE_USERNAME / SMOKE_PASSWORD from app/.env (start.ps1 was given the same pair); the password is never printed.
"""
import json
import ssl
import sys
import urllib.parse
import urllib.request
from http.cookiejar import CookieJar
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import smoke_012 as S  # noqa: E402  png(), multipart(), ENV

BASE = "https://localhost"
CTX = ssl.create_default_context()
CTX.check_hostname = False
CTX.verify_mode = ssl.CERT_NONE  # Caddy's local certificate authority on a test machine
JAR = CookieJar()
OPENER = urllib.request.build_opener(urllib.request.HTTPSHandler(context=CTX), urllib.request.HTTPCookieProcessor(JAR))


def call(method: str, path: str, body: bytes | None = None, ctype: str = "application/json"):
    req = urllib.request.Request(BASE + path, data=body, method=method, headers={"Content-Type": ctype, "Origin": BASE})
    try:
        with OPENER.open(req, timeout=60) as r:
            return r.status, json.loads(r.read() or b"{}")
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read() or b"{}")


def login() -> None:
    st, _ = call("POST", "/api/auth/login", json.dumps({"username": S.ENV["SMOKE_USERNAME"], "password": S.ENV["SMOKE_PASSWORD"]}).encode())
    if st != 200:
        raise SystemExit(f"login failed: {st}")


def counts() -> dict:
    _, a = call("GET", "/api/assets?q=QA-BK")
    _, c = call("GET", "/api/categories")
    _, u = call("GET", "/api/users")
    assets = sorted((x["asset_no"], x["name"]) for x in a.get("assets", []))
    photos = {}
    for x in a.get("assets", []):
        _, d = call("GET", f"/api/assets/{x['id']}")
        photos[x["asset_no"]] = len((d.get("asset") or d).get("photos", []))
    return {"assets": assets, "photos": photos, "categories": len(c.get("categories", c if isinstance(c, list) else [])), "users": sorted(x["username"] for x in u.get("users", []))}


def seed() -> None:
    _, c = call("GET", "/api/categories")
    cat = (c.get("categories") or c)[0]["id"]
    for i, (lat, lng) in enumerate([(26.4207, 50.0888), (26.2794, 50.2083), (26.3500, 50.1500)]):
        body, ctype = S.multipart({"name": f"QA-BK {i + 1}", "category_id": cat, "status": "good", "latitude": lat, "longitude": lng, "confirm_nearby": "true"}, [S.png(40 * i, 120, 90)])
        st, out = call("POST", "/api/assets", body, ctype)
        print("create", st, (out.get("asset") or out).get("asset_no"))
    _, a = call("GET", "/api/assets?q=" + urllib.parse.quote("QA-BK 1"))
    first = a["assets"][0]
    _, d = call("GET", f"/api/assets/{first['id']}")
    cur = d.get("asset") or d
    body, ctype = S.multipart({"version": cur["version"], "name": cur["name"], "category_id": cat, "status": "maint", "latitude": 26.4207, "longitude": 50.0888, "notes": "edited for history", "confirm_nearby": "true"}, [])
    print("edit", call("PUT", f"/api/assets/{first['id']}", body, ctype)[0])


if __name__ == "__main__":
    login()
    if sys.argv[1] == "seed":
        seed()
    print(json.dumps(counts(), ensure_ascii=False))
