// Small fixture that imitates the BO's map service (D-060): layer metadata with coded-value domains,
// GeoJSON features in EPSG:4326, and a fake fetch. Tests never touch the network.

type Ring = [number, number][];
const sq = (x1: number, y1: number, x2: number, y2: number): Ring => [
  [x1, y1], [x2, y1], [x2, y2], [x1, y2], [x1, y1],
];
const polygon = (ring: Ring) => ({ type: 'Polygon', coordinates: [ring] });

const cv = (pairs: [number, string][]) => ({
  type: 'codedValue',
  codedValues: pairs.map(([code, name]) => ({ code, name })),
});

export const EAST_AR = 'المنطقة الشرقية';
export const OTHER_AR = 'منطقة أخرى';

// Eastern Province fixture box: lng 49 to 50.5, lat 25 to 27 (so Manama, east of it, is outside).

// Known corner points (D-032) for the checks.
export const POINTS = {
  dammam: { lng: 50.0888, lat: 26.4207 },
  manama: { lng: 50.586, lat: 26.2285 },
  inDistrictA: { lng: 50.1, lat: 26.35 },
  inDistrictB: { lng: 50.3, lat: 26.35 },
  onSharedEdge: { lng: 50.2, lat: 26.35 },
  provinceEdge: { lng: 49, lat: 26 },
  inProvinceNoDistrict: { lng: 50.45, lat: 26.8 },
};

export const LAYER_META: Record<number, unknown> = {
  14: {
    name: 'Province_Boundary',
    fields: [
      { name: 'PROVINCE_NAME', domain: cv([[105, EAST_AR], [108, OTHER_AR]]) },
      { name: 'PROVINCE_ENGNAME', domain: cv([[105, 'Eastern Province']]) },
    ],
  },
  0: {
    name: 'Municipality_Boundary',
    typeIdField: 'Province_Name',
    fields: [
      { name: 'MUNICIPALITY_NAME', domain: cv([]) },
      { name: 'MUNICIPALITY_ENGNAME', domain: cv([]) },
    ],
    types: [
      {
        id: 105,
        domains: {
          MUNICIPALITY_NAME: cv([[10501, 'بلدية الدمام'], [10502, 'بلدية الخبر']]),
          MUNICIPALITY_ENGNAME: cv([[10501, 'Dammam Municipality']]),
        },
      },
    ],
  },
  1: {
    name: 'Sub_Municipality_Boundary',
    typeIdField: 'Municipality_Name',
    fields: [{ name: 'SUB_MUNICIPALITY_NAME' }],
    types: [
      { id: 10501, domains: { SUB_MUNICIPALITY_NAME: cv([[1050101, 'بلدية فرعية ١']]) } },
    ],
  },
  2: {
    name: 'District_Boundary',
    typeIdField: 'MUNICIPALITY_NAME',
    fields: [{ name: 'DISTRICT_NAME' }, { name: 'DISTRICT_ENGNAME' }],
    types: [
      {
        id: 10501,
        domains: {
          DISTRICT_NAME: cv([[6, 'حي الشاطئ']]),
          DISTRICT_ENGNAME: cv([[6, 'Al Shati']]),
        },
      },
      // Same district code 6 in another municipality, with another name (D-066 key).
      { id: 10502, domains: { DISTRICT_NAME: cv([[6, 'حي الراكة']]) } },
    ],
  },
};

const feature = (properties: Record<string, unknown>, geometry: unknown) => ({
  type: 'Feature',
  properties,
  geometry,
});

// A bowtie: self-intersecting, so invalid as served (like the real Eastern Province).
const bowtie: Ring = [[52, 20], [53, 21], [53, 20], [52, 21], [52, 20]];

export const LAYER_FEATURES: Record<number, unknown[]> = {
  14: [
    feature({ OBJECTID: 1, PROVINCE_NAME: 105, PROVINCE_ENGNAME: 105 }, polygon(sq(49, 25, 50.5, 27))),
    feature({ OBJECTID: 2, PROVINCE_NAME: 108, PROVINCE_ENGNAME: null }, polygon(bowtie)),
    feature({ OBJECTID: 3, PROVINCE_NAME: null, PROVINCE_ENGNAME: null }, polygon(sq(10, 10, 11, 11))),
  ],
  0: [
    feature({ OBJECTID: 1, PROVINCE_NAME: 105, Province_Name: 105, MUNICIPALITY_NAME: 10501, MUNICIPALITY_ENGNAME: 10501 }, polygon(sq(50, 26, 50.25, 26.5))),
    feature({ OBJECTID: 2, PROVINCE_NAME: 105, Province_Name: 105, MUNICIPALITY_NAME: 10502, MUNICIPALITY_ENGNAME: null }, polygon(sq(50.25, 26, 50.5, 26.5))),
  ],
  1: [
    feature({ OBJECTID: 1, MUNICIPALITY_NAME: 10501, Municipality_Name: 10501, SUB_MUNICIPALITY_NAME: 1050101 }, polygon(sq(50, 26, 50.25, 26.5))),
  ],
  2: [
    feature({ OBJECTID: 1, MUNICIPALITY_NAME: 10501, SUB_MUNICIPALITY_NAME: 1050101, DISTRICT_NAME: 6, DISTRICT_ENGNAME: 6 }, polygon(sq(50, 26.3, 50.2, 26.4))),
    // Same code 6, other municipality, no sub-municipality, no English name.
    feature({ OBJECTID: 2, MUNICIPALITY_NAME: 10502, SUB_MUNICIPALITY_NAME: null, DISTRICT_NAME: 6, DISTRICT_ENGNAME: null }, polygon(sq(50.2, 26.3, 50.4, 26.4))),
    // No code: skipped and logged.
    feature({ OBJECTID: 3, MUNICIPALITY_NAME: 10501, SUB_MUNICIPALITY_NAME: null, DISTRICT_NAME: null, DISTRICT_ENGNAME: null }, polygon(sq(50.4, 26.3, 50.45, 26.4))),
    // Code with no Arabic name in the domain: skipped and logged.
    feature({ OBJECTID: 4, MUNICIPALITY_NAME: 10501, SUB_MUNICIPALITY_NAME: null, DISTRICT_NAME: 99, DISTRICT_ENGNAME: null }, polygon(sq(50.45, 26.3, 50.5, 26.4))),
    // No geometry: skipped and logged.
    feature({ OBJECTID: 5, MUNICIPALITY_NAME: 10501, SUB_MUNICIPALITY_NAME: null, DISTRICT_NAME: 6, DISTRICT_ENGNAME: null }, null),
  ],
};

export interface FakeFetchOptions {
  failWith?: Error;
  features?: Record<number, unknown[]>;
}

// Serves the metadata, count and paged GeoJSON endpoints like ArcGIS Server does.
export function fakeFetch(opts: FakeFetchOptions = {}): { fetch: typeof fetch; calls: string[] } {
  const calls: string[] = [];
  const features = opts.features ?? LAYER_FEATURES;
  const impl = async (input: string | URL | Request): Promise<Response> => {
    const url = new URL(String(input));
    calls.push(url.pathname + url.search);
    if (opts.failWith) throw opts.failWith;
    const m = /\/(\d+)(\/query)?$/.exec(url.pathname);
    if (!m) return new Response('not found', { status: 404 });
    const layer = Number(m[1]);
    const all = features[layer] ?? [];
    const json = (body: unknown) => new Response(JSON.stringify(body), { status: 200 });
    if (!m[2]) return json(LAYER_META[layer]);
    if (url.searchParams.get('returnCountOnly') === 'true') return json({ count: all.length });
    const offset = Number(url.searchParams.get('resultOffset') ?? 0);
    const size = Number(url.searchParams.get('resultRecordCount') ?? 2000);
    const page = all.slice(offset, offset + size);
    return json({
      type: 'FeatureCollection',
      features: page,
      ...(offset + size < all.length ? { exceededTransferLimit: true } : {}),
    });
  };
  return { fetch: impl as typeof fetch, calls };
}
