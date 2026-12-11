import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Icon } from '../components/Icon';
import type { Lang } from '../i18n';
import { startView } from './coords';
import { getPosition } from './geolocation';
import { loadSdk, type Sdk } from './sdk';
import type MapViewType from '@arcgis/core/views/MapView.js';

export interface PickerHandle {
  zoomIn: () => void;
  zoomOut: () => void;
  /** Moves the map under the pin without telling the page it was a user pick (typed coordinates, GPS). */
  setCenter: (lat: number, lng: number, zoom?: number) => void;
}

interface Props {
  lat: number | null;
  lng: number | null;
  lang: Lang;
  label: string;
  /** Room taken by the header and the bar on the phone, so the pin sits in the middle of what can be seen. */
  padding?: { top: number; bottom: number };
  /** Muted pin until a location is set (D-079). */
  onPick: (lat: number, lng: number) => void;
  /** The GPS accuracy ring under the pin. */
  accuracy?: boolean;
}

// The location picker (D-079): a fixed centre pin and a map that moves under it. Panning, zooming or tapping the map
// puts the pin on that point; typed coordinates and Use my location call setCenter. The pin is page markup, so it
// never mirrors, and the map is never mirrored (direction: ltr on the container).
export const PickerMap = forwardRef<PickerHandle, Props>(function PickerMap({ lat, lng, lang, label, padding, onPick, accuracy }, ref) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<MapViewType | null>(null);
  const sdk = useRef<Sdk | null>(null);
  const touched = useRef(false);
  const onPickRef = useRef(onPick);
  onPickRef.current = onPick;
  const start = useRef({ lat, lng });
  const [failed, setFailed] = useState(false);

  useImperativeHandle(ref, () => ({
    zoomIn: () => void view.current?.goTo({ zoom: (view.current.zoom ?? 6) + 1 }, { duration: 200 }).catch(() => undefined),
    zoomOut: () => void view.current?.goTo({ zoom: (view.current.zoom ?? 6) - 1 }, { duration: 200 }).catch(() => undefined),
    setCenter: (la, ln, zoom) => {
      touched.current = false;
      void view.current?.goTo({ center: [ln, la], zoom: zoom ?? Math.max(view.current.zoom ?? 0, 17) }, { duration: 300 }).catch(() => undefined);
    },
  }));

  useEffect(() => {
    let cancelled = false;
    let destroy: () => void = () => undefined;
    loadSdk(lang)
      .then((s) => {
        if (cancelled || !host.current) return;
        sdk.current = s;
        const first = startView(start.current.lat, start.current.lng);
        const v = new s.MapView({
          container: host.current,
          map: new s.Map({ basemap: 'hybrid' }),
          center: first.center,
          zoom: first.zoom,
          constraints: { rotationEnabled: false },
          popupEnabled: false,
          padding: padding ?? { top: 0, bottom: 0 },
          ui: { components: [] },
        });
        view.current = v;
        // A new asset starts at the device position when the browser already allows it (no prompt here); the pin is
        // only placed when the user moves the map or taps Use my location.
        if (start.current.lat === null) {
          void navigator.permissions?.query({ name: 'geolocation' }).then(async (p) => {
            if (p.state !== 'granted') return;
            const pos = await getPosition();
            if (!cancelled && !touched.current) void v.goTo({ center: [pos.lng, pos.lat], zoom: 15 }, { duration: 0 }).catch(() => undefined);
          }).catch(() => undefined);
        }
        v.ui.add(new s.Attribution({ view: v }), 'bottom-trailing');
        const mark = () => void (touched.current = true);
        v.on('drag', (e) => e.action === 'start' && mark());
        v.on('mouse-wheel', mark);
        v.on('double-click', mark);
        v.on('key-down', mark);
        v.on('click', (e) => {
          mark();
          void v.goTo({ center: e.mapPoint }, { duration: 250 }).catch(() => undefined);
        });
        s.reactiveUtils.watch(
          () => v.stationary,
          (stationary) => {
            if (!stationary || !touched.current || !v.center) return;
            touched.current = false;
            onPickRef.current(Number(v.center.latitude!.toFixed(6)), Number(v.center.longitude!.toFixed(6)));
          },
        );
        destroy = () => v.destroy();
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
      destroy();
      view.current = null;
    };
  }, []);

  const unset = lat === null || lng === null;
  return (
    <div className="pmap" data-test="picker-map" data-failed={failed ? 'true' : undefined}>
      <div ref={host} className="mapview" role="application" aria-label={label} />
      <span className="pinbox" style={{ ['--pt' as string]: `${padding?.top ?? 0}px`, ['--pb' as string]: `${padding?.bottom ?? 0}px` }}>
        {accuracy && <span className="accr" />}
        <span className={`pin${unset ? ' unset' : ''}`}>
          <span className="hd" data-test="picker-pin">
            <Icon name="ph-map-pin" />
          </span>
          <span className="stem" />
          <span className="dot" />
        </span>
      </span>
    </div>
  );
});
