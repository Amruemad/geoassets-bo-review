import { afterAll, describe, expect, it } from 'vitest';
import { normalizeArabic } from '@geoassets/shared';
import { testPool } from './db';

const pool = testPool();
afterAll(() => pool.end());

// Search normalization: ga_norm_ar (SQL) must match normalizeArabic (TypeScript).
// (Category uniqueness switched to btrim(name_ar) as typed in V2-T6.)
const SAMPLES = [
  'أَعْمِدَةُ الإِنَارَةِ',
  '  شجرة  ',
  'GA-٠٠٠١٢٣',
  '٢٤٫٧١٣٦',
  'إنـــارة',
  'مدرسة ملهى',
  'ٱلْأَلِف',
  'Street lights',
];

describe('ga_norm_ar (SQL) matches normalizeArabic (TypeScript) for asset search', () => {
  it.each(SAMPLES)('%s', async (sample) => {
    const res = await pool.query<{ v: string }>('SELECT ga_norm_ar($1) AS v', [sample]);
    expect(res.rows[0]!.v).toBe(normalizeArabic(sample));
  });
});
