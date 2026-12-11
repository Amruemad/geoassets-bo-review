import { api } from '../../api';
import type { FieldErrors } from '../../validation';
import type { AssetField } from './rules';

// The request and the answers of POST /api/assets and PUT /api/assets/:id (TASK-009 notes). Multipart, because the
// photos travel in the same request (D-070). The page builds the body with Western digits only (D-025).
export interface Nearby {
  id: number;
  asset_no: string;
  name: string;
  distance_m: number;
}

export interface SubmitInput {
  name: string;
  category_id: number;
  status: 'good' | 'maint' | 'out';
  notes: string;
  lat: number;
  lng: number;
  confirmNearby: boolean;
  newPhotos: File[];
  /** Edit only. */
  version?: number;
  keepPhotoIds?: number[];
}

export function buildAssetForm(input: SubmitInput): FormData {
  const f = new FormData();
  f.append('name', input.name);
  f.append('category_id', String(input.category_id));
  f.append('status', input.status);
  f.append('notes', input.notes);
  f.append('latitude', input.lat.toFixed(6));
  f.append('longitude', input.lng.toFixed(6));
  if (input.confirmNearby) f.append('confirm_nearby', 'true');
  if (input.version !== undefined) f.append('version', String(input.version));
  if (input.keepPhotoIds) f.append('keep_photos', input.keepPhotoIds.join(','));
  for (const p of input.newPhotos) f.append('photos', p);
  return f;
}

export type Failure =
  | { kind: 'nearby'; nearby: Nearby[] }
  | { kind: 'conflict' }
  | { kind: 'outside' }
  | { kind: 'geofence'; params?: Record<string, string | number> }
  | { kind: 'nobound' }
  | { kind: 'fields'; errors: FieldErrors<AssetField> }
  | { kind: 'failed' };

const FIELD_OF: Record<string, AssetField> = { name: 'name', category_id: 'category_id', status: 'status', notes: 'notes', location: 'location', latitude: 'location', longitude: 'location', photos: 'photos' };

export function interpretFailure(status: number, body: Record<string, unknown>): Failure {
  const code = typeof body.code === 'string' ? body.code : '';
  if (status === 409 && code === 'msg.nearby_warning') return { kind: 'nearby', nearby: (body.nearby as Nearby[]) ?? [] };
  if (status === 409 && code === 'msg.edit_conflict') return { kind: 'conflict' };
  if (code === 'msg.outside_province') return { kind: 'outside' };
  if (status === 403 && code === 'msg.geofence_blocked') return { kind: 'geofence', params: body.params as Record<string, string | number> | undefined };
  if (status === 503 && code === 'msg.boundaries_unavailable') return { kind: 'nobound' };
  if (status === 422) {
    const list = Array.isArray(body.errors) ? (body.errors as { field: string; code: string; params?: Record<string, number> }[]) : body.field ? [{ field: String(body.field), code }] : [];
    const errors: FieldErrors<AssetField> = {};
    for (const e of list) {
      const field = FIELD_OF[e.field];
      if (field && !errors[field]) errors[field] = e.params ? { code: e.code, params: e.params } : { code: e.code };
    }
    if (Object.keys(errors).length > 0) return { kind: 'fields', errors };
  }
  return { kind: 'failed' };
}

export type SubmitResult = { kind: 'saved'; id: number } | Failure;

// The api() helper sends JSON; the form sends multipart, so it makes its own request. A lost session (401) goes through
// the shared handler by asking "who am I" once more.
export async function submitAsset(path: string, method: 'POST' | 'PUT', body: FormData): Promise<SubmitResult> {
  let res: Response;
  try {
    res = await fetch(path, { method, body, credentials: 'same-origin' });
  } catch {
    return { kind: 'failed' };
  }
  const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (res.ok) return { kind: 'saved', id: ((json.asset as { id?: number } | undefined)?.id) ?? 0 };
  if (res.status === 401) void api('/api/auth/me').catch(() => undefined);
  return interpretFailure(res.status, json);
}
