import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { startWorld, type World } from './assets-helpers';
import { csvText, endImportWorld, resetImportWorld, runImport, savedAssets, type Cells } from './imports-helpers';

let w: World;
let ctx: Awaited<ReturnType<typeof startWorld>>;

beforeAll(async () => {
  ctx = await startWorld();
});
afterAll(() => endImportWorld(ctx.t, ctx.photos));
beforeEach(async () => {
  w = await resetImportWorld(ctx.t);
});

describe('import speed (US-050 AC2, NFR-007)', () => {
  it('imports 1,000 valid rows to completion and reports the time', async () => {
    const rows: Cells[] = Array.from({ length: 1000 }, (_, i) => ({
      name: `Asset ${i}`,
      category: ['Street lights', 'Trees', 'Guide signs'][i % 3]!,
      status: 'good',
      latitude: (26.3 + Math.floor(i / 40) * 0.0003).toFixed(6),
      longitude: (50.0 + (i % 40) * 0.0003).toFixed(6),
    }));
    const started = performance.now();
    const report = await runImport(w.t.app, { cookie: w.c.admin, csv: csvText(rows) });
    const seconds = (performance.now() - started) / 1000;
    console.log(`IMPORT-TIMING 1000 rows: ${seconds.toFixed(2)} s`);
    expect(report.counts.saved).toBe(1000);
    expect(await savedAssets()).toHaveLength(1000);
    expect(seconds).toBeLessThan(60);
  }, 120_000);
});
