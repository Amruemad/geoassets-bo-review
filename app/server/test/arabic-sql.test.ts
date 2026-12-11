import { afterAll, describe, expect, it } from 'vitest';
import { normalizeArabic } from '@geoassets/shared';
import { testPool } from './db';

const pool = testPool();
afterAll(() => pool.end());

// The SQL function used by the unique keys must agree with the TypeScript normalizer.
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

describe('ga_norm_ar (SQL) matches normalizeArabic (TypeScript)', () => {
  it.each(SAMPLES)('%s', async (sample) => {
    const res = await pool.query<{ v: string }>('SELECT ga_norm_ar($1) AS v', [sample]);
    expect(res.rows[0]!.v).toBe(normalizeArabic(sample));
  });

  it('makes the seeded Street lights name collide with its respelling', async () => {
    const res = await pool.query<{ eq: boolean }>(
      'SELECT ga_norm_ar($1) = ga_norm_ar($2) AS eq',
      ['أعمدة الإنارة', 'اعمدة الانارة'],
    );
    expect(res.rows[0]!.eq).toBe(true);
  });
});
