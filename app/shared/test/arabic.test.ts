import { describe, expect, it } from 'vitest';
import { normalizeArabic } from '../src/index';

// Escapes are used so each expected value is exact: ة U+0629, ه U+0647, ى U+0649, ي U+064A.
const TA_MARBUTA = 'ة';
const HA = 'ه';
const ALEF_MAKSURA = 'ى';
const YA = 'ي';

describe('normalizeArabic (name uniqueness and search, bilingual-rtl)', () => {
  it('strips tatweel', () => {
    expect(normalizeArabic('إنـــارة')).toBe('انارة'.replace(TA_MARBUTA, HA));
  });

  it('strips short-vowel marks (tashkeel)', () => {
    // أَعْمِدَةُ الإِنَارَةِ -> أعمدة الإنارة -> اعمده الانارة
    expect(normalizeArabic('أَعْمِدَةُ الإِنَارَةِ')).toBe(
      `اعمد${HA} الانار${HA}`,
    );
  });

  it('unifies the alef forms أ إ آ ٱ to bare alef', () => {
    expect(normalizeArabic('أ إ آ ٱ')).toBe('ا ا ا ا');
  });

  it('maps ta marbuta to ha and alef maksura to ya', () => {
    expect(normalizeArabic(`مدرس${TA_MARBUTA} مل${ALEF_MAKSURA}`)).toBe(`مدرس${HA} مل${YA}`);
  });

  it('converts Arabic-Indic digits to Western digits', () => {
    expect(normalizeArabic('GA-٠٠٠١٢٣')).toBe('GA-000123');
  });

  it('makes two spellings of the same name equal', () => {
    expect(normalizeArabic('اَلْأَعْمِدَةُ الْإِنَارَةِ')).toBe(normalizeArabic('الاعمدة الانارة'));
  });

  it('trims surrounding spaces', () => {
    expect(normalizeArabic(`  شجر${TA_MARBUTA}  `)).toBe(`شجر${HA}`);
  });

  it('does not change English text', () => {
    expect(normalizeArabic('Street lights')).toBe('Street lights');
  });
});
