import { describe, expect, it } from 'vitest';
import { formatDateTime, formatGregorianOnly, formatHijriOnly, isoToUi, uiToIso } from '../src/pages/assets/dates';

describe('date helpers of the asset pages (US-048, US-022)', () => {
  it('shows the Gregorian date in Riyadh time, not UTC (23:30 UTC on 9 Dec is already 10 Dec in Riyadh)', () => {
    expect(formatGregorianOnly('2026-12-09T23:30:00Z', 'en')).toBe('10 December 2026');
  });

  it('shows Arabic-Indic digits in Arabic and Western digits in English', () => {
    expect(formatGregorianOnly('2026-12-10T09:00:00Z', 'ar')).toMatch(/[٠-٩]/);
    expect(formatGregorianOnly('2026-12-10T09:00:00Z', 'ar')).not.toMatch(/[0-9]/);
    expect(formatHijriOnly('2026-12-10T09:00:00Z', 'en')).toMatch(/Rajab 1448/);
  });

  it('adds the time for the time view, after the Hijri and Gregorian date', () => {
    const text = formatDateTime('2026-12-10T09:30:00Z', 'en');
    expect(text).toContain('—');
    expect(text).toMatch(/12:30/);
  });

  it('turns a filter date into the typed format dd/mm/yyyy and back', () => {
    expect(isoToUi('2026-12-05', 'en')).toBe('05/12/2026');
    expect(isoToUi('2026-12-05', 'ar')).toBe('٠٥/١٢/٢٠٢٦');
    expect(uiToIso('05/12/2026')).toBe('2026-12-05');
    expect(uiToIso('٠٥/١٢/٢٠٢٦')).toBe('2026-12-05');
  });

  it('refuses a date that does not exist, and an empty field means no date', () => {
    expect(uiToIso('31/02/2026')).toBeNull();
    expect(uiToIso('5-12-2026')).toBeNull();
    expect(uiToIso('')).toBe('');
  });
});
