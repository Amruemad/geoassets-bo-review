import { useEffect, useRef } from 'react';
import type { StatusCode } from '../pages/assets/filterStore';
import type { Lang } from '../i18n';
import { loadSdk } from './sdk';
import './map.css';
import { markerSvg, readTokens, svgUrl } from './symbols';
import type MapViewType from '@arcgis/core/views/MapView.js';

interface Props {
  lat: number;
  lng: number;
  status: StatusCode;
  lang: Lang;
}

// A small picture of where the asset is (design 04): the Esri hybrid map at street level with the asset's marker in the
// middle. It cannot be moved or zoomed (it would trap a thumb that is only trying to scroll the page), so it is plain
// decoration: the coordinates stay as text next to it and the screen reader skips the map. Never mirrored.
export function StaticMap({ lat, lng, status, lang }: Props) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    let view: MapViewType | null = null;
    void loadSdk(lang).then((s) => {
      if (cancelled || !host.current) return;
      const tk = readTokens();
      view = new s.MapView({
        container: host.current,
        map: new s.Map({ basemap: 'hybrid' }),
        center: [lng, lat],
        zoom: 16,
        constraints: { rotationEnabled: false },
        popupEnabled: false,
        ui: { components: [] },
      });
      view.graphics.add(
        new s.Graphic({
          geometry: { type: 'point', longitude: lng, latitude: lat },
          symbol: { type: 'picture-marker', url: svgUrl(markerSvg(status, tk, true)), width: 48, height: 48 },
        }),
      );
      view.ui.add(new s.Attribution({ view }), 'bottom-trailing');
    });
    return () => {
      cancelled = true;
      view?.destroy();
    };
  }, [lat, lng, status, lang]);

  return <div ref={host} className="static-map" aria-hidden="true" data-test="static-map" />;
}
