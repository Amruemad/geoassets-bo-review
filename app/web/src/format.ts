import { normalizeDigits } from '@geoassets/shared';
import type { Lang } from './i18n';

// US-047, US-048, D-025, D-026. Display only: data, API, CSV and URLs always use Western digits.
// Formatting uses Intl and never hand-built strings; dates are always shown in Riyadh time.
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

const hijri = (lang: Lang) => (lang === 'ar' ? 'ar-SA-u-ca-islamic-umalqura-nu-arab' : 'en-GB-u-ca-islamic-umalqura');
const gregorian = (lang: Lang) => (lang === 'ar' ? 'ar-SA-u-ca-gregory-nu-arab' : 'en-GB');

export function formatDate(value: Date | string, lang: Lang): string {
  const date = typeof value === 'string' ? new Date(value) : value;
  const opts = { dateStyle: 'long', timeZone: TIME_ZONE } as const;
  const h = new Intl.DateTimeFormat(hijri(lang), opts).format(date);
  const g = new Intl.DateTimeFormat(gregorian(lang), opts).format(date);
  return `${h} — ${g}`;
}
