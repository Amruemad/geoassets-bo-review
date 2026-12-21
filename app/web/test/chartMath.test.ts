import { describe, expect, it } from 'vitest';
import { arcPath, barRect, donutArcs, share } from '../src/pages/dashboard/chartMath';

describe('dashboard chart math (V2-T7)', () => {
  it('computes rounded percentage share and handles zero total', () => {
    expect(share(0, 0)).toBe(0);
    expect(share(1, 3)).toBe(33);
    expect(share(2, 3)).toBe(67);
    expect(share(5, 5)).toBe(100);
  });

  it('builds donut arcs with gaps and handles empty / single slices', () => {
    expect(donutArcs([0, 0, 0], { gap: 3 })).toEqual([]);
    expect(donutArcs([0, 5, 0], { gap: 3 })).toEqual([{ index: 1, start: 0, end: 360, mid: 180, full: true }]);
    const arcs = donutArcs([50, 50], { gap: 4 });
    expect(arcs).toHaveLength(2);
    expect(arcs[0]!.start).toBe(2);
    expect(arcs[0]!.end).toBeCloseTo(178, 5);
    expect(arcPath(100, 100, 50, 0, 90)).toContain('A 50 50 0 0 1');
  });

  it('draws horizontal bars from the start side in LTR and RTL', () => {
    expect(barRect(0, false)).toEqual({ x: 0, width: 0 });
    expect(barRect(1, false)).toEqual({ x: 0, width: 2 });
    expect(barRect(40, false)).toEqual({ x: 0, width: 40 });
    expect(barRect(40, true)).toEqual({ x: 60, width: 40 });
    expect(barRect(130, false)).toEqual({ x: 0, width: 100 });
  });
});
