// Calculations behind the dashboard's SVG donut and category bars (V2-T7, feature F6).

export const share = (n: number, total: number): number => (total > 0 ? Math.round((n / total) * 100) : 0);

export interface DonutArc {
  index: number;
  start: number;
  end: number;
  mid: number;
  full: boolean;
}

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

export function arcPath(cx: number, cy: number, r: number, start: number, end: number): string {
  const a = point(cx, cy, r, start);
  const b = point(cx, cy, r, end);
  const large = end - start > 180 ? 1 : 0;
  return `M ${a.x.toFixed(3)} ${a.y.toFixed(3)} A ${r} ${r} 0 ${large} 1 ${b.x.toFixed(3)} ${b.y.toFixed(3)}`;
}

export { point as polar };

export function barRect(percent: number, rtl: boolean): { x: number; width: number } {
  const width = percent <= 0 ? 0 : Math.min(100, Math.max(2, percent));
  return { x: rtl ? 100 - width : 0, width };
}
