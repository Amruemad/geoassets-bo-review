import { normalizeArabic } from '@geoassets/shared';
import type pg from 'pg';
import { message } from '../../core/messages';

type Db = Pick<pg.Pool, 'query'>;

// One spelling for comparing names typed in either language: Arabic letter forms and digits, case, spaces and underscores.
const key = (s: string): string => normalizeArabic(s).toLowerCase().replace(/[\s_]+/g, ' ').trim();

export interface Lookups {
  category(text: string): number | null;
  status(text: string): 'good' | 'maint' | 'out' | null;
}

const STATUS_WORDS: Record<'good' | 'maint' | 'out', string[]> = {
  good: ['good', 'good condition'],
  maint: ['maint', 'needs maintenance', 'needs_maintenance'],
  out: ['out', 'out of service', 'out_of_service'],
};

// Categories and statuses are matched by their Arabic or English name, or by the stored code (US-034 AC6).
export async function loadLookups(db: Db): Promise<Lookups> {
  const { rows } = await db.query<{ id: string; name_ar: string; name_en: string }>('SELECT id, name_ar, name_en FROM category');
  const categories = new Map<string, number>();
  for (const r of rows) {
    categories.set(key(r.name_ar), Number(r.id));
    categories.set(key(r.name_en), Number(r.id));
  }
  const statuses = new Map<string, 'good' | 'maint' | 'out'>();
  for (const [code, words] of Object.entries(STATUS_WORDS) as ['good' | 'maint' | 'out', string[]][]) {
    for (const w of words) statuses.set(key(w), code);
    for (const lang of ['ar', 'en'] as const) statuses.set(key(message(`msg.import_status_${code}`, lang)), code);
  }
  return {
    category: (text) => categories.get(key(text)) ?? null,
    status: (text) => statuses.get(key(text)) ?? null,
  };
}
