// @vitest-environment jsdom
import { cleanup, render, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

// DEF-008 (TASK-031): after a move between pages the map showed only its background colour. The view took its
// projection and zoom levels from the asset layer (WGS 84), which arrived before the base map had loaded. These
// tests stand in for the ArcGIS SDK and check the order: the view is made only once the base map is on the map.

type Deferred = { promise: Promise<void>; resolve: () => void; reject: (e: Error) => void };
const deferred = (): Deferred => {
  let resolve!: () => void;
  let reject!: (e: Error) => void;
  const promise = new Promise<void>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

const fake = vi.hoisted(() => ({
  basemapLoads: [] as Array<() => Promise<void>>,
  views: [] as Array<{ basemapAtCreation: unknown; layersAtCreation: number }>,
}));

vi.mock('../src/map/sdk', async (orig) => {
  const actual = await orig<typeof import('../src/map/sdk')>();
  class Layer {
    constructor(public props: Record<string, unknown> = {}) {}
    removeAll() {}
    add() {}
  }
  class FakeMap {
    basemap: unknown = null;
    layers: unknown[];
    constructor(p: { layers?: unknown[] }) {
      this.layers = [...(p.layers ?? [])];
    }
    add(l: unknown) {
      this.layers.push(l);
    }
    remove(l: unknown) {
      this.layers = this.layers.filter((x) => x !== l);
    }
  }
  class MapView {
    map: FakeMap;
    ui = { add() {} };
    zoom = 6;
    constructor(p: { map: FakeMap }) {
      this.map = p.map;
      fake.views.push({ basemapAtCreation: p.map.basemap, layersAtCreation: p.map.layers.length });
    }
    on() {
      return { remove() {} };
    }
    watch() {
      return { remove() {} };
    }
    whenLayerView() {
      return new Promise(() => undefined);
    }
    goTo() {
      return Promise.resolve();
    }
    toScreen() {
      return null;
    }
    destroy() {}
  }
  const Basemap = {
    fromId: () => {
      const load = fake.basemapLoads.shift() ?? (() => Promise.resolve());
      return { load };
    },
  };
  return {
    ...actual,
    loadSdk: async () => ({
      Map: FakeMap,
      Basemap,
      MapView,
      FeatureLayer: Layer,
      GraphicsLayer: Layer,
      Graphic: Layer,
      Point: Layer,
      Attribution: Layer,
      reactiveUtils: { watch: () => ({ remove() {} }), whenOnce: () => new Promise(() => undefined) },
    }),
  };
});

vi.mock('../src/map/resilience', async (orig) => {
  const actual = await orig<typeof import('../src/map/resilience')>();
  return { ...actual, loadWithRetry: (load: () => Promise<unknown>) => actual.loadWithRetry(load, 0) };
});

const { AssetMap } = await import('../src/map/AssetMap');

const asset = { id: 1, asset_no: 'GA-000001', name: 'A', status: 'good', longitude: 50.1, latitude: 26.4 } as never;
const props = {
  assets: [asset],
  selectedId: null,
  layers: { province: false, municipality: false, sub_municipality: false, district: false },
  lang: 'en' as const,
  label: 'Assets',
  onSelect: () => undefined,
  onBoundaries: () => undefined,
};

afterEach(() => {
  cleanup();
  fake.basemapLoads.length = 0;
  fake.views.length = 0;
});

describe('AssetMap base map order (DEF-008)', () => {
  it('makes the view only after the base map has loaded, with the base map already on the map', async () => {
    const d = deferred();
    fake.basemapLoads.push(() => d.promise);
    const onBasemapFailed = vi.fn();
    render(<AssetMap {...props} onBasemapFailed={onBasemapFailed} />);
    // The assets are already there (as after a move between pages), but the base map is still loading: no view yet.
    await new Promise((r) => setTimeout(r, 20));
    expect(fake.views).toHaveLength(0);
    d.resolve();
    await waitFor(() => expect(fake.views).toHaveLength(1));
    expect(fake.views[0]!.basemapAtCreation).not.toBeNull();
    expect(onBasemapFailed).not.toHaveBeenCalled();
  });

  it('when the base map fails twice, says so and still makes the view, so the map works without it (DEF-001)', async () => {
    fake.basemapLoads.push(
      () => Promise.reject(new Error('down')),
      () => Promise.reject(new Error('down')),
    );
    const onBasemapFailed = vi.fn();
    render(<AssetMap {...props} onBasemapFailed={onBasemapFailed} />);
    await waitFor(() => expect(fake.views).toHaveLength(1));
    expect(onBasemapFailed).toHaveBeenCalledTimes(1);
    expect(fake.views[0]!.basemapAtCreation).toBeNull();
  });

  it('makes no view when the page is left while the base map is loading', async () => {
    const d = deferred();
    fake.basemapLoads.push(() => d.promise);
    const { unmount } = render(<AssetMap {...props} onBasemapFailed={() => undefined} />);
    await new Promise((r) => setTimeout(r, 20));
    unmount();
    d.resolve();
    await new Promise((r) => setTimeout(r, 20));
    expect(fake.views).toHaveLength(0);
  });
});
