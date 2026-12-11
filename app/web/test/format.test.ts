import { describe, expect, it } from 'vitest';
import { formatDate, formatNumber, toDisplayDigits, parseWholeNumber } from '../src/format';

// US-047 (digits) and US-048 (Hijri and Gregorian together). Instant: 10 Dec 2026, noon in Riyadh.
const WHEN = new Date('2026-12-10T12:00:00+03:00');

describe('digits (D-025)', () => {
  it('shows Arabic-Indic digits in the Arabic interface', () => {
    expect(formatNumber(10000, 'ar')).toBe('١٠٬٠٠٠');
    expect(toDisplayDigits('GA-000123 24.7136', 'ar')).toBe('GA-٠٠٠١٢٣ ٢٤٫٧١٣٦');
  });

  it('shows Western digits in the English interface', () => {
    expect(formatNumber(10000, 'en')).toBe('10,000');
    expect(toDisplayDigits('٢٤٫٧١٣٦', 'en')).toBe('24.7136');
  });

  it('parses a whole number typed with either digit form', () => {
    expect(parseWholeNumber('٢٥')).toBe(25);
    expect(parseWholeNumber(' 25 ')).toBe(25);
    expect(parseWholeNumber('2.5')).toBeUndefined();
    expect(parseWholeNumber('٢٫٥')).toBeUndefined();
    expect(parseWholeNumber('')).toBeUndefined();
    expect(parseWholeNumber('abc')).toBeUndefined();
  });
});

describe('dates (D-026): Hijri and Gregorian together, Riyadh time', () => {
  it('Arabic: Hijri with هـ, a dash, then the Gregorian date, in Arabic-Indic digits', () => {
    const s = formatDate(WHEN, 'ar');
    expect(s).toMatch(/^[٠-٩]+ \S+ ١٤٤٨ هـ — ١٠ ديسمبر ٢٠٢٦$/);
  });

  it('English: day month year AH, a dash, then 10 December 2026 in Western digits', () => {
    const s = formatDate(WHEN, 'en');
    expect(s).toMatch(/^\d+ \w+ 1448 AH — 10 December 2026$/);
  });

  it('uses the Riyadh day, not the UTC day', () => {
    // 22:30 UTC on 9 Dec is 01:30 on 10 Dec in Riyadh.
    expect(formatDate(new Date('2026-12-09T22:30:00Z'), 'en')).toMatch(/— 10 December 2026$/);
  });

  it('accepts an ISO string from the API', () => {
    expect(formatDate('2026-12-10T09:00:00.000Z', 'en')).toMatch(/— 10 December 2026$/);
  });
});
