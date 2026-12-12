import { describe, expect, it } from 'vitest';
import { CLUSTER_MAX_SCALE, clusterReduction, mixKey, mixKeys, ringSvg, statusFlags } from '../src/map/cluster';
import type { MapTokens } from '../src/map/symbols';

const TK = { good: '#g', onGood: '#og', maint: '#m', maintLine: '#ml', maintMark: '#mm', out: '#o', stRing: '#sr', markerBg: '#w', markerFg: '#f', markerLine: '#l', markerSel: '#s', ink: '#i', line: '#n' } as MapTokens;

// TASK-014a item 6 (design 06): a cluster is a white disc with the count and an outer ring split by the share of each
// status (white gaps, a slice never under about 8%). One asset on its own stays the marker with its status badge.
describe('cluster status-mix ring', () => {
  it('gives every asset one flag per status, so a cluster can add them up', () => {
    expect(statusFlags('good')).toEqual({ n_good: 1, n_maint: 0, n_out: 0 });
    expect(statusFlags('maint')).toEqual({ n_good: 0, n_maint: 1, n_out: 0 });
    expect(statusFlags('out')).toEqual({ n_good: 0, n_maint: 0, n_out: 1 });
  });

  it('rounds the shares to twelfths that add up to 12, and a status that is present never rounds to nothing', () => {
    expect(mixKey(50, 30, 20)).toBe('6-4-2');
    expect(mixKey(100, 0, 0)).toBe('12-0-0');
    expect(mixKey(1000, 1, 0)).toBe('11-1-0'); // 0.1% still shows as the smallest slice
    expect(mixKey(1, 1, 1)).toBe('4-4-4');
    for (const [g, m, o] of [[7, 1, 1], [3, 3, 94], [60, 1, 39], [1, 98, 1], [33, 33, 34], [5, 0, 95]]) {
      const parts = mixKey(g!, m!, o!).split('-').map(Number);
      expect(parts.reduce((a, b) => a + b, 0)).toBe(12);
      expect((g! > 0) === (parts[0]! > 0) && (m! > 0) === (parts[1]! > 0) && (o! > 0) === (parts[2]! > 0)).toBe(true);
    }
  });

  it('has a picture for every possible mix', () => {
    const keys = mixKeys();
    expect(keys).toHaveLength(91); // the ways to split 12 into three whole parts
    for (let g = 0; g <= 40; g++) for (let m = 0; m <= 40; m++) for (let o = 0; o <= 40; o++) {
      if (g + m + o > 1) expect(keys, `${g}/${m}/${o}`).toContain(mixKey(g, m, o));
    }
  });

  it('draws the ring in the status token colours around a white disc, with a gap between slices', () => {
    const svg = ringSvg('6-4-2', TK);
    expect(svg).toContain('#g');
    expect(svg).toContain('#m');
    expect(svg).toContain('#o');
    expect(svg).toContain('fill="#w"'); // the white disc
    expect(ringSvg('12-0-0', TK)).not.toContain('#m');
  });

  it('sums the three flags into the cluster', () => {
    const r = clusterReduction(TK, 'en', () => 'data:marker');
    expect(r.type).toBe('cluster');
    expect(r.fields.map((f) => [f.name, f.onStatisticField, f.statisticType])).toEqual([
      ['n_good', 'n_good', 'sum'],
      ['n_maint', 'n_maint', 'sum'],
      ['n_out', 'n_out', 'sum'],
    ]);
  });

  it('keeps a lone asset as its marker and gives every cluster the ring of its mix', () => {
    const r = clusterReduction(TK, 'en', (s) => `marker:${s}`);
    expect(r.renderer.type).toBe('unique-value');
    expect(r.renderer.valueExpression).toContain('cluster_count');
    const urls = new Map(r.renderer.uniqueValueInfos.map((u) => [u.value, u.symbol.url]));
    expect(urls.get('good')).toBe('marker:good');
    expect(urls.get('maint')).toBe('marker:maint');
    expect(urls.get('out')).toBe('marker:out');
    expect(r.renderer.uniqueValueInfos).toHaveLength(3 + 91);
    expect(urls.get('6-4-2')).toContain('data:image/svg+xml');
  });

  it('steps the size by count: 44, 52, 60 px (design 06), and 40 px for a lone marker', () => {
    const r = clusterReduction(TK, 'en', () => 'x');
    const stops = r.renderer.visualVariables[0]!.stops;
    expect(stops.map((s) => [s.value, s.size])).toEqual([[1, 40], [2, 44], [100, 52], [1000, 60]]);
  });

  it('labels the count in the middle, in Arabic-Indic digits in Arabic', () => {
    expect(clusterReduction(TK, 'ar', () => 'x').labelingInfo[0]!.labelExpressionInfo.expression).toContain('٠');
    expect(clusterReduction(TK, 'en', () => 'x').labelingInfo[0]!.labelExpressionInfo.expression).not.toContain('٠');
    expect(clusterReduction(TK, 'en', () => 'x').labelingInfo[0]!.labelPlacement).toBe('center-center');
  });

  it('stops clustering from 1:50,000 inward, so every asset can be clicked on its own (BO retest 1.1.0)', () => {
    expect(CLUSTER_MAX_SCALE).toBe(50_000);
    expect(clusterReduction(TK, 'en', () => 'data:marker').maxScale).toBe(50_000);
  });
});
