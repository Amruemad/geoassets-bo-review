import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type pg from 'pg';
import { testPool } from './db';
import { fakeFetch, EAST_AR } from './fixtures/boundary-service';
import { applyBoundaries, fetchBoundaries, BoundaryServiceError } from '../src/modules/boundaries/loader';

const pool = testPool();
let client: pg.PoolClient;

// Every test runs inside a transaction that is rolled back, so geoassets_test keeps no boundary rows.
beforeAll(async () => {
  client = await pool.connect();
});
afterAll(async () => {
  client.release();
  await pool.end();
});

async function inTx<T>(fn: () => Promise<T>): Promise<T> {
  await client.query('BEGIN');
  try {
    return await fn();
  } finally {
    await client.query('ROLLBACK');
  }
}

const counts = async () =>
  Object.fromEntries(
    (await client.query<{ layer: string; n: string }>('SELECT layer, count(*) n FROM boundary GROUP BY layer')).rows.map(
      (r) => [r.layer, Number(r.n)],
    ),
  );

describe('boundary loader (FR-029, D-060, D-066)', () => {
  it('fetches the four layers with paging, GeoJSON in 4326, and counts', async () => {
    const f = fakeFetch();
    const data = await fetchBoundaries('http://svc/MapServer', { fetch: f.fetch, pageSize: 2 });
    expect(data.map((d) => [d.layerId, d.serviceCount, d.features.length])).toEqual([
      [14, 3, 3], [0, 2, 2], [1, 1, 1], [2, 5, 5],
    ]);
    expect(f.calls.some((c) => c.includes('outSR=4326') && c.includes('f=geojson'))).toBe(true);
    expect(f.calls.filter((c) => c.includes('/2/query') && c.includes('resultOffset')).length).toBe(3); // 5 features, pages of 2
  });

  it('stores each layer with the right counts and skips features without code, name or geometry', async () => {
    const data = await fetchBoundaries('http://svc/MapServer', { fetch: fakeFetch().fetch });
    await inTx(async () => {
      const report = await applyBoundaries(client, data);
      expect(await counts()).toEqual({ province: 2, municipality: 2, sub_municipality: 1, district: 2 });
      expect(report.layers.find((l) => l.layer === 'district')).toMatchObject({ service: 5, loaded: 2, skipped: 3 });
      expect(report.layers.find((l) => l.layer === 'province')).toMatchObject({ service: 3, loaded: 2, skipped: 1 });
      expect(report.skipped.length).toBe(4);
      expect(report.skipped.map((s) => s.reason).sort()).toEqual(['no_code', 'no_code', 'no_geometry', 'no_name_ar'].sort());
    });
  });

  it('translates names, falls back to Arabic when English is missing (D-064)', async () => {
    const data = await fetchBoundaries('http://svc/MapServer', { fetch: fakeFetch().fetch });
    await inTx(async () => {
      await applyBoundaries(client, data);
      const rows = (
        await client.query('SELECT layer, muni_code, code, name_ar, name_en, parent_code FROM boundary ORDER BY layer, muni_code, code')
      ).rows;
      const pick = (layer: string, code: string, muni: string | null = null) =>
        rows.find((r) => r.layer === layer && r.code === code && r.muni_code === muni);
      expect(pick('province', '105')).toMatchObject({ name_ar: EAST_AR, name_en: 'Eastern Province', parent_code: null });
      expect(pick('province', '108')).toMatchObject({ name_ar: 'منطقة أخرى', name_en: 'منطقة أخرى' });
      expect(pick('municipality', '10501')).toMatchObject({ name_en: 'Dammam Municipality', parent_code: '105' });
      expect(pick('municipality', '10502')).toMatchObject({ name_ar: 'بلدية الخبر', name_en: 'بلدية الخبر' });
      expect(pick('sub_municipality', '1050101', '10501')).toMatchObject({ parent_code: '10501' });
      // District code 6 exists in two municipalities with different names (key includes muni_code).
      expect(pick('district', '6', '10501')).toMatchObject({ name_ar: 'حي الشاطئ', name_en: 'Al Shati', parent_code: '1050101' });
      expect(pick('district', '6', '10502')).toMatchObject({ name_ar: 'حي الراكة', name_en: 'حي الراكة', parent_code: '10502' });
    });
  });

  it('stores only valid MultiPolygons (ST_MakeValid)', async () => {
    const data = await fetchBoundaries('http://svc/MapServer', { fetch: fakeFetch().fetch });
    await inTx(async () => {
      await applyBoundaries(client, data);
      const bad = await client.query(
        "SELECT 1 FROM boundary WHERE NOT ST_IsValid(geom) OR GeometryType(geom) <> 'MULTIPOLYGON' OR ST_SRID(geom) <> 4326",
      );
      expect(bad.rowCount).toBe(0);
    });
  });

  it('merges features that share a key into one MultiPolygon instead of dropping one', async () => {
    const part = (x1: number, x2: number, id: number) => ({
      type: 'Feature',
      properties: { OBJECTID: id, MUNICIPALITY_NAME: 10501, SUB_MUNICIPALITY_NAME: 1050101, DISTRICT_NAME: 6, DISTRICT_ENGNAME: 6 },
      geometry: { type: 'Polygon', coordinates: [[[x1, 26.3], [x2, 26.3], [x2, 26.4], [x1, 26.4], [x1, 26.3]]] },
    });
    const features = { 14: [], 0: [], 1: [], 2: [part(50, 50.1, 1), part(50.3, 50.4, 2)] };
    const data = await fetchBoundaries('http://svc/MapServer', { fetch: fakeFetch({ features }).fetch });
    await inTx(async () => {
      const report = await applyBoundaries(client, data);
      expect(await counts()).toEqual({ district: 1 });
      expect(report.layers.find((l) => l.layer === 'district')).toMatchObject({ service: 2, loaded: 1, merged: 1, skipped: 0 });
      const r = await client.query<{ parts: number; covers_a: boolean; covers_b: boolean }>(
        `SELECT ST_NumGeometries(geom) parts,
                ST_Covers(geom, ST_SetSRID(ST_MakePoint(50.05, 26.35), 4326)) covers_a,
                ST_Covers(geom, ST_SetSRID(ST_MakePoint(50.35, 26.35), 4326)) covers_b
         FROM boundary`,
      );
      expect(r.rows[0]).toEqual({ parts: 2, covers_a: true, covers_b: true });
    });
  });

  it('is idempotent: a second run changes no row count and no key', async () => {
    const data = await fetchBoundaries('http://svc/MapServer', { fetch: fakeFetch().fetch });
    await inTx(async () => {
      await applyBoundaries(client, data);
      const ids = (await client.query('SELECT id FROM boundary ORDER BY id')).rows;
      await applyBoundaries(client, data);
      expect(await counts()).toEqual({ province: 2, municipality: 2, sub_municipality: 1, district: 2 });
      expect((await client.query('SELECT id FROM boundary ORDER BY id')).rows).toEqual(ids);
    });
  });

  it('updates a changed name on re-run and keeps the row id (user_district stays valid)', async () => {
    const first = await fetchBoundaries('http://svc/MapServer', { fetch: fakeFetch().fetch });
    await inTx(async () => {
      await applyBoundaries(client, first);
      const before = (await client.query("SELECT id FROM boundary WHERE layer='province' AND code='105'")).rows[0].id;
      await client.query("UPDATE boundary SET name_ar = 'old' WHERE layer='province' AND code='105'");
      await applyBoundaries(client, first);
      const row = (await client.query("SELECT id, name_ar FROM boundary WHERE layer='province' AND code='105'")).rows[0];
      expect(row).toEqual({ id: before, name_ar: EAST_AR });
    });
  });

  it('on a network failure throws a clear error and writes nothing', async () => {
    await inTx(async () => {
      await expect(
        fetchBoundaries('http://svc/MapServer', { fetch: fakeFetch({ failWith: new Error('getaddrinfo ENOTFOUND') }).fetch }),
      ).rejects.toThrow(BoundaryServiceError);
      await expect(
        fetchBoundaries('http://svc/MapServer', { fetch: fakeFetch({ failWith: new Error('getaddrinfo ENOTFOUND') }).fetch }),
      ).rejects.toThrow(/map service/i);
      expect(await counts()).toEqual({});
    });
  });

  it('refuses to load when the service returns fewer features than its count', async () => {
    const short = fakeFetch({ features: { 14: [], 0: [], 1: [], 2: [] } });
    // Count says 0 here; make count disagree by serving one feature fewer than the count in the second call.
    const f = short.fetch;
    const lying: typeof fetch = async (input, init) => {
      const url = new URL(String(input));
      if (url.searchParams.get('returnCountOnly') === 'true') return new Response(JSON.stringify({ count: 7 }));
      return f(input, init);
    };
    await expect(fetchBoundaries('http://svc/MapServer', { fetch: lying })).rejects.toThrow(/count/i);
  });
});
