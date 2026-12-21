import { normalizeDigits } from '@geoassets/shared';
import type { Lang } from './i18n';

// US-047, V2-T5 (D-025, feature F7). Display only: data, API and URLs always use Western digits.
// Formatting uses Riyadh time; Gregorian DD/MM/YYYY only (no Hijri in release 2.0.0).
const ARABIC_INDIC = '٠١٢٣٤٥٦٧٨٩';
const TIME_ZONE = 'Asia/Riyadh';

export function formatNumber(n: number, lang: Lang): string {
  return new Intl.NumberFormat(lang === 'ar' ? 'ar-SA-u-nu-arab' : 'en-GB').format(n);
}

// Converts the digits (and the decimal point) of already-built text for the Arabic interface.
export function toDisplayDigits(text: string, lang: Lang): string {
  if (lang === 'ar') {
    return text.replace(/(\d)\.(\d)/g, '$1٫$2').replace(/\d/g, (d) => ARABIC_INDIC[Number(d)]!);
  }
  return normalizeDigits(text);
}

// A whole number typed with either digit form. Anything else (decimals, letters, empty) is undefined.
export function parseWholeNumber(input: string): number | undefined {
  const text = normalizeDigits(input).trim();
  return /^\d{1,9}$/.test(text) ? Number(text) : undefined;
}

// Formats a timestamp as Gregorian DD/MM/YYYY in Riyadh time, using Arabic-Indic digits in Arabic.
export function formatDate(value: Date | string, lang: Lang): string {
  const date = typeof value === 'string' ? new Date(value) : value;
  const parts = new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: TIME_ZONE,
  }).formatToParts(date);
  const d = parts.find((p) => p.type === 'day')?.value ?? '';
  const m = parts.find((p) => p.type === 'month')?.value ?? '';
  const y = parts.find((p) => p.type === 'year')?.value ?? '';
  const out = `${d}/${m}/${y}`;
  return lang === 'ar' ? out.replace(/\d/g, (c) => ARABIC_INDIC[Number(c)]!) : out;
}
