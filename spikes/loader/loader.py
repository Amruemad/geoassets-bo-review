"""SPIKE CODE (TASK-005), not the product.

Map-service loader spike: reads the 4 boundary layers from the BO's ArcGIS MapServer as GeoJSON
in EPSG:4326, translates coded-value domains to Arabic/English names (English missing -> Arabic, D-064),
checks geometry validity, tests known points against the Eastern Province (code 105), and writes:
  out/raw/<layer>.geojson     raw service responses (cache; --offline re-uses them)
  out/boundaries.geojson      normalised features (type, code, name_ar, name_en, parent_code)
  out/summary.json            counts, validity, timings, point checks
  ../map/points.json          10,000 random points inside the Eastern Province (seeded)

Run:  .venv/Scripts/python spikes/loader/loader.py            (live: 4 count + 4 data requests + 4 metadata)
      .venv/Scripts/python spikes/loader/loader.py --offline  (uses out/raw cache, no network)
"""
import json
import random
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

from shapely import make_valid
from shapely.geometry import MultiPolygon, Point, mapping, shape
from shapely.prepared import prep
from shapely.validation import explain_validity

from domains import DomainIndex, bilingual_name

SERVICE = "https://geoservices1.syadtech.com/arcgis/rest/services/eastern_maps/MAPVIEWR_PUBLIC/MapServer"
HERE = Path(__file__).parent
OUT = HERE / "out"
RAW = OUT / "raw"
PAGE = 2000  # service maxRecordCount (D-060)

# layer id, type, code field, Arabic name field, English name field, parent field(s) in priority order
LAYERS = [
    (14, "province", "PROVINCE_NAME", "PROVINCE_NAME", "PROVINCE_ENGNAME", []),
    (0, "municipality", "MUNICIPALITY_NAME", "MUNICIPALITY_NAME", "MUNICIPALITY_ENGNAME", ["PROVINCE_NAME"]),
    (1, "sub_municipality", "SUB_MUNICIPALITY_NAME", "SUB_MUNICIPALITY_NAME", "SUB_MUNICIPALITY_ENGNAME",
     ["MUNICIPALITY_NAME"]),
    (2, "district", "DISTRICT_NAME", "DISTRICT_NAME", "DISTRICT_ENGNAME",
     ["SUB_MUNICIPALITY_NAME", "MUNICIPALITY_NAME"]),
]

# (label, lng, lat, expected inside Eastern Province)
TEST_POINTS = [
    ("Dammam (King Fahd Park area)", 50.0888, 26.4207, True),
    ("Al Khobar (corniche)", 50.2083, 26.2794, True),
    ("Dhahran (KFUPM)", 50.1450, 26.3070, True),
    ("Riyadh", 46.6753, 24.7136, False),
    ("Jeddah", 39.1925, 21.4858, False),
    ("Manama (Bahrain)", 50.5860, 26.2285, False),
    ("Arabian Gulf (between Dammam and Bahrain)", 50.4000, 26.4500, False),
]

offline = "--offline" in sys.argv
requests_made = 0


def get_json(url):
    global requests_made
    req = urllib.request.Request(url, headers={"User-Agent": "spike-loader/0.1"})
    t0 = time.perf_counter()
    with urllib.request.urlopen(req, timeout=120) as r:
        body = r.read()
    requests_made += 1
    return json.loads(body.decode("utf-8")), time.perf_counter() - t0, len(body)


def fetch_layer(layer_id):
    """Returns (meta, geojson, stats). Pages with resultOffset if the service caps the response."""
    cache = RAW / f"{layer_id}.json"
    if offline:
        c = json.loads(cache.read_text(encoding="utf-8"))
        return c["meta"], c["geojson"], c["stats"]
    meta, t_meta, _ = get_json(f"{SERVICE}/{layer_id}?f=json")
    q = {"where": "1=1", "returnCountOnly": "true", "f": "json"}
    count, t_count, _ = get_json(f"{SERVICE}/{layer_id}/query?{urllib.parse.urlencode(q)}")
    features, t_data, size, pages, offset = [], 0.0, 0, 0, 0
    while True:
        q = {"where": "1=1", "outFields": "*", "outSR": "4326", "f": "geojson", "returnGeometry": "true",
             "orderByFields": "OBJECTID", "resultOffset": offset, "resultRecordCount": PAGE}
        gj, t, n = get_json(f"{SERVICE}/{layer_id}/query?{urllib.parse.urlencode(q)}")
        features += gj.get("features", [])
        t_data += t
        size += n
        pages += 1
        if not gj.get("exceededTransferLimit") and not gj.get("properties", {}).get("exceededTransferLimit"):
            break
        offset += PAGE
    stats = {"service_count": count.get("count"), "data_seconds": round(t_data, 2),
             "meta_seconds": round(t_meta, 2), "count_seconds": round(t_count, 2),
             "bytes": size, "pages": pages}
    geojson = {"type": "FeatureCollection", "features": features}
    RAW.mkdir(parents=True, exist_ok=True)
    cache.write_text(json.dumps({"meta": meta, "geojson": geojson, "stats": stats}, ensure_ascii=False),
                     encoding="utf-8")
    return meta, geojson, stats


def to_multipolygon(geom):
    if geom.geom_type == "Polygon":
        return MultiPolygon([geom])
    if geom.geom_type == "MultiPolygon":
        return geom
    polys = [g for g in getattr(geom, "geoms", []) if g.geom_type in ("Polygon", "MultiPolygon")]
    parts = []
    for g in polys:
        parts += list(g.geoms) if g.geom_type == "MultiPolygon" else [g]
    return MultiPolygon(parts)


def main():
    t_all = time.perf_counter()
    OUT.mkdir(parents=True, exist_ok=True)
    out_features, summary, geoms = [], {"layers": {}}, {}
    for layer_id, kind, code_f, ar_f, en_f, parent_fs in LAYERS:
        t0 = time.perf_counter()
        meta, gj, stats = fetch_layer(layer_id)
        ix = DomainIndex(meta)
        feats = gj["features"]
        invalid, invalid_reasons, null_geom, vertices = 0, {}, 0, 0
        missing_ar, en_fallback, codes = 0, 0, []
        bbox = [180, 90, -180, -90]
        for f in feats:
            p = f["properties"]
            ar, en, fb = bilingual_name(ix, p, ar_f, en_f)
            missing_ar += ar is None
            en_fallback += fb
            code = p.get(code_f)
            codes.append(code)
            parent = next((p.get(k) for k in parent_fs if p.get(k) is not None), None)
            if not f.get("geometry"):
                null_geom += 1
                continue
            g = shape(f["geometry"])
            vertices += len(g.exterior.coords) if g.geom_type == "Polygon" else sum(
                len(x.exterior.coords) for x in g.geoms)
            if not g.is_valid:
                invalid += 1
                reason = explain_validity(g).split("[")[0].strip()
                invalid_reasons[reason] = invalid_reasons.get(reason, 0) + 1
                g = make_valid(g)
            g = to_multipolygon(g)
            b = g.bounds
            bbox = [min(bbox[0], b[0]), min(bbox[1], b[1]), max(bbox[2], b[2]), max(bbox[3], b[3])]
            geoms.setdefault(kind, []).append((code, ar, en, g))
            out_features.append({"type": "Feature", "geometry": mapping(g), "properties": {
                "type": kind, "code": code, "name_ar": ar, "name_en": en, "en_fallback": fb,
                "parent_code": parent, "objectid": p.get("OBJECTID")}})
        dup_codes = sorted({c for c in codes if codes.count(c) > 1 and c is not None})
        summary["layers"][kind] = {
            "layer_id": layer_id, "features": len(feats), **stats,
            "null_geometry": null_geom, "invalid_geometry": invalid, "invalid_reasons": invalid_reasons,
            "vertices": vertices, "missing_arabic_name": missing_ar, "english_fallback_to_arabic": en_fallback,
            "null_code": codes.count(None), "duplicate_codes": dup_codes,
            "bbox_4326": [round(v, 4) for v in bbox], "layer_seconds": round(time.perf_counter() - t0, 2)}

    # Eastern Province (code 105) and point checks
    east = [g for code, ar, en, g in geoms["province"] if code == 105]
    assert len(east) == 1, f"expected exactly one province with code 105, got {len(east)}"
    east = east[0]
    pe = prep(east)
    names = {code: (ar, en) for code, ar, en, _ in geoms["province"]}
    summary["eastern_province"] = {"code": 105, "name_ar": names[105][0], "name_en": names[105][1],
                                   "is_valid": east.is_valid, "parts": len(east.geoms),
                                   "bbox_4326": [round(v, 4) for v in east.bounds]}
    districts = geoms.get("district", [])
    checks = []
    for label, lng, lat, expected in TEST_POINTS:
        pt = Point(lng, lat)
        inside = pe.covers(pt)
        dist = next(((ar, en) for _, ar, en, g in districts if g.covers(pt)), None)
        prov = next((en for code, ar, en, g in geoms["province"] if g.covers(pt)), None)
        checks.append({"point": label, "lng": lng, "lat": lat, "expected_inside": expected,
                       "inside_eastern_province": inside, "pass": inside == expected,
                       "province_hit": prov, "district": dist})
    summary["point_checks"] = checks

    # 10,000 random points inside the Eastern Province, for the map spike (and PostGIS later)
    rnd = random.Random(20261210)
    minx, miny, maxx, maxy = east.bounds
    pts, tries = [], 0
    while len(pts) < 10000:
        lng, lat = rnd.uniform(minx, maxx), rnd.uniform(miny, maxy)
        tries += 1
        if pe.covers(Point(lng, lat)):
            pts.append([round(lng, 6), round(lat, 6), rnd.choice(["good", "needs_maintenance", "out_of_service"])])
    (HERE.parent / "map" / "points.json").write_text(json.dumps(pts), encoding="utf-8")
    summary["random_points"] = {"count": len(pts), "tries": tries, "seed": 20261210}

    (OUT / "boundaries.geojson").write_text(
        json.dumps({"type": "FeatureCollection", "features": out_features}, ensure_ascii=False), encoding="utf-8")
    summary["requests_made"] = requests_made
    summary["offline"] = offline
    summary["total_seconds"] = round(time.perf_counter() - t_all, 2)
    (OUT / "summary.json").write_text(json.dumps(summary, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(summary, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
