import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type pg from 'pg';
import { testPool } from './db';
import { fakeFetch, POINTS } from './fixtures/boundary-service';
import { applyBoundaries, fetchBoundaries } from '../src/modules/boundaries/loader';
import { boundariesLoaded, districtAt, isInsideProvince, isInsideUserDistricts } from '../src/modules/boundaries/checks';

const pool = testPool();
let client: pg.PoolClient;

beforeAll(async () => {
  client = await pool.connect();
});
afterAll(async () => {
  client.release();
  await pool.end();
});

async function inTx<T>(load: boolean, fn: () => Promise<T>): Promise<T> {
  await client.query('BEGIN');
  try {
    if (load) await applyBoundaries(client, await fetchBoundaries('http://svc/MapServer', { fetch: fakeFetch().fetch }));
    return await fn();
  } finally {
    await client.query('ROLLBACK');
  }
}

async function newUser(): Promise<number> {
  const r = await client.query<{ id: string }>(
    "INSERT INTO app_user (username, full_name, role, password_hash) VALUES ('geo_' || md5(random()::text), 'Geo', 'viewer', 'x') RETURNING id",
  );
  return Number(r.rows[0]!.id);
}
async function districtId(muni: string): Promise<number> {
  const r = await client.query<{ id: string }>("SELECT id FROM boundary WHERE layer='district' AND muni_code=$1", [muni]);
  return Number(r.rows[0]!.id);
}

describe('Eastern Province check (US-011, D-062)', () => {
  it('accepts Dammam and refuses Manama', () =>
    inTx(true, async () => {
      expect(await isInsideProvince(client, POINTS.dammam.lng, POINTS.dammam.lat)).toBe(true);
      expect(await isInsideProvince(client, POINTS.manama.lng, POINTS.manama.lat)).toBe(false);
    }));

  it('counts a point exactly on the province edge as inside (ST_Covers)', () =>
    inTx(true, async () => {
      expect(await isInsideProvince(client, POINTS.provinceEdge.lng, POINTS.provinceEdge.lat)).toBe(true);
    }));

  it('ignores other provinces: a point in province 108 is not inside', () =>
    inTx(true, async () => {
      expect(await isInsideProvince(client, 52.5, 20.5)).toBe(false);
    }));
});

describe('district lookup (FR-029)', () => {
  it('returns the district with its names, or null', () =>
    inTx(true, async () => {
      const a = await districtAt(client, POINTS.inDistrictA.lng, POINTS.inDistrictA.lat);
      expect(a).toMatchObject({ code: '6', muni_code: '10501', name_ar: 'حي الشاطئ', name_en: 'Al Shati' });
      const b = await districtAt(client, POINTS.inDistrictB.lng, POINTS.inDistrictB.lat);
      expect(b).toMatchObject({ code: '6', muni_code: '10502', name_ar: 'حي الراكة' });
      expect(await districtAt(client, POINTS.inProvinceNoDistrict.lng, POINTS.inProvinceNoDistrict.lat)).toBeNull();
    }));

  it('picks one district, the lowest id, for a point on a shared edge', () =>
    inTx(true, async () => {
      const hit = await districtAt(client, POINTS.onSharedEdge.lng, POINTS.onSharedEdge.lat);
      expect(hit?.muni_code).toBe('10501');
    }));
});

describe('user district lookup (no route calls it any more; removed with the boundary code)', () => {
  it('allows inside, allows on the border, blocks outside, allows in the second district', () =>
    inTx(true, async () => {
      const user = await newUser();
      await client.query('INSERT INTO user_district (user_id, boundary_id) VALUES ($1, $2)', [user, await districtId('10501')]);
      expect(await isInsideUserDistricts(client, user, POINTS.inDistrictA.lng, POINTS.inDistrictA.lat)).toBe(true);
      expect(await isInsideUserDistricts(client, user, POINTS.onSharedEdge.lng, POINTS.onSharedEdge.lat)).toBe(true);
      expect(await isInsideUserDistricts(client, user, POINTS.inDistrictB.lng, POINTS.inDistrictB.lat)).toBe(false);
      await client.query('INSERT INTO user_district (user_id, boundary_id) VALUES ($1, $2)', [user, await districtId('10502')]);
      expect(await isInsideUserDistricts(client, user, POINTS.inDistrictB.lng, POINTS.inDistrictB.lat)).toBe(true);
    }));

  it('blocks a user with no districts and a point outside every district', () =>
    inTx(true, async () => {
      const user = await newUser();
      expect(await isInsideUserDistricts(client, user, POINTS.inDistrictA.lng, POINTS.inDistrictA.lat)).toBe(false);
      await client.query('INSERT INTO user_district (user_id, boundary_id) VALUES ($1, $2)', [user, await districtId('10501')]);
      expect(await isInsideUserDistricts(client, user, POINTS.inProvinceNoDistrict.lng, POINTS.inProvinceNoDistrict.lat)).toBe(false);
    }));

  it("does not use another user's districts", () =>
    inTx(true, async () => {
      const [u1, u2] = [await newUser(), await newUser()];
      await client.query('INSERT INTO user_district (user_id, boundary_id) VALUES ($1, $2)', [u1, await districtId('10501')]);
      expect(await isInsideUserDistricts(client, u2, POINTS.inDistrictA.lng, POINTS.inDistrictA.lat)).toBe(false);
    }));
});

describe('boundaries loaded?', () => {
  it('is false when the boundary table is empty and true after a load', async () => {
    await inTx(false, async () => {
      await client.query('DELETE FROM user_district');
      await client.query('DELETE FROM boundary');
      expect(await boundariesLoaded(client)).toBe(false);
    });
    await inTx(true, async () => {
      expect(await boundariesLoaded(client)).toBe(true);
    });
  });

  it('is false when the Eastern Province or the districts are missing', () =>
    inTx(true, async () => {
      await client.query("DELETE FROM boundary WHERE layer = 'district'");
      expect(await boundariesLoaded(client)).toBe(false);
    }));
});
