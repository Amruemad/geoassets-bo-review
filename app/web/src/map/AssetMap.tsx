import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { useT } from '../useT';
import { getPosition, type LocateFailure } from './geolocation';
import type { Lang } from '../i18n';
import type { MapAsset } from './mapData';
import { CLUSTER_MAX_SCALE, clusterReduction, FLAG_FIELDS, statusFlags } from './cluster';
import { BOUNDARY_LAYERS, BOUNDARY_SERVICE, labelExpression, loadSdk, type BoundaryKey, type Sdk } from './sdk';
import { BOUNDARY_ORDER } from './sdk';
import { createBoundaryLoader, loadWithRetry } from './resilience';
import { markerSvg, readTokens, svgUrl, type MapTokens } from './symbols';
import type MapViewType from '@arcgis/core/views/MapView.js';
import type FeatureLayerType from '@arcgis/core/layers/FeatureLayer.js';
import type GraphicsLayerType from '@arcgis/core/layers/GraphicsLayer.js';

export interface AssetMapHandle {
  zoomIn: () => void;
  zoomOut: () => void;
  /** Moves to the user's position. Resolves with why it could not, or null. */
  locate: () => Promise<LocateFailure | null>;
  focus: (asset: Pick<MapAsset, 'longitude' | 'latitude'>) => void;
  /** Slides the map down when the asset is closer than `above` pixels to the top of the map, so its popup has room. Waits for a move in progress. */
  reveal: (asset: Pick<MapAsset, 'longitude' | 'latitude'>, above: number) => Promise<void>;
}

export type MapPoint = Pick<MapAsset, 'longitude' | 'latitude'>;

export interface ScreenAnchor {
  x: number;
  y: number;
  /** The size of the map view, so the popup can stay inside it. */
  w: number;
  h: number;
}

interface Props {
  assets: MapAsset[];
  selectedId: number | null;
  layers: Record<BoundaryKey, boolean>;
  lang: Lang;
  label: string;
  onSelect: (id: number | null) => void;
  /** A click on a cluster, or on markers drawn on top of each other: every asset there, and the place the popup stands on. Without it a cluster click zooms in. */
  onSelectGroup?: (ids: number[], at: MapPoint) => void;
  /** The place the popup stands on, when it is not the selected asset (a group). */
  anchorAt?: MapPoint | null;
  /** false when a service layer could not be reached (US-027 AC7). */
  onBoundaries: (available: boolean) => void;
  /** Where the selected asset is on the screen, kept up to date while the map moves (the popup follows it, CR-03). Null when none. */
  onAnchor?: (anchor: ScreenAnchor | null) => void;
  /** Pixels at the bottom of the map that a sheet covers (phone): the view's centre is the centre of what is left, so the selected asset stays in sight. */
  bottomInset?: number;
  /** The dashboard's map: the view fits all the assets once they are drawn. */
  fit?: boolean;
  /** The base map did not load, even after a retry: the map works without it (DEF-001). */
  onBasemapFailed: () => void;
}

const STATUS_ORDER = ['good', 'maint', 'out'] as const;
// How far from a marker's centre, in screen pixels, a click still opens it (a 40 px marker plus a finger's margin).
const HIT_RADIUS = 30;
// Markers closer than this on the screen are drawn on top of each other: a click opens the list of them all.
const STACK_RADIUS = 12;
const EASTERN_PROVINCE_VIEW = { center: [49.6, 26.2] as [number, number], zoom: 6 };

// The ArcGIS map for screen 06: the Esri hybrid base map without a key (D-059), the four service layers live from the
// BO's service and all off at start (D-061, US-027), and every matching asset in one clustered client-side layer (D-051).
// The map is never mirrored; only the controls around it are (they are plain page buttons placed by the page).
export const AssetMap = forwardRef<AssetMapHandle, Props>(function AssetMap({ assets, selectedId, layers, lang, label, onSelect, onBoundaries, onBasemapFailed, onAnchor, onSelectGroup, anchorAt, fit, bottomInset = 0 }, ref) {
  const host = useRef<HTMLDivElement>(null);
  const sdk = useRef<Sdk | null>(null);
  const view = useRef<MapViewType | null>(null);
  const assetLayer = useRef<FeatureLayerType | null>(null);
  const selLayer = useRef<GraphicsLayerType | null>(null);
  const boundaryLayers = useRef<Partial<Record<BoundaryKey, FeatureLayerType>>>({});
  const tokens = useRef<MapTokens | null>(null);
  const loader = useRef<ReturnType<typeof createBoundaryLoader<FeatureLayerType>> | null>(null);
  const moving = useRef<Promise<unknown>>(Promise.resolve());
  const latest = useRef({ assets, selectedId, layers, lang, onSelect, onSelectGroup, onBoundaries, onBasemapFailed, onAnchor, fit });
  latest.current = { assets, selectedId, layers, lang, onSelect, onSelectGroup, onBoundaries, onBasemapFailed, onAnchor, fit };
  // The map objects live in refs; this counter re-runs the effects below once the map exists or the theme changes.
  const [tick, setTick] = useState(0);
  const force = () => setTick((n) => n + 1);
  const { t } = useT();

  useImperativeHandle(ref, () => ({
    zoomIn: () => void view.current?.goTo({ zoom: (view.current.zoom ?? 6) + 1 }, { duration: 200 }).catch(() => undefined),
    zoomOut: () => void view.current?.goTo({ zoom: (view.current.zoom ?? 6) - 1 }, { duration: 200 }).catch(() => undefined),
    focus: (a) => {
      moving.current = view.current?.goTo({ center: [a.longitude, a.latitude], zoom: Math.max(view.current.zoom ?? 0, 16) }, { duration: 300 }).catch(() => undefined) ?? Promise.resolve();
    },
    reveal: async (a, above) => {
      await moving.current;
      const v = view.current;
      const s = sdk.current;
      if (!v || !s) return;
      const p = v.toScreen(new s.Point({ longitude: a.longitude, latitude: a.latitude }));
      if (!p) return;
      const need = above - p.y;
      if (need <= 0 || p.y + need > v.height - 40) return;
      const c = v.toMap({ x: v.width / 2, y: v.height / 2 - need });
      if (c) moving.current = v.goTo({ center: c }, { duration: 250 }).catch(() => undefined);
    },
    locate: () =>
      getPosition().then(
        (p) => {
          void view.current?.goTo({ center: [p.lng, p.lat], zoom: 16 }, { duration: 300 }).catch(() => undefined);
          return null;
        },
        (why: LocateFailure) => why,
      ),
  }));

  // Create the map once.
  useEffect(() => {
    let cancelled = false;
    let destroy: () => void = () => undefined;
    performance.mark('ga-map-start');
    void loadSdk(latest.current.lang).then(async (s) => {
      if (cancelled || !host.current) return;
      sdk.current = s;
      tokens.current = readTokens();
      const sel = new s.GraphicsLayer({ listMode: 'hide' });
      selLayer.current = sel;
      // The base map is loaded here so that a failure is caught: one retry, then the map works without it (DEF-001).
      const map = new s.Map({ layers: [sel] });
      const basemapOk = await loadWithRetry(() => {
        const basemap = s.Basemap.fromId('hybrid');
        if (!basemap) return Promise.reject(new Error('no hybrid base map'));
        return basemap.load().then(() => {
          if (!cancelled) map.basemap = basemap;
        });
      });
      // DEF-008: the view is made only now, with the base map already on the map. The view takes its projection and
      // zoom levels from the first layer it sees: made earlier, it got the asset layer (WGS 84, no tiles) whenever the
      // assets came first, which is the case after a move between pages, and the base map was then never drawn.
      if (cancelled || !host.current) return;
      if (!basemapOk) latest.current.onBasemapFailed();
      // Boundary layers are made on the first switch-on only, so nothing is read from the BO's service before (OBS-03).
      loader.current = createBoundaryLoader<FeatureLayerType>({
        create: (key) => makeBoundaryLayer(s, key as BoundaryKey, latest.current.lang, tokens.current!),
        load: (l) => l.load(),
        attach: (key, layer) => {
          const k = key as BoundaryKey;
          boundaryLayers.current[k] = layer;
          layer.visible = latest.current.layers[k];
          // Wider outlines sit below narrower ones: the order of BOUNDARY_ORDER, province first (bottom).
          const below = BOUNDARY_ORDER.slice(BOUNDARY_ORDER.indexOf(k) + 1).filter((o) => boundaryLayers.current[o]).length;
          map.add(layer, below);
        },
        onUnavailable: (unavailable) => latest.current.onBoundaries(!unavailable),
      });
      const v = new s.MapView({
        container: host.current,
        map,
        ...EASTERN_PROVINCE_VIEW,
        constraints: { rotationEnabled: false },
        popupEnabled: false,
        ui: { components: [] },
      });
      view.current = v;
      // Esri's attribution is required by the terms of the base map; it goes on the end side.
      v.ui.add(new s.Attribution({ view: v }), 'bottom-trailing');
      // A click is matched on the screen, not with the view's hit test: that comes back empty on this client-side clustered
      // layer (DEF-005). Above 1:50,000 the cluster under the pointer is asked for its assets; closer in, the markers are.
      v.on('click', (event) => {
        const layer = assetLayer.current;
        if (!layer) return;
        const zoomTo = (target: unknown) => void v.goTo({ target: target as never, zoom: Math.min((v.zoom ?? 6) + 2, 19) }, { duration: 300 }).catch(() => undefined);
        const open = (ids: number[], at: MapPoint, points: MapPoint[]) => {
          const group = latest.current.onSelectGroup;
          if (ids.length === 1) return latest.current.onSelect(ids[0]!);
          if (group) return group(ids, at);
          zoomTo(points.map((p) => new s.Point({ longitude: p.longitude, latitude: p.latitude })));
        };
        const away = (p: { x: number; y: number } | null | undefined) => (p ? Math.hypot(p.x - event.x, p.y - event.y) : Infinity);
        const byMarkers = () => {
          const near = latest.current.assets
            .map((a) => ({ a, p: v.toScreen(new s.Point({ longitude: a.longitude, latitude: a.latitude })) }))
            .map((x) => ({ ...x, d: away(x.p) }))
            .filter((x) => x.d <= HIT_RADIUS)
            .sort((x, y) => x.d - y.d);
          const first = near[0];
          if (!first) return latest.current.onSelect(null);
          // The nearest marker, with the ones drawn on top of it.
          const stack = near.filter((x) => x.p && first.p && Math.hypot(x.p.x - first.p.x, x.p.y - first.p.y) <= STACK_RADIUS);
          open(stack.map((x) => x.a.id), first.a, stack.map((x) => x.a));
        };
        if ((v.scale ?? 0) <= CLUSTER_MAX_SCALE) return byMarkers();
        void v
          .whenLayerView(layer)
          .then(async (lv) => {
            const set = await lv.queryAggregates();
            const hit = set.features
              .map((g) => ({ g, d: away(g.geometry ? v.toScreen(g.geometry as never) : null) }))
              .filter((x) => x.d <= HIT_RADIUS)
              .sort((x, y) => x.d - y.d)[0];
            if (!hit) return byMarkers();
            const members = await lv.queryFeatures({ aggregateIds: [hit.g.getObjectId()], outFields: ['id'], returnGeometry: false } as never);
            const ids = members.features.map((f) => Number(f.attributes.id)).filter(Number.isFinite);
            const points = latest.current.assets.filter((a) => ids.includes(a.id));
            const c = hit.g.geometry as unknown as { longitude: number; latitude: number };
            open(ids, { longitude: c.longitude, latitude: c.latitude }, points);
          })
          .catch(() => byMarkers());
      });
      // Theme change (System follows the device): the marker pictures are rebuilt with the new colours.
      const mo = new MutationObserver(() => {
        tokens.current = readTokens();
        force();
      });
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
      force();
      destroy = () => {
        mo.disconnect();
        v.destroy();
      };
    });
    return () => {
      cancelled = true;
      loader.current?.dispose();
      loader.current = null;
      boundaryLayers.current = {};
      destroy();
      view.current = null;
      assetLayer.current = null;
      sdk.current = null;
    };
  }, []);

  // The asset layer follows the matching assets, the language and the theme.
  useEffect(() => {
    const s = sdk.current;
    const v = view.current;
    const tk = tokens.current;
    if (!s || !v || !tk) return;
    const old = assetLayer.current;
    const layer = makeAssetLayer(s, assets, lang, tk, label);
    assetLayer.current = layer;
    v.map?.add(layer, v.map.layers.length - 1); // below the selection layer
    if (old) v.map?.remove(old);
    // A theme or language change replaces the layer before its view exists; the old promise then rejects (DEF-004).
    void v
      .whenLayerView(layer)
      .then((lv) => {
        // NFR-006: the time until the clusters are drawn is a mark on the page's own timeline (the performance test reads it).
        return s.reactiveUtils.whenOnce(() => !lv.updating).then(() => {
          if (assetLayer.current !== layer) return;
          if (latest.current.fit && assets.length > 0) void v.goTo(assets.map((a) => new s.Point({ longitude: a.longitude, latitude: a.latitude })), { animate: false }).then(() => void (v.zoom -= 0.6)).catch(() => undefined);
          performance.mark('ga-clusters-ready', { detail: { count: assets.length } });
          host.current?.setAttribute('data-clusters-ready', String(assets.length));
        });
      })
      .catch(() => undefined);
  }, [assets, lang, label, tick]);

  // The selected asset gets the larger ringed marker.
  useEffect(() => {
    const s = sdk.current;
    const tk = tokens.current;
    const sel = selLayer.current;
    if (!s || !sel || !tk) return;
    sel.removeAll();
    const a = assets.find((x) => x.id === selectedId);
    if (!a) return;
    sel.add(
      new s.Graphic({
        geometry: { type: 'point', longitude: a.longitude, latitude: a.latitude },
        symbol: { type: 'picture-marker', url: svgUrl(markerSvg(a.status, tk, true)), width: 56, height: 56 },
      }),
    );
  }, [selectedId, assets, tick]);

  // The popup follows the selected asset: its screen position is sent on every change of the view, one per frame (CR-03).
  useEffect(() => {
    const s = sdk.current;
    const v = view.current;
    const a = assets.find((x) => x.id === selectedId) ?? anchorAt;
    if (!s || !v || !a) {
      latest.current.onAnchor?.(null);
      return;
    }
    const point = new s.Point({ longitude: a.longitude, latitude: a.latitude });
    let frame = 0;
    const emit = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const p = v.ready ? v.toScreen(point) : null;
        latest.current.onAnchor?.(p ? { x: p.x, y: p.y, w: v.width, h: v.height } : null);
      });
    };
    const watch = s.reactiveUtils.watch(() => [v.center, v.zoom, v.width, v.height, v.ready], emit, { initial: true });
    return () => {
      watch.remove();
      cancelAnimationFrame(frame);
      latest.current.onAnchor?.(null);
    };
  }, [selectedId, assets, tick, anchorAt?.longitude, anchorAt?.latitude]);

  // A sheet over the bottom of the map (phone): the selected asset is brought to the middle of what stays visible.
  useEffect(() => {
    const v = view.current;
    if (!v) return;
    v.padding = { bottom: bottomInset, top: 0, left: 0, right: 0 };
    const a = latest.current.assets.find((x) => x.id === latest.current.selectedId);
    if (a && bottomInset > 0) {
      // after a move that is still running (the zoom to the asset), so that one is not cancelled
      moving.current = moving.current.then(() => v.goTo({ center: [a.longitude, a.latitude] }, { duration: 250 })).catch(() => undefined);
    }
  }, [bottomInset, tick]);

  // Boundary switches and label language.
  useEffect(() => {
    for (const key of BOUNDARY_ORDER) {
      const l = boundaryLayers.current[key];
      if (layers[key]) void loader.current?.ensure(key);
      else loader.current?.release(key);
      if (!l) continue;
      l.visible = layers[key];
      l.labelingInfo = [labelClass(key, lang, tokens.current)] as never;
    }
  }, [layers, lang, tick]);

  return <div ref={host} className="mapview" role="application" aria-label={label || t('interactive_map')} data-test="map" />;
});

function labelClass(key: BoundaryKey, lang: Lang, tk: MapTokens | null) {
  return {
    labelExpressionInfo: { expression: labelExpression(key, lang) },
    symbol: { type: 'text', color: tk?.ink ?? '#262F23', haloColor: tk?.line ?? '#FFFFFF', haloSize: 1.5, font: { size: 11, weight: 'bold', family: 'Arial Unicode MS' } },
  };
}

function makeBoundaryLayer(s: Sdk, key: BoundaryKey, lang: Lang, tk: MapTokens) {
  const { id, width } = BOUNDARY_LAYERS[key];
  return new s.FeatureLayer({
    url: `${BOUNDARY_SERVICE}/${id}`,
    outFields: ['*'],
    visible: false,
    // A switch that is on always shows its layer: the service's own scale ranges would hide it at most zooms.
    minScale: 0,
    maxScale: 0,
    listMode: 'hide',
    renderer: { type: 'simple', symbol: { type: 'simple-fill', color: [0, 0, 0, 0], outline: { color: tk.line, width } } },
    labelingInfo: [labelClass(key, lang, tk)] as never,
  });
}

function makeAssetLayer(s: Sdk, assets: MapAsset[], lang: Lang, tk: MapTokens, title: string) {
  const graphics = assets.map(
    (a, i) =>
      new s.Graphic({
        geometry: { type: 'point', longitude: a.longitude, latitude: a.latitude },
        attributes: { oid: i + 1, id: a.id, status: a.status, ...statusFlags(a.status) },
      }),
  );
  const symbol = (status: (typeof STATUS_ORDER)[number]) => ({ type: 'picture-marker', url: svgUrl(markerSvg(status, tk)), width: 40, height: 40 });
  return new s.FeatureLayer({
    title,
    source: graphics,
    objectIdField: 'oid',
    outFields: ['*'], // a click reads the asset's id from the hit graphic; without this only the renderer's fields come back
    geometryType: 'point',
    spatialReference: { wkid: 4326 },
    fields: [
      { name: 'oid', type: 'oid' },
      { name: 'id', type: 'integer' },
      { name: 'status', type: 'string' },
      ...FLAG_FIELDS.map((name) => ({ name, type: 'integer' })),
    ],
    listMode: 'hide',
    popupEnabled: false,
    renderer: { type: 'unique-value', field: 'status', uniqueValueInfos: STATUS_ORDER.map((st) => ({ value: st, symbol: symbol(st) })) },
    featureReduction: clusterReduction(tk, lang, (status) => svgUrl(markerSvg(status, tk))) as never,
  } as never);
}
