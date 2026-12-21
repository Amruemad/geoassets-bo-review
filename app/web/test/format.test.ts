import { describe, expect, it } from 'vitest';
import { formatDate, formatNumber, toDisplayDigits, parseWholeNumber } from '../src/format';

// US-047 (digits) and V2-T5 (Gregorian DD/MM/YYYY in Riyadh time, no Hijri).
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

describe('dates (V2-T5): Gregorian DD/MM/YYYY in Riyadh time, no Hijri', () => {
  it('Arabic: DD/MM/YYYY in Arabic-Indic digits, with no Hijri suffix', () => {
    expect(formatDate(WHEN, 'ar')).toBe('١٠/١٢/٢٠٢٦');
  });

  it('English: DD/MM/YYYY in Western digits, with no AH/Hijri', () => {
    expect(formatDate(WHEN, 'en')).toBe('10/12/2026');
  });

  it('uses the Riyadh day, not the UTC day', () => {
    // 22:30 UTC on 9 Dec is 01:30 on 10 Dec in Riyadh.
    expect(formatDate(new Date('2026-12-09T22:30:00Z'), 'en')).toBe('10/12/2026');
  });

  it('accepts an ISO string from the API', () => {
    expect(formatDate('2026-12-10T09:00:00.000Z', 'en')).toBe('10/12/2026');
  });
});
