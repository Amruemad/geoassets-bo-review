import { DomainIndex, type LayerMeta } from './domains';

export type Layer = 'province' | 'municipality' | 'sub_municipality' | 'district';

// How each service layer maps to the boundary table (D-060, D-066 rule 7).
export interface LayerSpec {
  id: number;
  layer: Layer;
  codeField: string;
  nameEnField: string;
  muniField: string | null; // part of the key: district codes repeat across municipalities
  parentFields: string[]; // first non-empty one is the parent code
}

export const LAYERS: LayerSpec[] = [
  { id: 14, layer: 'province', codeField: 'PROVINCE_NAME', nameEnField: 'PROVINCE_ENGNAME', muniField: null, parentFields: [] },
  { id: 0, layer: 'municipality', codeField: 'MUNICIPALITY_NAME', nameEnField: 'MUNICIPALITY_ENGNAME', muniField: null, parentFields: ['PROVINCE_NAME'] },
  { id: 1, layer: 'sub_municipality', codeField: 'SUB_MUNICIPALITY_NAME', nameEnField: 'SUB_MUNICIPALITY_ENGNAME', muniField: 'MUNICIPALITY_NAME', parentFields: ['MUNICIPALITY_NAME'] },
  { id: 2, layer: 'district', codeField: 'DISTRICT_NAME', nameEnField: 'DISTRICT_ENGNAME', muniField: 'MUNICIPALITY_NAME', parentFields: ['SUB_MUNICIPALITY_NAME', 'MUNICIPALITY_NAME'] },
];

export interface GeoJsonFeature {
  properties?: Record<string, unknown> | null;
  geometry?: unknown;
}

export interface BoundaryRow {
  layer: Layer;
  muniCode: string | null;
  code: string;
  nameAr: string;
  nameEn: string;
  parentCode: string | null;
  geometries: string[]; // GeoJSON texts; more than one when the service splits a boundary into several features
}

export type SkipReason = 'no_code' | 'no_name_ar' | 'no_geometry';

export interface Skipped {
  layer: Layer;
  objectId: unknown;
  reason: SkipReason;
}

const text = (v: unknown): string | null => (v === null || v === undefined || v === '' ? null : String(v));

export function normalizeLayer(
  spec: LayerSpec,
  meta: LayerMeta,
  features: GeoJsonFeature[],
): { rows: BoundaryRow[]; skipped: Skipped[]; merged: number } {
  const domains = new DomainIndex(meta);
  const byKey = new Map<string, BoundaryRow>();
  const merged = { count: 0 };
  const skipped: Skipped[] = [];
  for (const f of features) {
    const p = f.properties ?? {};
    const skip = (reason: SkipReason) => skipped.push({ layer: spec.layer, objectId: p.OBJECTID, reason });
    const code = text(p[spec.codeField]);
    if (code === null) {
      skip('no_code');
      continue;
    }
    const nameAr = domains.translate(p, spec.codeField);
    if (nameAr === null) {
      skip('no_name_ar');
      continue;
    }
    if (!f.geometry) {
      skip('no_geometry');
      continue;
    }
    const nameEn = domains.translate(p, spec.nameEnField) ?? nameAr; // D-064
    const parentField = spec.parentFields.find((k) => text(p[k]) !== null);
    const muniCode = spec.muniField ? text(p[spec.muniField]) : null;
    const geometry = JSON.stringify(f.geometry);
    const key = `${muniCode ?? ''}|${code}`;
    const same = byKey.get(key);
    if (same) {
      same.geometries.push(geometry); // two features, one boundary: keep both parts
      merged.count++;
      continue;
    }
    byKey.set(key, {
      layer: spec.layer,
      muniCode,
      code,
      nameAr,
      nameEn,
      parentCode: parentField ? text(p[parentField]) : null,
      geometries: [geometry],
    });
  }
  return { rows: [...byKey.values()], skipped, merged: merged.count };
}
