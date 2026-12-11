import { describe, expect, it } from 'vitest';
import { normalizeDigits } from '../src/index';

describe('normalizeDigits', () => {
  it('converts Arabic-Indic digits to Western digits', () => {
    expect(normalizeDigits('٠١٢٣٤٥٦٧٨٩')).toBe('0123456789');
  });

  it('converts Persian digits to Western digits', () => {
    expect(normalizeDigits('۰۱۲۳۴۵۶۷۸۹')).toBe('0123456789');
  });

  it('converts the Arabic decimal separator to a full stop (D-025)', () => {
    expect(normalizeDigits('٢٤٫٧١٣٦')).toBe('24.7136');
  });

  it('normalizes digits inside an asset number', () => {
    expect(normalizeDigits('GA-٠٠٠١٢٣')).toBe('GA-000123');
  });

  it('leaves Western digits and Arabic letters unchanged', () => {
    expect(normalizeDigits('GA-000123 أعمدة')).toBe('GA-000123 أعمدة');
  });
});
