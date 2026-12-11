import { normalizeDigits } from '@geoassets/shared';
import type { FieldError } from '../../core/errors';

export const MAX_CATEGORY_NAME = 60; // D-045
export const MIN_DISTANCE = 1;
export const MAX_DISTANCE = 100; // D-046
export const DEFAULT_DISTANCE = 10;

export interface CategoryInput {
  name_ar: string;
  name_en: string;
  /** undefined: not sent. */
  nearby_distance_m: number | undefined;
}

// Whole metres from a number or a text typed with any digit form (D-025). Anything else is undefined.
function parseDistance(value: unknown): number | undefined {
  if (typeof value === 'number') return Number.isInteger(value) ? value : undefined;
  if (typeof value !== 'string') return undefined;
  const text = normalizeDigits(value).trim();
  return /^\d{1,4}$/.test(text) ? Number(text) : undefined;
}

// US-029 field rules, used for create and for edit. Returns every field error, in form order.
export function validateCategory(body: Record<string, unknown>): { errors: FieldError[]; value?: CategoryInput } {
  const errors: FieldError[] = [];
  const names: Record<'name_ar' | 'name_en', string> = { name_ar: '', name_en: '' };
  for (const field of ['name_ar', 'name_en'] as const) {
    const raw = body[field];
    const text = typeof raw === 'string' ? raw.trim() : '';
    if (!text) errors.push({ field, code: 'msg.required' });
    else if ([...text].length > MAX_CATEGORY_NAME) errors.push({ field, code: 'msg.max_length', params: { n: MAX_CATEGORY_NAME } });
    names[field] = text;
  }

  let distance: number | undefined;
  if (body.nearby_distance_m !== undefined) {
    distance = parseDistance(body.nearby_distance_m);
    if (distance === undefined || distance < MIN_DISTANCE || distance > MAX_DISTANCE) {
      errors.push({ field: 'nearby_distance_m', code: 'msg.distance_range' });
    }
  }

  if (errors.length > 0) return { errors };
  return { errors, value: { ...names, nearby_distance_m: distance } };
}
