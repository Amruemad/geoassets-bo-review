import type { StatusCode } from '../pages/assets/filterStore';

// GET /api/assets/map answers one compact table: { columns, rows, total } (TASK-009 notes). One array per asset.
export interface MapAsset {
  id: number;
  asset_no: string;
  name: string;
  category_id: number;
  status: StatusCode;
  longitude: number;
  latitude: number;
}

export interface MapPayload {
  columns: string[];
  rows: unknown[][];
  total: number;
}

const NEEDED: (keyof MapAsset)[] = ['id', 'asset_no', 'name', 'category_id', 'status', 'longitude', 'latitude'];

export function decodeMapPayload(payload: MapPayload): MapAsset[] {
  const at = Object.fromEntries(NEEDED.map((c) => [c, payload.columns.indexOf(c)])) as Record<keyof MapAsset, number>;
  if (NEEDED.some((c) => at[c] < 0)) return [];
  return payload.rows.map((r) => ({
    id: r[at.id] as number,
    asset_no: r[at.asset_no] as string,
    name: r[at.name] as string,
    category_id: r[at.category_id] as number,
    status: r[at.status] as StatusCode,
    longitude: r[at.longitude] as number,
    latitude: r[at.latitude] as number,
  }));
}
