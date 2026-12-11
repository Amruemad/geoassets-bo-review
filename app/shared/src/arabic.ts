import { normalizeDigits } from './digits';

// Tatweel (U+0640) and tashkeel (U+064B to U+065F, U+0670). Split into two patterns so that
// the tatweel is not read as the base of the combining marks that follow it.
const TATWEEL = /ـ/g;
const TASHKEEL = /[ً-ٰٟ]/g;
// Alef with hamza above (U+0623), hamza below (U+0625), madda (U+0622) and alef wasla (U+0671) become bare alef.
const ALEF_FORMS = /[آأإٱ]/g;

// Same rules as the SQL function ga_norm_ar() in server/migrations/001_init.sql. Keep them in step.
export function normalizeArabic(input: string): string {
  return normalizeDigits(input)
    .replace(TATWEEL, '')
    .replace(TASHKEEL, '')
    .replace(ALEF_FORMS, 'ا')
    .replace(/ة/g, 'ه') // ta marbuta -> ha
    .replace(/ى/g, 'ي') // alef maksura -> ya
    .trim();
}
