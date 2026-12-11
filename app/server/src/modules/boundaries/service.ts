import type { LayerMeta } from './domains';
import type { GeoJsonFeature } from './normalize';

export class BoundaryServiceError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = 'BoundaryServiceError';
  }
}

export interface FetchOptions {
  fetch?: typeof fetch;
  pageSize?: number;
}

export const MAP_SERVICE_URL =
  'https://geoservices1.syadtech.com/arcgis/rest/services/eastern_maps/MAPVIEWR_PUBLIC/MapServer';
export const PAGE_SIZE = 2000; // the service's maxRecordCount (D-060)

async function getJson(f: typeof fetch, url: string): Promise<Record<string, unknown>> {
  let res: Response;
  try {
    res = await f(url, { signal: AbortSignal.timeout(120_000) });
  } catch (err) {
    throw new BoundaryServiceError(`Cannot reach the map service: ${(err as Error).message}`, { cause: err });
  }
  if (!res.ok) throw new BoundaryServiceError(`The map service answered ${res.status} for ${url}`);
  const body = (await res.json()) as Record<string, unknown>;
  if (body.error) throw new BoundaryServiceError(`The map service returned an error: ${JSON.stringify(body.error)}`);
  return body;
}

export interface LayerData {
  layerId: number;
  meta: LayerMeta;
  serviceCount: number;
  features: GeoJsonFeature[];
}

// Reads one layer: metadata (for the domains), the feature count, then all features as GeoJSON in 4326.
export async function fetchLayer(baseUrl: string, layerId: number, opts: FetchOptions = {}): Promise<LayerData> {
  const f = opts.fetch ?? fetch;
  const pageSize = opts.pageSize ?? PAGE_SIZE;
  const meta = (await getJson(f, `${baseUrl}/${layerId}?f=json`)) as LayerMeta;
  const countBody = await getJson(f, `${baseUrl}/${layerId}/query?where=1%3D1&returnCountOnly=true&f=json`);
  const serviceCount = Number(countBody.count);
  const features: GeoJsonFeature[] = [];
  for (let offset = 0; ; offset += pageSize) {
    const q = new URLSearchParams({
      where: '1=1',
      outFields: '*',
      outSR: '4326',
      f: 'geojson',
      returnGeometry: 'true',
      orderByFields: 'OBJECTID',
      resultOffset: String(offset),
      resultRecordCount: String(pageSize),
    });
    const page = await getJson(f, `${baseUrl}/${layerId}/query?${q}`);
    const got = (page.features as GeoJsonFeature[] | undefined) ?? [];
    features.push(...got);
    const more = page.exceededTransferLimit === true || (page.properties as { exceededTransferLimit?: boolean } | undefined)?.exceededTransferLimit === true;
    if (!more || got.length === 0) break;
  }
  if (features.length !== serviceCount) {
    throw new BoundaryServiceError(
      `Layer ${layerId}: the service reports a count of ${serviceCount} but returned ${features.length} features`,
    );
  }
  return { layerId, meta, serviceCount, features };
}
