import { describe, expect, it } from 'vitest';
import { decodeMapPayload } from '../src/map/mapData';

const PAYLOAD = {
  columns: ['id', 'asset_no', 'name', 'category_id', 'status', 'longitude', 'latitude'],
  rows: [
    [1, 'GA-000001', 'Street light A', 3, 'good', 50.0888, 26.4207],
    [2, 'GA-000002', 'عمود ب', 3, 'maint', 50.2083, 26.2794],
    [3, 'GA-000003', 'Sign', 4, 'out', 50.145, 26.307],
  ],
  total: 3,
};

describe('GET /assets/map payload', () => {
  it('turns the compact table into assets by column name, whatever the column order', () => {
    const assets = decodeMapPayload({ ...PAYLOAD, columns: ['asset_no', 'id', 'name', 'category_id', 'status', 'latitude', 'longitude'], rows: [['GA-000009', 9, 'N', 1, 'good', 26.1, 50.1]] });
    expect(assets).toEqual([{ id: 9, asset_no: 'GA-000009', name: 'N', category_id: 1, status: 'good', longitude: 50.1, latitude: 26.1 }]);
  });
  it('keeps names as entered and the coordinates as numbers (lng, lat)', () => {
    const assets = decodeMapPayload(PAYLOAD);
    expect(assets[1]!.name).toBe('عمود ب');
    expect(assets[0]).toMatchObject({ longitude: 50.0888, latitude: 26.4207 });
  });
  it('ignores a row with a missing column instead of drawing a point at 0,0', () => {
    expect(decodeMapPayload({ columns: ['id', 'status'], rows: [[1, 'good']], total: 1 })).toEqual([]);
  });
});
