import { randomBytes } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import type { FastifyInstance } from 'fastify';
import { APP_ORIGIN, cleanupTestData, HOST, owner, sessionCookie, type Reply } from './helpers';

// Fixture geography for the asset tests (D-032 point 5): a small Eastern Province box, two districts
// that share the edge lng 50.15, and points with known positions. Tests never use the live service.
export const MUNI = 't9_asset';

export const PT = {
  // P (Dammam), inside district A.
  p: { lat: 26.4207, lng: 50.0888 },
  // Nearby test points, due north of P (stored coordinates).
  n01: { lat: 26.420708, lng: 50.0888 }, // 0.886 m
  n01x: { lat: 26.42071, lng: 50.0888 }, // 1.108 m
  n03: { lat: 26.420727, lng: 50.0888 }, // 2.991 m
  n09: { lat: 26.420789, lng: 50.0888 }, // 9.861 m
  n10: { lat: 26.42079, lng: 50.0888 }, // 9.972 m
  n10x: { lat: 26.420791, lng: 50.0888 }, // 10.082 m
  n12: { lat: 26.420808, lng: 50.0888 }, // 11.966 m
  n20: { lat: 26.42088, lng: 50.0888 }, // 19.943 m
  n25: { lat: 26.420925, lng: 50.0888 }, // 24.929 m
  n25x: { lat: 26.420926, lng: 50.0888 }, // 25.040 m
  n30: { lat: 26.420971, lng: 50.0888 }, // 30.025 m
  // District B interior, and a vertex shared by A and B.
  inB: { lat: 26.42, lng: 50.2 },
  sharedEdge: { lat: 26.42, lng: 50.15 },
  // A vertex of district A.
  vertexA: { lat: 26.38, lng: 50.05 },
  // Just outside district A to the west (still in the province).
  outsideA: { lat: 26.42, lng: 50.04 },
  // Inside the province, outside every district.
  khobar: { lat: 26.2794, lng: 50.198 },
  // Outside the province.
  riyadh: { lat: 24.7136, lng: 46.6753 },
  manama: { lat: 26.2285, lng: 50.586 },
  swappedP: { lat: 50.0888, lng: 26.4207 },
  // A vertex of the fixture province polygon, and a point about 100 m west of it.
  provinceVertex: { lat: 26, lng: 49 },
  provinceOutside: { lat: 26, lng: 48.999 },
};

export interface Fixture {
  provinceId: number;
  districtA: number;
  districtB: number;
}

const box = (x1: number, y1: number, x2: number, y2: number) => `ST_Multi(ST_MakeEnvelope(${x1}, ${y1}, ${x2}, ${y2}, 4326))`;

export async function loadGeography(): Promise<Fixture> {
  await removeGeography();
  const ins = async (layer: string, code: string, ar: string, en: string | null, geom: string) => {
    const r = await owner.query<{ id: string }>(
      `INSERT INTO boundary (layer, muni_code, code, name_ar, name_en, geom) VALUES ($1, $2, $3, $4, $5, ${geom}) RETURNING id`,
      [layer, MUNI, code, ar, en],
    );
    return Number(r.rows[0]!.id);
  };
  const provinceId = await ins('province', '105', 'المنطقة الشرقية', 'Eastern Province', box(49, 25, 50.5, 27));
  const districtA = await ins('district', 'A', 'العليا', 'Al Olaya', box(50.05, 26.38, 50.15, 26.46));
  const districtB = await ins('district', 'B', 'الملز', 'Al Malaz', box(50.15, 26.38, 50.25, 26.46));
  return { provinceId, districtA, districtB };
}

export async function removeGeography(): Promise<void> {
  await owner.query("DELETE FROM user_district WHERE boundary_id IN (SELECT id FROM boundary WHERE muni_code = $1)", [MUNI]);
  await owner.query('DELETE FROM boundary WHERE muni_code = $1', [MUNI]);
}

export async function categoryId(nameEn: string): Promise<number> {
  const r = await owner.query<{ id: string }>('SELECT id FROM category WHERE name_en = $1', [nameEn]);
  return Number(r.rows[0]!.id);
}

export async function addCategory(nameEn: string, distance: number): Promise<number> {
  const r = await owner.query<{ id: string }>(
    "INSERT INTO category (name_ar, name_en, nearby_distance_m) VALUES ($1, $2, $3) RETURNING id",
    [`ت ${nameEn}`, nameEn, distance],
  );
  return Number(r.rows[0]!.id);
}

export async function setDistance(id: number, metres: number): Promise<void> {
  await owner.query('UPDATE category SET nearby_distance_m = $2 WHERE id = $1', [id, metres]);
}

// Removes everything the asset tests created. Runs before cleanupTestData (asset rows reference users).
export async function cleanupAssets(): Promise<void> {
  const mine = "(SELECT id FROM app_user WHERE username LIKE 't\\_%')";
  await owner.query(`DELETE FROM asset_history WHERE user_id IN ${mine} OR asset_id IN (SELECT id FROM asset WHERE created_by IN ${mine})`);
  await owner.query(`DELETE FROM asset_photo WHERE asset_id IN (SELECT id FROM asset WHERE created_by IN ${mine})`);
  await owner.query(`DELETE FROM asset WHERE created_by IN ${mine}`);
  await owner.query("DELETE FROM category WHERE name_en LIKE 'T9 %'");
}

export async function cleanupAll(): Promise<void> {
  await cleanupAssets();
  await cleanupTestData();
}

export function photoDirForTests(): { dir: string; remove: () => void } {
  const dir = mkdtempSync(path.join(tmpdir(), 'ga-photos-'));
  return { dir, remove: () => rmSync(dir, { recursive: true, force: true }) };
}

// A real image: random noise so that it compresses badly (like a phone photo).
export async function jpeg(width = 200, height = 120, format: 'jpeg' | 'png' = 'jpeg'): Promise<Buffer> {
  const noise = randomBytes(width * height * 3);
  const img = sharp(noise, { raw: { width, height, channels: 3 } });
  return format === 'jpeg' ? img.jpeg({ quality: 95 }).toBuffer() : img.png().toBuffer();
}

// A JPEG padded with trailing bytes to an exact size; decoders ignore bytes after the end-of-image marker.
export async function jpegOfSize(bytes: number): Promise<Buffer> {
  const base = await jpeg(200, 120);
  return Buffer.concat([base, Buffer.alloc(bytes - base.length)]);
}

export interface Upload {
  name: string;
  data: Buffer;
  type?: string;
  field?: string;
}

// Builds a multipart/form-data request body by hand, so tests do not depend on a client library.
export function multipart(fields: Record<string, string | number | boolean | undefined | (string | number)[]>, files: Upload[] = []) {
  const boundary = `----ga${randomBytes(8).toString('hex')}`;
  const chunks: Buffer[] = [];
  const push = (s: string) => chunks.push(Buffer.from(s, 'utf8'));
  for (const [key, value] of Object.entries(fields)) {
    if (value === undefined) continue;
    for (const v of Array.isArray(value) ? value : [value]) {
      push(`--${boundary}\r\nContent-Disposition: form-data; name="${key}"\r\n\r\n${v}\r\n`);
    }
  }
  for (const f of files) {
    push(`--${boundary}\r\nContent-Disposition: form-data; name="${f.field ?? 'photos'}"; filename="${f.name}"\r\nContent-Type: ${f.type ?? 'image/jpeg'}\r\n\r\n`);
    chunks.push(f.data);
    push('\r\n');
  }
  push(`--${boundary}--\r\n`);
  return { payload: Buffer.concat(chunks), contentType: `multipart/form-data; boundary=${boundary}` };
}

export interface AssetInput {
  name?: string;
  category_id?: number;
  status?: string;
  notes?: string;
  point?: { lat: number; lng: number };
  latitude?: string | number;
  longitude?: string | number;
  confirm_nearby?: boolean;
  version?: number;
  keep_photos?: string;
  extra?: Record<string, string>;
}

// Sends POST or PUT /api/assets as multipart, the way the pages do.
export async function sendAsset(
  app: FastifyInstance,
  method: 'POST' | 'PUT',
  url: string,
  cookie: string | undefined,
  input: AssetInput,
  photos: Buffer[] = [],
  uploads?: Upload[],
): Promise<Reply> {
  const fields: Record<string, string | number | boolean | undefined> = {
    name: input.name ?? (method === 'POST' ? 'Test asset' : undefined),
    category_id: input.category_id,
    status: input.status ?? (method === 'POST' ? 'good' : undefined),
    notes: input.notes,
    latitude: input.latitude ?? input.point?.lat,
    longitude: input.longitude ?? input.point?.lng,
    confirm_nearby: input.confirm_nearby ? 'true' : undefined,
    version: input.version,
    keep_photos: input.keep_photos,
    ...input.extra,
  };
  const files = uploads ?? photos.map((data, i) => ({ name: `p${i}.jpg`, data }));
  const { payload, contentType } = multipart(fields, files);
  return inject(app, method, url, cookie, payload, contentType);
}

export async function inject(
  app: FastifyInstance,
  method: string,
  url: string,
  cookie: string | undefined,
  payload: Buffer | object | undefined,
  contentType?: string,
): Promise<Reply> {
  const headers: Record<string, string> = { host: HOST, origin: APP_ORIGIN };
  if (cookie) headers.cookie = cookie;
  if (contentType) headers['content-type'] = contentType;
  const res = await app.inject({ method: method as 'GET', url, headers, ...(payload !== undefined ? { payload: payload as Buffer } : {}) });
  let body: unknown;
  try {
    body = res.body ? JSON.parse(res.body) : undefined;
  } catch {
    body = undefined;
  }
  const sc = res.headers['set-cookie'];
  return {
    status: res.statusCode,
    body,
    raw: res.body,
    headers: res.headers,
    setCookie: sc === undefined ? [] : Array.isArray(sc) ? sc : [String(sc)],
  };
}

export { sessionCookie };

// ---- one world per test: users with sessions, the fixture geography and the seeded categories ----

import { call, createUser, loginAs, makeApp, type FixtureUser, type TestApp } from './helpers';

export interface World {
  t: TestApp;
  fx: Fixture;
  admin: FixtureUser;
  de: FixtureUser; // Data Entry, geofencing off
  de2: FixtureUser; // Data Entry, geofencing on, district A only
  de3: FixtureUser; // Data Entry, geofencing on, districts A and B
  viewer: FixtureUser;
  c: { admin: string; de: string; de2: string; de3: string; viewer: string };
  lights: number;
  trees: number;
  signs: number;
}

export async function startWorld(): Promise<{ t: TestApp; photos: ReturnType<typeof photoDirForTests> }> {
  const photos = photoDirForTests();
  process.env.PHOTO_DIR = photos.dir;
  return { t: await makeApp(), photos };
}

export async function resetWorld(t: TestApp): Promise<World> {
  await cleanupAll();
  const fx = await loadGeography();
  const [admin, de, de2, de3, viewer] = [
    await createUser({ role: 'admin', name: 'Admin One' }),
    await createUser({ role: 'data_entry', name: 'De One' }),
    await createUser({ role: 'data_entry', name: 'De Two' }),
    await createUser({ role: 'data_entry', name: 'De Three' }),
    await createUser({ role: 'viewer', name: 'Viewer One' }),
  ];
  await owner.query('UPDATE app_user SET geofence_on = true WHERE id = ANY($1::bigint[])', [[de2.id, de3.id]]);
  await owner.query('INSERT INTO user_district (user_id, boundary_id) VALUES ($1, $2), ($3, $2), ($3, $4)', [de2.id, fx.districtA, de3.id, fx.districtB]);
  const c = {
    admin: await loginAs(t.app, admin),
    de: await loginAs(t.app, de),
    de2: await loginAs(t.app, de2),
    de3: await loginAs(t.app, de3),
    viewer: await loginAs(t.app, viewer),
  };
  return {
    t, fx, admin, de, de2, de3, viewer, c,
    lights: await categoryId('Street lights'),
    trees: await categoryId('Trees'),
    signs: await categoryId('Guide signs'),
  };
}

export async function endWorld(t: TestApp, photos: { remove: () => void }): Promise<void> {
  await cleanupAll();
  await removeGeography();
  await t.close();
  await owner.end();
  photos.remove();
}

// Inserts an asset directly (owner connection), for list, edit and delete tests.
export async function seedAsset(
  userId: number,
  o: { name?: string; category_id: number; status?: string; point: { lat: number; lng: number }; notes?: string; deleted?: boolean; registered_at?: string; photos?: number },
): Promise<{ id: number; asset_no: string }> {
  const r = await owner.query<{ id: string; asset_no: string }>(
    `INSERT INTO asset (name, category_id, status, location, notes, created_by, registered_at, deleted_at, deleted_by)
     VALUES ($1, $2, $3, ST_SetSRID(ST_MakePoint($4, $5), 4326), $6, $7, COALESCE($8::timestamptz, now()),
             CASE WHEN $9 THEN now() END, CASE WHEN $9 THEN $7::bigint END)
     RETURNING id, asset_no`,
    [o.name ?? 'Seed asset', o.category_id, o.status ?? 'good', o.point.lng, o.point.lat, o.notes ?? null, userId, o.registered_at ?? null, o.deleted ?? false],
  );
  const id = Number(r.rows[0]!.id);
  for (let i = 1; i <= (o.photos ?? 0); i++) {
    await owner.query(
      "INSERT INTO asset_photo (asset_id, file_name, width, height, bytes, position) VALUES ($1, $2, 10, 10, 100, $3)",
      [id, `00000000-0000-4000-8000-${String(id).padStart(8, '0')}${String(i).padStart(4, '0')}.jpg`, i],
    );
  }
  return { id, asset_no: r.rows[0]!.asset_no };
}

export async function assetCount(): Promise<number> {
  const r = await owner.query<{ n: string }>("SELECT count(*) AS n FROM asset WHERE created_by IN (SELECT id FROM app_user WHERE username LIKE 't\\_%')");
  return Number(r.rows[0]!.n);
}

export async function historyOf(assetId: number) {
  const r = await owner.query('SELECT * FROM asset_history WHERE asset_id = $1 ORDER BY id', [assetId]);
  return r.rows as { id: string; user_id: string; action: string; changes: Record<string, { old?: unknown; new?: unknown }>; nearby_confirmed: string[] | null }[];
}

export async function historyCount(): Promise<number> {
  const r = await owner.query<{ n: string }>('SELECT count(*) AS n FROM asset_history');
  return Number(r.rows[0]!.n);
}

export { call };
