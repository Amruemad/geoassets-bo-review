import type { Lang } from '../i18n';
import { isBasemapLoadLog } from './resilience';

let basemapLogHandled = false;

// The ArcGIS Maps SDK for JavaScript (@arcgis/core, D-066), loaded only when a page with a map opens, so the other
// pages stay small. Its workers and fonts are served by this app under /arcgis-assets (vite.config.ts). There is
// no API key: the hybrid base map and the BO's service layers are public.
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

// The BO's boundary service (D-060, D-061): read only, drawn live in the browser.
export const BOUNDARY_SERVICE = 'https://geoservices1.syadtech.com/arcgis/rest/services/eastern_maps/MAPVIEWR_PUBLIC/MapServer';

export type BoundaryKey = 'province' | 'municipality' | 'sub_municipality' | 'district';
// Service layer ids and the coded-value fields that hold the names (spike report).
export const BOUNDARY_LAYERS: Record<BoundaryKey, { id: number; ar: string; en: string; width: number }> = {
  province: { id: 14, ar: 'PROVINCE_NAME', en: 'PROVINCE_ENGNAME', width: 2.5 },
  municipality: { id: 0, ar: 'MUNICIPALITY_NAME', en: 'MUNICIPALITY_ENGNAME', width: 2 },
  sub_municipality: { id: 1, ar: 'SUB_MUNICIPALITY_NAME', en: 'SUB_MUNICIPALITY_ENGNAME', width: 1.5 },
  district: { id: 2, ar: 'DISTRICT_NAME', en: 'DISTRICT_ENGNAME', width: 1 },
};
export const BOUNDARY_ORDER: BoundaryKey[] = ['province', 'municipality', 'sub_municipality', 'district'];

// Arcade label: the name from the coded-value domain in the UI language; when the English name is missing the
// Arabic one is shown (D-064).
export function labelExpression(key: BoundaryKey, lang: Lang): string {
  const { ar, en } = BOUNDARY_LAYERS[key];
  if (lang === 'ar') return `DomainName($feature, '${ar}')`;
  return `IIf(IsEmpty($feature.${en}), DomainName($feature, '${ar}'), DomainName($feature, '${en}'))`;
}

// Cluster counts in Arabic-Indic digits in the Arabic interface (D-025); Arcade has no locale option, so map them.
export function countExpression(lang: Lang): string {
  if (lang !== 'ar') return "Text($feature.cluster_count, '#,###')";
  return `var s = Text($feature.cluster_count, '#,###'); var a = ['٠','١','٢','٣','٤','٥','٦','٧','٨','٩'];
var o = ''; for (var i = 0; i < Count(s); i++) { var c = Mid(s, i, 1); if (c == ',') { o += '٬' } else { o += a[Number(c)] } } return o;`;
}
