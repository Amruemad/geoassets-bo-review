import type { Lang } from '../i18n';
import { isBasemapLoadLog } from './resilience';

let basemapLogHandled = false;

// The ArcGIS Maps SDK for JavaScript (@arcgis/core, D-066), loaded only when a page with a map opens, so the other
// pages stay small. Its workers and fonts are served by this app under /arcgis-assets (vite.config.ts). There is
// no API key: the hybrid base map is public.
export async function loadSdk(lang: Lang) {
  const { default: esriConfig } = await import('@arcgis/core/config.js');
  esriConfig.assetsPath = '/arcgis-assets';
  // A base map that fails to load is retried and then reported to the user by the map (DEF-001), so Esri's own
  // console line for it is not repeated. Every other Esri message is logged as before.
  if (!basemapLogHandled) {
    basemapLogHandled = true;
    esriConfig.log.interceptors.push((_level, module, ...args) => isBasemapLoadLog(module, args));
  }
  const { setLocale } = await import('@arcgis/core/intl.js');
  await setLocale(lang);
  const [Map, Basemap, MapView, FeatureLayer, GraphicsLayer, Graphic, Point, Attribution, reactiveUtils] = await Promise.all([
    import('@arcgis/core/Map.js').then((m) => m.default),
    import('@arcgis/core/Basemap.js').then((m) => m.default),
    import('@arcgis/core/views/MapView.js').then((m) => m.default),
    import('@arcgis/core/layers/FeatureLayer.js').then((m) => m.default),
    import('@arcgis/core/layers/GraphicsLayer.js').then((m) => m.default),
    import('@arcgis/core/Graphic.js').then((m) => m.default),
    import('@arcgis/core/geometry/Point.js').then((m) => m.default),
    import('@arcgis/core/widgets/Attribution.js').then((m) => m.default),
    import('@arcgis/core/core/reactiveUtils.js'),
    import('@arcgis/core/assets/esri/themes/light/main.css'),
  ]);
  return { Map, Basemap, MapView, FeatureLayer, GraphicsLayer, Graphic, Point, Attribution, reactiveUtils };
}
export type Sdk = Awaited<ReturnType<typeof loadSdk>>;

// Cluster counts in Arabic-Indic digits in the Arabic interface (D-025); Arcade has no locale option, so map them.
export function countExpression(lang: Lang): string {
  if (lang !== 'ar') return "Text($feature.cluster_count, '#,###')";
  return `var s = Text($feature.cluster_count, '#,###'); var a = ['٠','١','٢','٣','٤','٥','٦','٧','٨','٩'];
var o = ''; for (var i = 0; i < Count(s); i++) { var c = Mid(s, i, 1); if (c == ',') { o += '٬' } else { o += a[Number(c)] } } return o;`;
}
