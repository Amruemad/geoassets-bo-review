import { normalizeDigits } from '@geoassets/shared';
import { formatDate } from '../../format';
import type { Lang } from '../../i18n';

// Date pieces for the asset pages (V2-T5, feature F7). Gregorian DD/MM/YYYY in Riyadh time only (no Hijri).
const TIME_ZONE = 'Asia/Riyadh';
const date = (v: Date | string) => (typeof v === 'string' ? new Date(v) : v);

export const formatGregorianOnly = (v: Date | string, lang: Lang): string => formatDate(v, lang);

// Gregorian DD/MM/YYYY followed by the time in Riyadh time.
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
