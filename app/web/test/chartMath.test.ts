import { describe, expect, it } from 'vitest';
import { barRect, donutArcs, monthLabels, share } from '../src/pages/dashboard/chartMath';

describe('share (a whole-number percentage)', () => {
  it('rounds and never divides by zero', () => {
    expect(share(1, 3)).toBe(33);
    expect(share(2, 3)).toBe(67);
    expect(share(0, 0)).toBe(0);
  });
});

describe('donut arcs', () => {
  it('splits the ring in proportion, leaves a small gap between slices, and drops empty slices', () => {
    const arcs = donutArcs([5, 3, 0, 2], { gap: 2 });
    expect(arcs.map((a) => a.index)).toEqual([0, 1, 3]);
    const sweeps = arcs.map((a) => a.end - a.start);
    // 360 degrees less 3 gaps of 2 degrees, shared 5 : 3 : 2
    expect(sweeps[0]).toBeCloseTo(177, 5);
    expect(sweeps[1]).toBeCloseTo(106.2, 5);
    expect(sweeps[2]).toBeCloseTo(70.8, 5);
    expect(arcs[0]!.start).toBeCloseTo(1, 5);
    expect(arcs[1]!.start).toBeGreaterThan(arcs[0]!.end);
  });

  it('a single slice is a whole ring with no gap, and all zeros give no slices', () => {
    const [only] = donutArcs([0, 7, 0], { gap: 2 });
    expect(only).toMatchObject({ index: 1, start: 0, end: 360, full: true });
    expect(donutArcs([0, 0, 0], { gap: 2 })).toEqual([]);
  });

  it('starts at the top and goes clockwise; the middle of a slice is given for its icon', () => {
    const [a] = donutArcs([1, 1], { gap: 0 });
    expect(a).toMatchObject({ start: 0, end: 180, mid: 90 });
  });
});

describe('bar rectangle: bars grow from the start side', () => {
  it('starts at the left in English and at the right in Arabic (100 is the full width)', () => {
    expect(barRect(40, false)).toEqual({ x: 0, width: 40 });
    expect(barRect(40, true)).toEqual({ x: 60, width: 40 });
  });
  it('keeps a small non-zero value visible and a zero value empty', () => {
    expect(barRect(0.2, false).width).toBe(2);
    expect(barRect(0, false).width).toBe(0);
    expect(barRect(130, false).width).toBe(100);
  });
});

describe('month labels (Riyadh months, Gregorian with Hijri under it in Arabic)', () => {
  it('English: Gregorian short month; the year only on the first column and in January', () => {
    const l = monthLabels(['2026-01', '2026-02'], 'en');
    expect(l[0]).toMatchObject({ month: 'Jan', year: '2026', hijri: null });
    expect(l[1]).toMatchObject({ month: 'Feb', year: null, hijri: null });
    expect(monthLabels(['2025-12', '2026-01', '2026-02'], 'en').map((x) => x.year)).toEqual(['2025', '2026', null]);
  });
  it('Arabic: Arabic-Indic year, Gregorian month and the Hijri month under it', () => {
    const [l] = monthLabels(['2026-12'], 'ar');
    expect(l!.month).toBe('ديسمبر');
    expect(l!.year).toBe('٢٠٢٦');
    expect(l!.hijri).toBe('رجب'); // 15 December 2026 is in Rajab 1448
  });
  it('gives the long name for the screen reader', () => {
    expect(monthLabels(['2026-12'], 'en')[0]!.full).toBe('December 2026');
  });
});
