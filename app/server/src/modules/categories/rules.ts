import type { FieldError } from '../../core/errors';

export const MAX_CATEGORY_NAME = 60; // D-045

export interface CategoryInput {
  name_ar: string;
  name_en: string;
}

// US-029, V2-T6 field rules (used for create and edit). Nearby distance is fixed at 10 m and removed from categories.
export function validateCategory(body: Record<string, unknown>): { errors: FieldError[]; value?: CategoryInput } {
  const errors: FieldError[] = [];
  const names: CategoryInput = { name_ar: '', name_en: '' };
  for (const field of ['name_ar', 'name_en'] as const) {
    const raw = body[field];
    const text = typeof raw === 'string' ? raw.trim() : '';
    if (!text) errors.push({ field, code: 'msg.required' });
    else if ([...text].length > MAX_CATEGORY_NAME) errors.push({ field, code: 'msg.max_length', params: { n: MAX_CATEGORY_NAME } });
    names[field] = text;
  }

  if (errors.length > 0) return { errors };
  return { errors, value: names };
}
