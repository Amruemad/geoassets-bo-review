import { toDisplayDigits } from '../../format';
import type { Lang } from '../../i18n';

// The few calculations behind the dashboard's SVG charts (CR-05). Pure functions, so they are tested without a screen.

export const share = (n: number, total: number): number => (total > 0 ? Math.round((n / total) * 100) : 0);

export interface DonutArc {
  /** The position of the value in the list that was given. */
  index: number;
  /** Degrees clockwise from the top. */
  start: number;
  end: number;
  mid: number;
  /** One slice only: the whole ring (an arc cannot be 360 degrees). */
  full: boolean;
}

// The slices of a ring in proportion to their values, with a small gap between slices. Empty slices are dropped.
export function donutArcs(values: number[], { gap }: { gap: number }): DonutArc[] {
  const used = values.map((v, index) => ({ v, index })).filter((x) => x.v > 0);
  const sum = used.reduce((n, x) => n + x.v, 0);
  if (used.length === 0) return [];
  if (used.length === 1) return [{ index: used[0]!.index, start: 0, end: 360, mid: 180, full: true }];
  const room = 360 - used.length * gap;
  let at = gap / 2;
  return used.map((x) => {
    const start = at;
    const end = start + (x.v / sum) * room;
    at = end + gap;
    return { index: x.index, start, end, mid: (start + end) / 2, full: false };
  });
}

const point = (cx: number, cy: number, r: number, deg: number) => {
  const a = (deg * Math.PI) / 180;
  return { x: cx + r * Math.sin(a), y: cy - r * Math.cos(a) };
};

// An SVG path for the arc of a ring, clockwise from `start` to `end` degrees.
export function arcPath(cx: number, cy: number, r: number, start: number, end: number): string {
  const a = point(cx, cy, r, start);
  const b = point(cx, cy, r, end);
  const large = end - start > 180 ? 1 : 0;
  return `M ${a.x.toFixed(3)} ${a.y.toFixed(3)} A ${r} ${r} 0 ${large} 1 ${b.x.toFixed(3)} ${b.y.toFixed(3)}`;
}

export { point as polar };

// A horizontal bar drawn in a 0..100 wide box. It grows from the start side: the left in English, the right in Arabic.
// A value above zero is never thinner than 2, so that it can be seen; above 100 it is cut at the full width.
export function barRect(percent: number, rtl: boolean): { x: number; width: number } {
  const width = percent <= 0 ? 0 : Math.min(100, Math.max(2, percent));
  return { x: rtl ? 100 - width : 0, width };
}

export interface MonthLabel {
  month: string;
  /** Shown under the month on the first column and in January. */
  year: string | null;
  /** The Hijri month, in Arabic only (the app shows Hijri and Gregorian together, D-026). */
  hijri: string | null;
  /** The long name for the screen reader and the tooltip. */
  full: string;
}

const TZ = 'Asia/Riyadh';
const gregorian = (lang: Lang) => (lang === 'ar' ? 'ar-SA-u-ca-gregory-nu-arab' : 'en-GB');

// Labels for month keys `YYYY-MM` (Riyadh months). The 15th stands for the month when the Hijri month is named.
export function monthLabels(keys: string[], lang: Lang): MonthLabel[] {
  const month = new Intl.DateTimeFormat(gregorian(lang), { month: lang === 'ar' ? 'long' : 'short', timeZone: TZ });
  const hijri = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-arab', { month: 'long', timeZone: TZ });
  const full = new Intl.DateTimeFormat(gregorian(lang), { month: 'long', year: 'numeric', timeZone: TZ });
  return keys.map((key, i) => {
    const day = new Date(`${key}-15T12:00:00+03:00`);
    const [y, m] = key.split('-');
    return {
      month: month.format(day),
      year: i === 0 || m === '01' ? toDisplayDigits(y!, lang) : null,
      hijri: lang === 'ar' ? hijri.format(day) : null,
      full: full.format(day),
    };
  });
}

/** The first and last day of a `YYYY-MM` month, for the list's date filter (a month's column opens its assets, D-092 (4)). */
export function monthRange(key: string): { from: string; to: string } {
  const [y, m] = key.split('-').map(Number) as [number, number];
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return { from: `${key}-01`, to: `${key}-${String(last).padStart(2, '0')}` };
}
