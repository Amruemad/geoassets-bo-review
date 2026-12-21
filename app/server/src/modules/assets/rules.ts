import { normalizeDigits } from '@geoassets/shared';
import type { FieldError } from '../../core/errors';

export const NAME_MAX = 100;
export const NOTES_MAX = 1000;
export const STATUSES = ['good', 'maint', 'out'] as const;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface AssetValues {
  name: string;
  category_id: number | null;
  status: string | null;
  notes: string | null;
  lat: number | null;
  lng: number | null;
}

export interface WriteInput {
  values: AssetValues;
  version: number | null;
  confirmNearby: boolean;
  /** Client idempotency key on create (optional UUID for legacy callers). */
  requestId: string | null;
  /** Photo ids to keep (edit); null means the field was not sent, so keep all. */
  keepPhotos: number[] | null;
}

const text = (v: unknown): string | undefined => {
  if (typeof v === 'string') return v;
  if (typeof v === 'number') return String(v);
  if (Array.isArray(v) && v.length > 0) return text(v[v.length - 1]);
  return undefined;
};

// Rounds a decimal string to 6 places, half up, without going through floating point (BR-021).
export function roundCoordinate(s: string): number {
  const m = /^([+-]?)(\d+)(?:\.(\d+))?$/.exec(s)!;
  const frac = (m[3] ?? '').padEnd(7, '0');
  let digits = BigInt(m[2]! + frac.slice(0, 6));
  if (frac[6]! >= '5') digits += 1n;
  const padded = digits.toString().padStart(7, '0');
  return Number(`${m[1]}${padded.slice(0, -6)}.${padded.slice(-6)}`);
}

// Parses a coordinate typed with either digit form (D-025). Returns undefined when it is not a number in range.
export function parseCoordinate(raw: string, limit: number): number | undefined {
  const s = normalizeDigits(raw).trim();
  if (!/^[+-]?\d+(\.\d+)?$/.test(s) || Math.abs(Number(s)) > limit) return undefined;
  return roundCoordinate(s);
}

const parseWhole = (raw: string | undefined): number | null => {
  if (raw === undefined) return null;
  const s = normalizeDigits(raw).trim();
  return /^\d{1,15}$/.test(s) ? Number(s) : null;
};

// Field rules for create and edit (BR-026 step 1). On edit, a field that was not sent keeps its current value.
// Only values that were sent are read: asset_no, created_by, registered_at, deleted_at and the like are ignored (US-009 AC3).
export function parseWrite(
  raw: Record<string, unknown>,
  current?: AssetValues,
): { input: WriteInput; errors: FieldError[] } {
  const errors: FieldError[] = [];
  const required = (field: string) => errors.push({ field, code: 'msg.required' });

  let name = current?.name ?? null;
  const rawName = text(raw.name);
  if (rawName !== undefined) name = rawName;
  if (name === null || name.trim() === '') {
    required('name');
    name = null;
  } else if ([...name].length > NAME_MAX) {
    errors.push({ field: 'name', code: 'msg.max_length', params: { n: NAME_MAX } });
  }

  let category_id = current?.category_id ?? null;
  if (text(raw.category_id) !== undefined) category_id = parseWhole(text(raw.category_id));
  if (category_id === null) required('category_id');

  let status = current?.status ?? null;
  if (text(raw.status) !== undefined) status = text(raw.status)!.trim();
  if (status === null || !(STATUSES as readonly string[]).includes(status)) {
    required('status');
    status = null;
  }

  let notes = current?.notes ?? null;
  if (text(raw.notes) !== undefined) notes = text(raw.notes)!;
  if (notes !== null && notes.trim() === '') notes = null;
  if (notes !== null && [...notes].length > NOTES_MAX) {
    errors.push({ field: 'notes', code: 'msg.max_length', params: { n: NOTES_MAX } });
  }

  let lat = current?.lat ?? null;
  let lng = current?.lng ?? null;
  const rawLat = text(raw.latitude);
  const rawLng = text(raw.longitude);
  if (rawLat !== undefined || rawLng !== undefined) {
    const emptyLat = rawLat === undefined || rawLat.trim() === '';
    const emptyLng = rawLng === undefined || rawLng.trim() === '';
    if (emptyLat || emptyLng) {
      errors.push({ field: 'location', code: 'msg.location_required' });
      lat = lng = null;
    } else {
      const la = parseCoordinate(rawLat!, 90);
      const lo = parseCoordinate(rawLng!, 180);
      if (la === undefined) errors.push({ field: 'latitude', code: 'msg.latitude_invalid' });
      if (lo === undefined) errors.push({ field: 'longitude', code: 'msg.longitude_invalid' });
      lat = la ?? null;
      lng = lo ?? null;
    }
  } else if (lat === null || lng === null) {
    errors.push({ field: 'location', code: 'msg.location_required' });
  }

  let requestId: string | null = null;
  const rawReqId = text(raw.request_id)?.trim();
  if (rawReqId !== undefined && rawReqId !== '') {
    if (UUID_RE.test(rawReqId)) requestId = rawReqId.toLowerCase();
    else errors.push({ field: 'request_id', code: 'msg.bad_request' });
  }

  let keepPhotos: number[] | null = null;
  const keepRaw = raw.keep_photos;
  if (keepRaw !== undefined) {
    const parts = (Array.isArray(keepRaw) ? keepRaw : [keepRaw]).flatMap((v) => String(v).split(','));
    keepPhotos = parts.map((p) => parseWhole(p.trim())).filter((n): n is number => n !== null);
  }

  return {
    input: {
      values: { name: name ?? '', category_id, status, notes, lat, lng },
      version: parseWhole(text(raw.version)),
      confirmNearby: text(raw.confirm_nearby)?.trim().toLowerCase() === 'true',
      requestId,
      keepPhotos,
    },
    errors,
  };
}
