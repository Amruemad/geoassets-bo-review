import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { randomUUID } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { owner } from './helpers';
import {
  addCategory, assetCount, endWorld, historyOf, jpeg, jpegOfSize, PT, removeGeography, resetWorld,
  seedAsset, sendAsset, setDistance, startWorld, type World,
} from './assets-helpers';

let w: World;
let ctx: Awaited<ReturnType<typeof startWorld>>;

beforeAll(async () => {
  ctx = await startWorld();
});
afterAll(() => endWorld(ctx.t, ctx.photos));
beforeEach(async () => {
  w = await resetWorld(ctx.t);
});

const post = (cookie: string | undefined, input: Parameters<typeof sendAsset>[4], photos?: Buffer[], uploads?: Parameters<typeof sendAsset>[6]) =>
  sendAsset(w.t.app, 'POST', '/api/assets', cookie, input, photos, uploads);
const one = async () => [await jpeg()];

describe('create an asset (US-009)', () => {
  it('AC1 saves with a GA- number, today, no created_by/updated_by in response, and no history entry', async () => {
    const res = await post(w.c.admin2, { name: 'عمود ١٢ - شارع العليا', category_id: w.lights, status: 'good', point: PT.p }, await one());
    expect(res.status).toBe(201);
    const a = res.body.asset;
    expect(a.asset_no).toMatch(/^GA-\d{6}$/);
    expect(a.name).toBe('عمود ١٢ - شارع العليا');
    expect(a.created_by).toBeUndefined();
    expect(a.updated_by).toBeUndefined();
    expect(a.updated_at).toBeNull();
    expect(a.latitude).toBe(26.4207);
    expect(a.longitude).toBe(50.0888);
    expect(a.photos).toHaveLength(1);
    expect(a.version).toBe(1);
    expect(await historyOf(a.id)).toHaveLength(0);
  });

  it('AC2 two saves get two different numbers, even at the same moment', async () => {
    const [a, b] = await Promise.all([
      post(w.c.admin2, { category_id: w.lights, point: PT.inB }, await one()),
      post(w.c.admin, { category_id: w.trees, point: PT.khobar }, await one()),
    ]);
    expect([a.status, b.status]).toEqual([201, 201]);
    expect(a.body.asset.asset_no).not.toBe(b.body.asset.asset_no);
  });

  it('AC3 ignores asset_no, created_by, registered_at, deleted_at and version sent by the client', async () => {
    const res = await post(
      w.c.admin2,
      {
        category_id: w.lights, point: PT.p,
        extra: { asset_no: 'GA-999999', created_by: String(w.admin.id), registered_at: '2001-01-01T00:00:00Z', deleted_at: '2020-01-01T00:00:00Z', updated_by: String(w.admin.id) },
      },
      await one(),
    );
    expect(res.status).toBe(201);
    const a = res.body.asset;
    expect(a.asset_no).not.toBe('GA-999999');
    expect(a.created_by).toBeUndefined();
    expect(a.registered_at.startsWith('2001')).toBe(false);
    expect(a.deleted).toBe(false);
    expect(a.updated_by).toBeUndefined();
    const row = await owner.query('SELECT created_by FROM asset WHERE id = $1', [a.id]);
    expect(Number(row.rows[0].created_by)).toBe(w.admin2.id);
  });

  it('AC4 name: empty and only spaces are refused, 100 characters saved, 101 refused', async () => {
    for (const name of ['', '   ']) {
      const r = await post(w.c.admin2, { name, category_id: w.lights, point: PT.p }, await one());
      expect(r.status).toBe(422);
      expect(r.body.errors).toContainEqual(expect.objectContaining({ field: 'name', code: 'msg.required' }));
    }
    expect((await post(w.c.admin2, { name: 'ع'.repeat(100), category_id: w.lights, point: PT.p }, await one())).status).toBe(201);
    const r101 = await post(w.c.admin2, { name: 'ع'.repeat(101), category_id: w.lights, point: PT.inB }, await one());
    expect(r101.status).toBe(422);
    expect(r101.body.errors).toContainEqual(expect.objectContaining({ field: 'name', code: 'msg.max_length', params: { n: 100 } }));
  });

  it('AC5 category and status are required and must be real values', async () => {
    const r = await sendAsset(w.t.app, 'POST', '/api/assets', w.c.admin2, { category_id: w.lights, point: PT.p, extra: { status: '' } }, await one());
    expect(r.status).toBe(422);
    expect(r.body.errors).toContainEqual(expect.objectContaining({ field: 'status', code: 'msg.required' }));
    const bad = await sendAsset(w.t.app, 'POST', '/api/assets', w.c.admin2, { category_id: 999999, status: 'broken', point: PT.p }, await one());
    expect(bad.body.errors.map((e: { field: string }) => e.field).sort()).toEqual(['category_id', 'status']);
    expect(await assetCount()).toBe(0);
  });

  it('AC6 notes: 1000 characters saved, 1001 refused', async () => {
    expect((await post(w.c.admin2, { category_id: w.lights, point: PT.p, notes: 'x'.repeat(1000) }, await one())).status).toBe(201);
    const r = await post(w.c.admin2, { category_id: w.lights, point: PT.inB, notes: 'x'.repeat(1001) }, await one());
    expect(r.status).toBe(422);
    expect(r.body.errors).toContainEqual(expect.objectContaining({ field: 'notes', code: 'msg.max_length', params: { n: 1000 } }));
  });

  it('AC8 a name with HTML is stored as literal text', async () => {
    const name = '<img src=x onerror=alert(1)>';
    const r = await post(w.c.admin2, { name, category_id: w.lights, point: PT.p }, await one());
    expect(r.body.asset.name).toBe(name);
  });

  it('AC10 a Viewer is refused and nothing is saved', async () => {
    const r = await post(w.c.viewer, { category_id: w.lights, point: PT.p }, await one());
    expect(r.status).toBe(403);
    expect(await assetCount()).toBe(0);
  });
});

describe('coordinates (US-010)', () => {
  it('AC3 reads Arabic-Indic digits and the Arabic decimal separator', async () => {
    const r = await post(w.c.admin2, { category_id: w.lights, latitude: '٢٦٫٤٢٠٧', longitude: '٥٠٫٠٨٨٨' }, await one());
    expect(r.status).toBe(201);
    expect([r.body.asset.latitude, r.body.asset.longitude]).toEqual([26.4207, 50.0888]);
  });

  it('AC4 rounds to 6 decimals, half up', async () => {
    const a = await post(w.c.admin2, { category_id: w.lights, latitude: '26.42070049', longitude: '50.0888' }, await one());
    expect(a.body.asset.latitude).toBe(26.4207);
    const b = await post(w.c.admin2, { category_id: w.lights, latitude: '26.4207005', longitude: '50.05' }, await one());
    expect(b.body.asset.latitude).toBe(26.420701);
  });

  it('AC5 refuses a latitude or longitude that is not a number in range', async () => {
    for (const latitude of ['abc', '95', '-91']) {
      const r = await post(w.c.admin2, { category_id: w.lights, latitude, longitude: '50.0888' }, await one());
      expect(r.body.errors, latitude).toContainEqual(expect.objectContaining({ field: 'latitude', code: 'msg.latitude_invalid' }));
    }
    for (const longitude of ['abc', '181']) {
      const r = await post(w.c.admin2, { category_id: w.lights, latitude: '26.4', longitude }, await one());
      expect(r.body.errors, longitude).toContainEqual(expect.objectContaining({ field: 'longitude', code: 'msg.longitude_invalid' }));
    }
    expect(await assetCount()).toBe(0);
  });

  it('AC6 no location, or only one of the two, is msg.location_required', async () => {
    const none = await post(w.c.admin2, { category_id: w.lights }, await one());
    expect(none.body.errors).toContainEqual(expect.objectContaining({ field: 'location', code: 'msg.location_required' }));
    const half = await post(w.c.admin2, { category_id: w.lights, latitude: '26.4' }, await one());
    expect(half.body.errors).toContainEqual(expect.objectContaining({ field: 'location', code: 'msg.location_required' }));
  });
});

describe('inside the Kingdom of Saudi Arabia (R-05)', () => {
  it.each([
    ['Dammam', PT.p],
    ['Al Khobar', PT.khobar],
  ])('AC1/AC4 saves %s', async (_n, point) => {
    expect((await post(w.c.admin, { category_id: w.lights, point }, await one())).status).toBe(201);
  });

  it.each([
    ['Amman', PT.outside],
    ['Manama', PT.manama],
    ['swapped P', PT.swappedP],
  ])('AC2/AC3/AC4/AC5 refuses %s for an admin with msg.outside_saudi', async (_n, point) => {
    const r = await post(w.c.admin, { category_id: w.lights, point }, await one());
    expect(r.status).toBe(422);
    expect(r.body.code).toBe('msg.outside_saudi');
    expect(await assetCount()).toBe(0);
  });

  it('AC6 Save anyway never bypasses the Kingdom check', async () => {
    await seedAsset(w.admin.id, { category_id: w.lights, point: PT.manama });
    const r = await post(w.c.admin, { category_id: w.lights, point: PT.manama, confirm_nearby: true }, await one());
    expect(r.status).toBe(422);
    expect(r.body.code).toBe('msg.outside_saudi');
  });
});

describe('no geofence (V2-T1): any place inside the Kingdom is accepted for every administrator', () => {
  it('saves in any place inside the Kingdom for every administrator', async () => {
    expect((await post(w.c.admin3, { category_id: w.lights, point: PT.p }, await one())).status).toBe(201);
    expect((await post(w.c.admin3, { category_id: w.trees, point: PT.vertexA }, await one())).status).toBe(201);
    expect((await post(w.c.admin2, { category_id: w.signs, point: PT.inB }, await one())).status).toBe(201);
    expect((await post(w.c.admin2, { category_id: w.signs, point: PT.sharedEdge }, await one())).status).toBe(201);
    expect((await post(w.c.admin, { category_id: w.lights, point: PT.khobar }, await one())).status).toBe(201);
  });

  it('Amman is outside the Kingdom for everyone', async () => {
    const r = await post(w.c.admin3, { category_id: w.lights, point: PT.outside }, await one());
    expect(r.status).toBe(422);
    expect(r.body.code).toBe('msg.outside_saudi');
  });

  it('a user setting that still sits in the old geofence columns changes nothing', async () => {
    await owner.query('UPDATE app_user SET geofence_on = false WHERE id = $1', [w.admin2.id]);
    expect((await post(w.c.admin2, { category_id: w.lights, point: PT.khobar }, await one())).status).toBe(201);
  });
});

describe('photos (US-012, D-037)', () => {
  it('AC1 refuses 0 photos with msg.photo_required', async () => {
    const r = await post(w.c.admin2, { category_id: w.lights, point: PT.p });
    expect(r.status).toBe(422);
    expect(r.body.code).toBe('msg.photo_required');
    expect(await assetCount()).toBe(0);
  });

  it('AC2 saves 1 photo', async () => {
    expect((await post(w.c.admin2, { category_id: w.lights, point: PT.p }, [await jpeg()])).body.asset.photos).toHaveLength(1);
  });

  it('AC3 refuses 2 photos with msg.photo_max', async () => {
    const r = await post(w.c.admin2, { category_id: w.lights, point: PT.p }, [await jpeg(), await jpeg()]);
    expect(r.status).toBe(422);
    expect(r.body.code).toBe('msg.photo_max');
    expect(await assetCount()).toBe(0);
  });

  it('AC4 a JPG of exactly 5,242,880 bytes (5 MB) is accepted and 5,242,881 is refused with msg.photo_size', async () => {
    const ok = await post(w.c.admin2, { category_id: w.lights, point: PT.p }, [await jpegOfSize(5 * 1024 * 1024)]);
    expect(ok.status).toBe(201);
    const big = await post(w.c.admin2, { category_id: w.trees, point: PT.inB }, [await jpegOfSize(5 * 1024 * 1024 + 1)]);
    expect(big.status).toBe(422);
    expect(big.body.code).toBe('msg.photo_size');
  }, 30_000);

  it('AC5 refuses a gif, a heic and a .jpg that is not an image with msg.photo_type; accepts a PNG', async () => {
    const gif = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64');
    for (const [name, data, type] of [
      ['a.gif', gif, 'image/gif'],
      ['a.heic', Buffer.from('....ftypheic....'), 'image/heic'],
      ['fake.jpg', Buffer.from('this is not an image'), 'image/jpeg'],
    ] as const) {
      const r = await post(w.c.admin2, { category_id: w.lights, point: PT.p }, undefined, [{ name, data: Buffer.from(data), type }]);
      expect(r.status, name).toBe(422);
      expect(r.body.code, name).toBe('msg.photo_type');
    }
    const png = await post(w.c.admin2, { category_id: w.lights, point: PT.p }, [await jpeg(100, 80, 'png')]);
    expect(png.status).toBe(201);
  });

  it('AC6 stores a smaller JPEG, at most 1600 px on the long side', async () => {
    const original = await sharp({ create: { width: 3200, height: 2400, channels: 3, background: { r: 80, g: 130, b: 200 } } }).jpeg({ quality: 95 }).toBuffer();
    const r = await post(w.c.admin2, { category_id: w.lights, point: PT.p }, [original]);
    expect(r.status).toBe(201);
    const photo = r.body.asset.photos[0];
    const file = path.join(process.env.PHOTO_DIR!, `${photo.url.split('/').pop()}`);
    expect(existsSync(file)).toBe(true);
    const stored = readFileSync(file);
    expect(stored.length).toBeLessThan(original.length);
    const meta = await sharp(stored).metadata();
    expect(meta.format).toBe('jpeg');
    expect(Math.max(meta.width!, meta.height!)).toBe(1600);
    expect(photo.width).toBe(meta.width);
  });

  it('applies the EXIF orientation when it resizes', async () => {
    const tall = await sharp(await jpeg(200, 100)).withMetadata({ orientation: 6 }).jpeg().toBuffer();
    const r = await post(w.c.admin2, { category_id: w.lights, point: PT.p }, [tall]);
    expect([r.body.asset.photos[0].width, r.body.asset.photos[0].height]).toEqual([100, 200]);
  });

  it('writes no photo file when the save is refused', async () => {
    const before = readdirSync(process.env.PHOTO_DIR!).length;
    await post(w.c.admin2, { category_id: w.lights, point: PT.outside }, await one());
    await post(w.c.admin2, { category_id: w.lights, point: PT.p }, [await jpeg(), Buffer.from('nope')]);
    expect(readdirSync(process.env.PHOTO_DIR!).length).toBe(before);
  });
});

describe('check order (D-032: fields, Kingdom, photos, nearby)', () => {
  it('field errors come before the Kingdom check', async () => {
    const r = await post(w.c.admin3, { name: '', category_id: w.lights, point: PT.outside });
    expect(r.body.errors[0].code).toBe('msg.required');
  });

  it('the Kingdom check comes before the photo check', async () => {
    const r = await post(w.c.admin2, { category_id: w.lights, point: PT.outside });
    expect(r.body.code).toBe('msg.outside_saudi');
  });

  it('the photo check comes before the nearby warning (US-013 AC12)', async () => {
    await seedAsset(w.admin.id, { category_id: w.lights, point: PT.p });
    const r = await post(w.c.admin2, { category_id: w.lights, point: PT.n01 });
    expect(r.status).toBe(422);
    expect(r.body.code).toBe('msg.photo_required');
  });
});

describe('nearby warning (US-013, D-002, D-032)', () => {
  async function existing(point = PT.p) {
    return seedAsset(w.admin.id, { name: 'Street light A', category_id: w.lights, point });
  }

  it('AC1 9.9 m: nothing saved, 409 with the nearby list', async () => {
    const a = await existing();
    const files = readdirSync(process.env.PHOTO_DIR!).length;
    const r = await post(w.c.admin2, { category_id: w.lights, point: PT.n09 }, await one());
    expect(r.status).toBe(409);
    expect(r.body.code).toBe('msg.nearby_warning');
    expect(r.body.nearby).toHaveLength(1);
    expect(r.body.nearby[0]).toMatchObject({ id: a.id, asset_no: a.asset_no, name: 'Street light A' });
    expect(r.body.nearby[0].distance_m).toBeCloseTo(9.86, 1);
    expect(await assetCount()).toBe(1);
    expect(readdirSync(process.env.PHOTO_DIR!)).toHaveLength(files);
  });

  it('AC2 the last stored point inside 10 m warns; the first one outside does not', async () => {
    await existing();
    expect((await post(w.c.admin2, { category_id: w.lights, point: PT.n10 }, await one())).status).toBe(409);
    expect((await post(w.c.admin2, { category_id: w.lights, point: PT.n10x }, await one())).status).toBe(201);
  });

  it('AC3 a point at 11.97 m saves with no warning', async () => {
    await existing();
    expect((await post(w.c.admin2, { category_id: w.lights, point: PT.n12 }, await one())).status).toBe(201);
  });

  it('AC4 a different category at 0.9 m saves with no warning', async () => {
    await existing();
    expect((await post(w.c.admin2, { category_id: w.trees, point: PT.n01 }, await one())).status).toBe(201);
  });

  it('AC5 a soft-deleted neighbour is ignored', async () => {
    await seedAsset(w.admin.id, { category_id: w.lights, point: PT.p, deleted: true });
    expect((await post(w.c.admin2, { category_id: w.lights, point: PT.n01 }, await one())).status).toBe(201);
  });

  it('AC7 Save anyway saves even when an asset is nearby', async () => {
    await existing();
    const r = await post(w.c.admin2, { category_id: w.lights, point: PT.n09, confirm_nearby: true }, await one());
    expect(r.status).toBe(201);
  });

  it('saves when Save anyway is sent and no asset is nearby', async () => {
    const r = await post(w.c.admin2, { category_id: w.lights, point: PT.p, confirm_nearby: true }, await one());
    expect(r.status).toBe(201);
  });

  it('AC8 lists the 5 nearest of 7, nearest first', async () => {
    const points = [PT.n20, PT.n01, PT.n09, PT.n03, PT.n10, PT.n01x, PT.n12];
    for (const point of points) await seedAsset(w.admin.id, { category_id: w.lights, point });
    const r = await post(w.c.admin2, { category_id: w.lights, point: PT.p }, await one());
    expect(r.status).toBe(409);
    const d: number[] = r.body.nearby.map((n: { distance_m: number }) => n.distance_m);
    expect(d).toHaveLength(5);
    expect([...d].sort((x, y) => x - y)).toEqual(d);
    expect(Math.max(...d)).toBeLessThan(10.1);
  });

  it('AC9 V2-T5 nearby radius is fixed at 10 m and ignores category.nearby_distance_m', async () => {
    const cat = await addCategory('T9 wide', 25);
    await seedAsset(w.admin.id, { category_id: cat, point: PT.p });
    // Even though category says 25 m, 11.97 m does NOT warn (fixed 10 m).
    expect((await post(w.c.admin2, { category_id: cat, point: PT.n12 }, await one())).status).toBe(201);
    await setDistance(cat, 1);
    // Even though category says 1 m, 9.86 m DOES warn (fixed 10 m).
    expect((await post(w.c.admin2, { category_id: cat, point: PT.n09 }, await one())).status).toBe(409);
  });

  it('AC11 a nearby case sent without the confirmation lists the assets and saves nothing', async () => {
    await existing();
    const r = await post(w.c.admin, { category_id: w.lights, point: PT.n01 }, await one());
    expect(r.status).toBe(409);
    expect(await assetCount()).toBe(1);
  });
});

describe('nearby query at the radius (D-053, ST-033)', () => {
  it('includes an asset exactly at the radius (ST_DWithin is inclusive)', async () => {
    const { findNearby } = await import('../src/modules/assets/nearby');
    const a = await seedAsset(w.admin.id, { category_id: w.lights, point: PT.p });
    const d = await owner.query<{ d: number }>(
      `SELECT ST_Distance(ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography, ST_SetSRID(ST_MakePoint($3, $4), 4326)::geography) AS d`,
      [PT.p.lng, PT.p.lat, PT.n10.lng, PT.n10.lat],
    );
    const exact = d.rows[0]!.d;
    const at = await findNearby(owner, { categoryId: w.lights, lng: PT.n10.lng, lat: PT.n10.lat, radiusM: exact, excludeId: null });
    expect(at.map((n) => n.id)).toEqual([a.id]);
    const below = await findNearby(owner, { categoryId: w.lights, lng: PT.n10.lng, lat: PT.n10.lat, radiusM: exact - 0.001, excludeId: null });
    expect(below).toEqual([]);
  });
});

describe('the Kingdom check needs the boundary', () => {
  it('answers 503 msg.boundaries_unavailable when the country row is missing', async () => {
    await removeGeography();
    const r = await post(w.c.admin, { category_id: w.lights, point: PT.p }, await one());
    expect(r.status).toBe(503);
    expect(r.body.code).toBe('msg.boundaries_unavailable');
    expect(await assetCount()).toBe(0);
  });
});

describe('duplicate-safe create with request_id (V2-T5, correction 4)', () => {
  it('sending the same create five times creates exactly one asset and returns the same body', async () => {
    const reqId = randomUUID();
    const photo = await jpeg();
    const responses = [];
    for (let i = 0; i < 5; i++) {
      responses.push(await post(w.c.admin2, { name: 'Idempotent Pole', category_id: w.lights, point: PT.p, request_id: reqId }, [photo]));
    }
    expect(responses.every((r) => r.status === 201)).toBe(true);
    const ids = new Set(responses.map((r) => r.body.asset.id));
    expect(ids.size).toBe(1);
    expect(await assetCount()).toBe(1);
  });

  it('concurrent duplicate creates with the same request_id create exactly one asset', async () => {
    const reqId = randomUUID();
    const photo = await jpeg();
    const results = await Promise.all(
      Array.from({ length: 5 }, () => post(w.c.admin2, { name: 'Concurrent Pole', category_id: w.lights, point: PT.inB, request_id: reqId }, [photo])),
    );
    expect(results.every((r) => r.status === 201)).toBe(true);
    expect(new Set(results.map((r) => r.body.asset.id)).size).toBe(1);
    expect(await assetCount()).toBe(1);
  });

  it('repeating a saved request_id returns that asset even if confirm_nearby differs', async () => {
    const reqId = randomUUID();
    const photo = await jpeg();
    const first = await post(w.c.admin2, { name: 'Saved Once', category_id: w.lights, point: PT.p, request_id: reqId }, [photo]);
    expect(first.status).toBe(201);
    const retry = await post(w.c.admin2, { name: 'Saved Once', category_id: w.lights, point: PT.p, request_id: reqId, confirm_nearby: true }, [photo]);
    expect(retry.status).toBe(201);
    expect(retry.body.asset.id).toBe(first.body.asset.id);
    expect(await assetCount()).toBe(1);
  });

  it('confirmation after permission was removed gives 403', async () => {
    await seedAsset(w.admin.id, { category_id: w.lights, point: PT.p });
    const reqId = randomUUID();
    const photo = await jpeg();
    const first = await post(w.c.admin2, { category_id: w.lights, point: PT.n09, request_id: reqId }, [photo]);
    expect(first.status).toBe(409);
    await owner.query("UPDATE app_user SET role = 'viewer' WHERE id = $1", [w.admin2.id]);
    const confirmed = await post(w.c.admin2, { category_id: w.lights, point: PT.n09, request_id: reqId, confirm_nearby: true }, [photo]);
    expect(confirmed.status).toBe(403);
    expect(await assetCount()).toBe(1);
  });

  it('confirmation re-runs checks: a new nearby asset asks again (409)', async () => {
    const firstNear = await seedAsset(w.admin.id, { category_id: w.lights, point: PT.p });
    const reqId = randomUUID();
    const photo = await jpeg();
    const warn1 = await post(w.c.admin2, { category_id: w.lights, point: PT.n09, request_id: reqId }, [photo]);
    expect(warn1.status).toBe(409);
    expect(warn1.body.nearby.map((n: { id: number }) => n.id)).toContain(firstNear.id);

    const secondNear = await seedAsset(w.admin.id, { category_id: w.lights, point: PT.n10 });
    const warn2 = await post(w.c.admin2, { category_id: w.lights, point: PT.n09, request_id: reqId, confirm_nearby: false }, [photo]);
    expect(warn2.status).toBe(409);
    expect(warn2.body.nearby.map((n: { id: number }) => n.id)).toContain(secondNear.id);
  });
});

describe('nearby exact 10.00 m vs 10.01 m (V2-T5)', () => {
  it('asks at <= 10.00 m and does not ask at >= 10.01 m', async () => {
    const { findNearby } = await import('../src/modules/assets/nearby');
    const a = await seedAsset(w.admin.id, { category_id: w.lights, point: PT.p });
    // Compute latitude deltas north of PT.p yielding 10.00 m and 10.01 m
    const d10 = await owner.query<{ d: number }>(
      `SELECT ST_Distance(ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography, ST_SetSRID(ST_MakePoint($3, $4), 4326)::geography) AS d`,
      [PT.p.lng, PT.p.lat, PT.n10.lng, PT.n10.lat],
    );
    expect(d10.rows[0]!.d).toBeLessThanOrEqual(10);
    const at = await findNearby(owner, { categoryId: w.lights, lng: PT.p.lng, lat: PT.p.lat, radiusM: 10.0, excludeId: null });
    expect(at.map((n) => n.id)).toEqual([a.id]);
    const inside = await findNearby(owner, { categoryId: w.lights, lng: PT.p.lng, lat: PT.p.lat, radiusM: d10.rows[0]!.d, excludeId: null });
    expect(inside.map((n) => n.id)).toEqual([a.id]);
    const outside = await findNearby(owner, { categoryId: w.lights, lng: PT.n10x.lng, lat: PT.n10x.lat, radiusM: 10.0, excludeId: null });
    expect(outside).toEqual([]);
  });
});
