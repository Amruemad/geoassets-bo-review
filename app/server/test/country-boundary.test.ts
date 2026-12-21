import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { boundaryLoaded, COUNTRY_FILE, isInsideKingdom, loadCountry } from '../src/modules/country/country';
import { owner } from './helpers';

// V2-T3: the Kingdom boundary (geoBoundaries gbOpen ADM0 SAU) and the representative set of points (project specification section 5).
// Every expectation is written next to its point. Coordinates are { lat, lng }; the function takes (lng, lat).
interface Case {
  name: string;
  lat: number;
  lng: number;
  inside: boolean;
}

const CASES: Case[] = [
  // Major cities: inside.
  { name: 'Riyadh', lat: 24.7136, lng: 46.6753, inside: true },
  { name: 'Jeddah', lat: 21.5433, lng: 39.1728, inside: true },
  { name: 'Dammam', lat: 26.4207, lng: 50.0888, inside: true },
  { name: 'Abha', lat: 18.2164, lng: 42.5053, inside: true },
  { name: 'Tabuk', lat: 28.3838, lng: 36.555, inside: true },
  { name: 'Madinah', lat: 24.4686, lng: 39.6142, inside: true },
  { name: 'Makkah', lat: 21.3891, lng: 39.8579, inside: true },
  { name: 'Al Khobar', lat: 26.2794, lng: 50.198, inside: true },
  { name: 'Dhahran', lat: 26.2361, lng: 50.0393, inside: true },
  { name: 'Hail', lat: 27.5114, lng: 41.7208, inside: true },
  { name: 'Najran', lat: 17.4917, lng: 44.1322, inside: true },
  { name: 'Jizan', lat: 16.8892, lng: 42.5511, inside: true },
  { name: 'Buraidah', lat: 26.326, lng: 43.975, inside: true },
  { name: 'Yanbu', lat: 24.0895, lng: 38.0618, inside: true },
  { name: 'Jubail inland', lat: 27.05, lng: 49.55, inside: true },
  { name: 'Hofuf', lat: 25.38, lng: 49.59, inside: true },
  { name: 'Arar', lat: 30.9753, lng: 41.0381, inside: true },
  { name: 'Sakaka', lat: 29.97, lng: 40.2, inside: true },
  { name: 'Empty Quarter', lat: 21.0, lng: 50.0, inside: true },
  // Gulf coast and islands: inside.
  { name: 'Tarout Island', lat: 26.5719, lng: 50.04, inside: true },
  { name: 'Ras Tanura', lat: 26.64, lng: 50.16, inside: true },
  { name: 'Farasan Islands (Farasan town)', lat: 16.7014, lng: 42.1333, inside: true },
  // Near the land border, a few km to tens of km on the Saudi side: inside.
  { name: 'Khafji (Kuwait side of the border to the north)', lat: 28.439, lng: 48.4913, inside: true },
  { name: 'Hafar Al-Batin (Kuwait/Iraq side)', lat: 28.4328, lng: 45.9708, inside: true },
  { name: 'Saudi desert south of Jordan', lat: 29.0, lng: 36.0, inside: true },
  { name: 'Saudi Empty Quarter near Oman and Yemen', lat: 20.0, lng: 52.0, inside: true },
  { name: 'Saudi Empty Quarter near the UAE', lat: 22.0, lng: 52.0, inside: true },
  { name: 'Sharurah near Yemen', lat: 17.4667, lng: 47.1167, inside: true },
  { name: 'Salwa area near Qatar', lat: 24.2, lng: 50.6, inside: true },
  // Neighbouring countries, on the other side of the border: outside.
  { name: 'Manama, Bahrain', lat: 26.2285, lng: 50.586, inside: false },
  { name: 'Doha, Qatar', lat: 25.2854, lng: 51.531, inside: false },
  { name: 'Dukhan, Qatar', lat: 25.43, lng: 50.78, inside: false },
  { name: 'Kuwait City', lat: 29.3759, lng: 47.9774, inside: false },
  { name: 'Aqaba, Jordan', lat: 29.5321, lng: 35.0063, inside: false },
  { name: 'Jordan, Maan governorate', lat: 30.0, lng: 36.0, inside: false },
  { name: 'Sanaa, Yemen', lat: 15.3694, lng: 44.191, inside: false },
  { name: 'Haradh area, Yemen', lat: 16.4, lng: 43.05, inside: false },
  { name: 'Salalah, Oman', lat: 17.0151, lng: 54.0924, inside: false },
  { name: 'Oman, interior east of the border', lat: 20.0, lng: 56.5, inside: false },
  { name: 'Abu Dhabi, UAE', lat: 24.4539, lng: 54.3773, inside: false },
  { name: 'UAE, Liwa side', lat: 24.0, lng: 55.0, inside: false },
  { name: 'Baghdad, Iraq', lat: 33.3152, lng: 44.3661, inside: false },
  { name: 'Iraq, west of Karbala', lat: 32.0, lng: 43.0, inside: false },
  { name: 'Amman, Jordan', lat: 31.95, lng: 35.93, inside: false },
  // Open sea: outside.
  { name: 'Red Sea, open water', lat: 22.0, lng: 37.8, inside: false },
  { name: 'Red Sea, north of Jeddah', lat: 20.0, lng: 38.0, inside: false },
  { name: 'Gulf, open water', lat: 27.5, lng: 50.8, inside: false },
  { name: 'Gulf, north of Qatar', lat: 26.6, lng: 51.2, inside: false },
  // Swapped latitude and longitude: outside.
  { name: 'Riyadh with latitude and longitude swapped', lat: 46.6753, lng: 24.7136, inside: false },
  { name: 'Dammam with latitude and longitude swapped', lat: 50.0888, lng: 26.4207, inside: false },
];

describe('country boundary: ST_Covers on the Kingdom polygon', () => {
  beforeAll(async () => {
    await loadCountry(owner);
  });
  afterAll(async () => {
    await owner.end();
  });

  it('has about 40 points in the representative set', () => {
    expect(CASES.length).toBeGreaterThanOrEqual(40);
    expect(CASES.filter((c) => c.inside).length).toBeGreaterThan(15);
    expect(CASES.filter((c) => !c.inside).length).toBeGreaterThan(15);
  });

  it.each(CASES)('$name ($lat, $lng) is inside = $inside', async (c) => {
    expect(await isInsideKingdom(owner, c.lng, c.lat)).toBe(c.inside);
  });

  it('a point on the boundary itself (a vertex of the file) is inside: no tolerance margin is needed', async () => {
    const file = JSON.parse(readFileSync(COUNTRY_FILE, 'utf8'));
    const vertices: [number, number][] = file.features[0].geometry.coordinates[0][0];
    for (const index of [0, Math.floor(vertices.length / 3), Math.floor(vertices.length / 2), vertices.length - 2]) {
      const [lng, lat] = vertices[index]!;
      expect(await isInsideKingdom(owner, lng, lat)).toBe(true);
    }
  });

  it('the stored boundary is one valid row for the country SAU', async () => {
    const { rows } = await owner.query("SELECT code, ST_IsValid(geom) AS valid, ST_NumGeometries(geom) AS parts FROM boundary WHERE layer = 'country'");
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ code: 'SAU', valid: true });
    expect(rows[0].parts).toBeGreaterThan(0);
  });

  it('loading again is safe: still one row, same data (idempotent)', async () => {
    const before = (await owner.query("SELECT id, loaded_at FROM boundary WHERE layer = 'country'")).rows;
    await loadCountry(owner);
    await loadCountry(owner, COUNTRY_FILE, { force: true });
    const after = (await owner.query("SELECT id FROM boundary WHERE layer = 'country'")).rows;
    expect(before).toHaveLength(1);
    expect(after).toHaveLength(1);
    expect(await boundaryLoaded(owner)).toBe(true);
  });

  it('loading is skipped when the stored hash matches the file, and done when it differs', async () => {
    const first = (await owner.query("SELECT loaded_at FROM boundary WHERE layer = 'country'")).rows[0].loaded_at;
    expect((await loadCountry(owner)).loaded).toBe(false);
    await owner.query("UPDATE boundary SET source_hash = 'old' WHERE layer = 'country'");
    expect((await loadCountry(owner)).loaded).toBe(true);
    const second = (await owner.query("SELECT loaded_at FROM boundary WHERE layer = 'country'")).rows[0].loaded_at;
    expect(second.getTime()).toBeGreaterThan(first.getTime());
  });

  it('boundaryLoaded is false with no country row', async () => {
    const client = await owner.connect();
    try {
      await client.query('BEGIN');
      await client.query("DELETE FROM boundary WHERE layer = 'country'");
      expect(await boundaryLoaded(client)).toBe(false);
    } finally {
      await client.query('ROLLBACK');
      client.release();
    }
  });
});
