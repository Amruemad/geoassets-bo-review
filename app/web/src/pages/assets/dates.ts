import { normalizeDigits } from '@geoassets/shared';
import { formatDate } from '../../format';
import type { Lang } from '../../i18n';

// Date pieces for the asset pages (D-026, US-048). Display only, always in Riyadh time (D-032).
const TIME_ZONE = 'Asia/Riyadh';
const hijri = (lang: Lang) => (lang === 'ar' ? 'ar-SA-u-ca-islamic-umalqura-nu-arab' : 'en-GB-u-ca-islamic-umalqura');
const gregorian = (lang: Lang) => (lang === 'ar' ? 'ar-SA-u-ca-gregory-nu-arab' : 'en-GB');
const date = (v: Date | string) => (typeof v === 'string' ? new Date(v) : v);

export const formatGregorianOnly = (v: Date | string, lang: Lang): string =>
  new Intl.DateTimeFormat(gregorian(lang), { dateStyle: 'long', timeZone: TIME_ZONE }).format(date(v));

export const formatHijriOnly = (v: Date | string, lang: Lang): string =>
  new Intl.DateTimeFormat(hijri(lang), { dateStyle: 'long', timeZone: TIME_ZONE }).format(date(v));

// Hijri and Gregorian together, then the time (history, deleted-on, last edited).
export function formatDateTime(v: Date | string, lang: Lang): string {
  const time = new Intl.DateTimeFormat(lang === 'ar' ? 'ar-SA-u-nu-arab' : 'en-GB', { timeStyle: 'short', timeZone: TIME_ZONE }).format(date(v));
  return `${formatDate(v, lang)}${lang === 'ar' ? '، ' : ', '}${time}`;
}

const DIGITS = '٠١٢٣٤٥٦٧٨٩';

// A filter date (YYYY-MM-DD) as it is typed: dd/mm/yyyy, with Arabic-Indic digits in Arabic.
export function isoToUi(iso: string, lang: Lang): string {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  const text = `${d}/${m}/${y}`;
  return lang === 'ar' ? text.replace(/\d/g, (c) => DIGITS[Number(c)]!) : text;
}

// Typed dd/mm/yyyy (either digit form) to YYYY-MM-DD. '' = no date, null = not a real date.
export function uiToIso(input: string): string | null {
  const text = normalizeDigits(input).trim();
  if (text === '') return '';
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(text);
  if (!m) return null;
  const iso = `${m[3]}-${m[2]!.padStart(2, '0')}-${m[1]!.padStart(2, '0')}`;
  const d = new Date(`${iso}T00:00:00Z`);
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== iso ? null : iso;
}

// A Riyadh day as a moment (noon), to show its Hijri date under a date field.
export const dayToMoment = (iso: string): string => `${iso}T12:00:00+03:00`;
