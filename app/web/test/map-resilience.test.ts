import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createBoundaryLoader, isBasemapLoadLog, loadWithRetry } from '../src/map/resilience';

// DEF-001 (basemap), DEF-002 (boundary retry), OBS-03 / Q-075 (layers are created only on first switch-on).
beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('loadWithRetry (DEF-001, DEF-002)', () => {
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

describe('createBoundaryLoader (DEF-002, OBS-03)', () => {
  function setup(outcomes: Record<string, boolean[]> = {}) {
    const created: string[] = [];
    const attached: string[] = [];
    const state = { unavailable: false };
    const loader = createBoundaryLoader<{ key: string }>({
      create: (key) => {
        created.push(key);
        return { key };
      },
      load: (l) => {
        const next = outcomes[l.key]?.shift();
        return next === false ? Promise.reject(new Error('down')) : Promise.resolve();
      },
      attach: (key: string) => attached.push(key),
      onUnavailable: (u) => (state.unavailable = u),
      retryDelayMs: 2000,
    });
    return { loader, created, attached, state };
  }

  it('creates nothing, and so fetches nothing, until a layer is asked for', () => {
    const { created } = setup();
    expect(created).toEqual([]);
  });

  it('creates and attaches only the layer that was switched on', async () => {
    const { loader, created, attached } = setup();
    await loader.ensure('district');
    expect(created).toEqual(['district']);
    expect(attached).toEqual(['district']);
  });

  it('does not create a second layer when a loaded one is asked for again', async () => {
    const { loader, created } = setup();
    await loader.ensure('district');
    await loader.ensure('district');
    expect(created).toEqual(['district']);
  });

  it('retries a failed load once after 2 s with a fresh layer and stays available when it then works', async () => {
    const { loader, created, attached, state } = setup({ district: [false, true] });
    const p = loader.ensure('district');
    await vi.advanceTimersByTimeAsync(2000);
    await p;
    expect(created).toEqual(['district', 'district']);
    expect(attached).toEqual(['district']);
    expect(state.unavailable).toBe(false);
  });

  it('reports unavailable after two failures, attaches nothing, and tries again when asked again', async () => {
    const { loader, created, attached, state } = setup({ district: [false, false, true] });
    const p = loader.ensure('district');
    await vi.advanceTimersByTimeAsync(2000);
    await p;
    expect(state.unavailable).toBe(true);
    expect(attached).toEqual([]);
    await loader.ensure('district'); // the user toggles the switch again
    expect(created).toHaveLength(3);
    expect(attached).toEqual(['district']);
    expect(state.unavailable).toBe(false);
  });

  it('clears the unavailable notice when a failed layer is switched off', async () => {
    const { loader, state } = setup({ district: [false, false] });
    const p = loader.ensure('district');
    await vi.advanceTimersByTimeAsync(2000);
    await p;
    expect(state.unavailable).toBe(true);
    loader.release('district');
    expect(state.unavailable).toBe(false);
  });

  it('stops reporting and attaching after dispose', async () => {
    const { loader, attached } = setup();
    loader.dispose();
    await loader.ensure('district');
    expect(attached).toEqual([]);
  });
});
