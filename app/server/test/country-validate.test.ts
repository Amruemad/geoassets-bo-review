import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { loadCountry } from '../src/modules/country/country';
import { owner } from './helpers';

// A bad file is refused and the stored boundary stays as it was.
const dir = mkdtempSync(path.join(tmpdir(), 'ga-country-'));
afterAll(async () => {
  rmSync(dir, { recursive: true, force: true });
  await owner.end();
});

function write(name: string, json: unknown): string {
  const f = path.join(dir, name);
  writeFileSync(f, JSON.stringify(json));
  return f;
}
const ring = (pts: [number, number][]) => [[...pts, pts[0]!]];
const feature = (geometry: unknown) => ({ type: 'FeatureCollection', features: [{ type: 'Feature', properties: {}, geometry }] });

describe('loadCountry refuses a bad file', () => {
  it('not a FeatureCollection', async () => {
    await expect(loadCountry(owner, write('a.json', { type: 'Feature' }), { force: true })).rejects.toThrow(/FeatureCollection/);
  });
  it('a point instead of a polygon', async () => {
    await expect(loadCountry(owner, write('b.json', feature({ type: 'Point', coordinates: [45, 25] })), { force: true })).rejects.toThrow(/Polygon/);
  });
  it('coordinates outside the Kingdom area (swapped latitude and longitude)', async () => {
    const g = { type: 'Polygon', coordinates: ring([[25, 40], [26, 40], [26, 41], [25, 41]]) };
    await expect(loadCountry(owner, write('c.json', feature(g)), { force: true })).rejects.toThrow(/range/);
  });
  it('leaves the stored boundary unchanged after a refusal', async () => {
    const { rows } = await owner.query("SELECT count(*) AS n FROM boundary WHERE layer = 'country'");
    expect(rows[0].n).toBe('1');
  });
  it('repairs an invalid polygon (bow tie) with ST_MakeValid, and stores a valid one', async () => {
    const bow = { type: 'Polygon', coordinates: ring([[40, 20], [50, 30], [50, 20], [40, 30]]) };
    const r = await loadCountry(owner, write('d.json', feature(bow)), { force: true });
    expect(r.repaired).toBe(true);
    const { rows } = await owner.query("SELECT ST_IsValid(geom) AS v FROM boundary WHERE layer = 'country'");
    expect(rows[0].v).toBe(true);
    await loadCountry(owner, undefined, { force: true }); // put the real file back
  });
});
