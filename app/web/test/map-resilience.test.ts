import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { isBasemapLoadLog, loadWithRetry } from '../src/map/resilience';

// DEF-001 (the base map is retried once, then the map works without it). The boundary loader is gone (V2-T3).
beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('loadWithRetry (DEF-001)', () => {
  it('returns true without waiting when the first try works', async () => {
    const load = vi.fn().mockResolvedValue(undefined);
    expect(await loadWithRetry(load, 2000)).toBe(true);
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('retries once after the delay and returns true when the second try works', async () => {
    const load = vi.fn().mockRejectedValueOnce(new Error('x')).mockResolvedValueOnce(undefined);
    const p = loadWithRetry(load, 2000);
    await vi.advanceTimersByTimeAsync(1999);
    expect(load).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(await p).toBe(true);
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('returns false after two failures and never throws', async () => {
    const load = vi.fn().mockRejectedValue(new Error('x'));
    const p = loadWithRetry(load, 2000);
    await vi.advanceTimersByTimeAsync(5000);
    expect(await p).toBe(false);
    expect(load).toHaveBeenCalledTimes(2);
  });
});

describe('isBasemapLoadLog (DEF-001)', () => {
  it('matches only the Esri message about a base map that failed to load', () => {
    expect(isBasemapLoadLog('esri.Basemap', ["Failed to load basemap (title: 'Imagery with Labels', id: 'hybrid')"])).toBe(true);
    expect(isBasemapLoadLog('esri.layers.FeatureLayer', ['Failed to load layer'])).toBe(false);
    expect(isBasemapLoadLog('esri.Basemap', ['something else'])).toBe(false);
  });
});
