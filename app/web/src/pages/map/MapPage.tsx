import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { api, ApiError } from '../../api';
import { useAuth } from '../../auth';
import { Icon } from '../../components/Icon';
import { Toast } from '../../components/Toast';
import { AssetMap, type AssetMapHandle, type MapPoint, type ScreenAnchor } from '../../map/AssetMap';
import { decodeMapPayload, type MapAsset, type MapPayload } from '../../map/mapData';
import type { BoundaryKey } from '../../map/sdk';
import { canAddAsset } from '../../permissions';
import { useT } from '../../useT';
import { StatusIcon, statusLabelKey } from '../assets/StatusShape';
import { activeFilterCount, filtersToParams, useFilters } from '../assets/filterStore';
import { MapAssetCard, type MapDetails } from './MapAssetCard';
import { MapFilters } from './MapFilters';
import { MapGroupList } from './MapGroupList';
import '../../map/map.css';
import './map-page.css';

interface Category {
  id: number;
  name_ar: string;
  name_en: string;
}

const LIST_LIMIT = 100;
// The popup sits above the marker (the selected marker is 56 px wide); the pointer is 8 px.
const POPUP_GAP = 38;
const POPUP_MARGIN = 12;
const LAYER_SWITCHES: { key: BoundaryKey; label: string; test: string }[] = [
  { key: 'province', label: 'layer.provinces', test: 'layer-province' },
  { key: 'municipality', label: 'layer.municipalities', test: 'layer-municipality' },
  { key: 'sub_municipality', label: 'layer.sub_municipalities', test: 'layer-submunicipality' },
  { key: 'district', label: 'layer.districts', test: 'layer-district' },
];

type Load = 'loading' | 'ok' | 'error';

// Screen 06: the map, search and the filter panel (sharing the filters with the asset list, CR-01, CR-02), the layers panel,
// the legend, the popup anchored on the selected asset (CR-03), and on a phone the bottom sheet (US-024 to US-027).
export function MapPage() {
  const { t, lang, n, digits } = useT();
  const { user } = useAuth();
  const { filters, set, clear } = useFilters();
  const map = useRef<AssetMapHandle>(null);
  const root = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const popup = useRef<HTMLDivElement | null>(null);
  const anchor = useRef<ScreenAnchor | null>(null);
  const opener = useRef<HTMLElement | null>(null);

  const [assets, setAssets] = useState<MapAsset[]>([]);
  const [total, setTotal] = useState(0);
  const [load, setLoad] = useState<Load>('loading');
  const [attempt, setAttempt] = useState(0);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [details, setDetails] = useState<MapDetails | null>(null);
  // A clicked cluster, or markers on top of each other: the popup lists them (BO retest of 1.1.0).
  const [group, setGroup] = useState<{ ids: number[]; at: MapPoint } | null>(null);
  const [layers, setLayers] = useState<Record<BoundaryKey, boolean>>({ province: false, municipality: false, sub_municipality: false, district: false });
  const [boundariesOk, setBoundariesOk] = useState(true);
  const [layersOpen, setLayersOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [legendOpen, setLegendOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [sheetH, setSheetH] = useState(0);

  // Search text: typed freely, sent to the shared filters after a short pause.
  const [text, setText] = useState(filters.q);
  const sent = useRef(filters.q);
  useEffect(() => {
    if (filters.q !== sent.current) {
      sent.current = filters.q;
      setText(filters.q);
    }
  }, [filters.q]);
  useEffect(() => {
    if (text === sent.current) return;
    const id = window.setTimeout(() => {
      sent.current = text;
      set({ q: text });
    }, 300);
    return () => window.clearTimeout(id);
  }, [text, set]);

  useEffect(() => {
    void api<{ categories: Category[] }>('/api/categories')
      .then((r) => setCategories(r.categories))
      .catch(() => undefined);
  }, []);

  // Every matching asset in one response (D-051): the same filters as the list.
  const query = filtersToParams(filters).toString();
  useEffect(() => {
    let current = true;
    setLoad('loading');
    api<MapPayload>(`/api/assets/map${query ? `?${query}` : ''}`)
      .then((payload) => {
        if (!current) return;
        setAssets(decodeMapPayload(payload));
        setTotal(payload.total);
        setLoad('ok');
      })
      .catch((e: unknown) => {
        if (current && !(e instanceof ApiError && (e.status === 401 || e.status === 403))) setLoad('error');
      });
    return () => {
      current = false;
    };
  }, [query, attempt]);

  const selected = useMemo(() => assets.find((a) => a.id === selectedId) ?? null, [assets, selectedId]);
  useEffect(() => {
    if (selectedId !== null && !selected && load === 'ok') setSelectedId(null);
  }, [selected, selectedId, load]);
  const groupAssets = useMemo(() => (group ? assets.filter((a) => group.ids.includes(a.id)) : []), [assets, group]);
  useEffect(() => {
    if (group && groupAssets.length === 0 && load === 'ok') setGroup(null);
  }, [group, groupAssets, load]);
  const closePopup = useCallback(() => {
    setSelectedId(null);
    setGroup(null);
  }, []);
  const selectOne = useCallback((id: number | null) => {
    setGroup(null);
    setSelectedId(id);
  }, []);
  const selectGroup = useCallback((ids: number[], at: MapPoint) => {
    setSelectedId(null);
    setGroup({ ids, at });
  }, []);

  useEffect(() => {
    setDetails(null);
    if (selectedId === null) return;
    let current = true;
    void api<{ asset: MapDetails }>(`/api/assets/${selectedId}`)
      .then((r) => current && setDetails(r.asset))
      .catch(() => undefined);
    return () => {
      current = false;
    };
  }, [selectedId]);

  const filtersOpenRef = useRef(false);
  const legendOpenRef = useRef(false);
  const layersOpenRef = useRef(false);
  filtersOpenRef.current = filtersOpen;
  legendOpenRef.current = legendOpen;
  layersOpenRef.current = layersOpen;
  // Closing the filters gives the focus back to the button that opened them.
  const closeFilters = useCallback(() => {
    setFiltersOpen(false);
    opener.current?.focus();
  }, []);
  const toggleFilters = (e: { currentTarget: HTMLElement }) => {
    opener.current = e.currentTarget;
    if (filtersOpenRef.current) return closeFilters();
    setFiltersOpen(true);
    setLayersOpen(false);
    setLegendOpen(false);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      // Esc closes the panel that is open first; with none open it closes the popup.
      if (filtersOpenRef.current) closeFilters();
      else if (legendOpenRef.current || layersOpenRef.current) {
        setLegendOpen(false);
        setLayersOpen(false);
      } else closePopup();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  // The legend button and the tool stack sit above the phone sheet, whatever its height (peek, list or card).
  useEffect(() => {
    const el = sheet.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      const h = el.offsetParent === null ? 0 : el.offsetHeight;
      root.current?.style.setProperty('--sh', `${h}px`);
      setSheetH(Math.round(h / 8) * 8); // coarse, so the map is not moved for every few pixels
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const categoryName = useCallback(
    (id: number) => {
      const c = categories.find((x) => x.id === id);
      return c ? (lang === 'ar' ? c.name_ar : c.name_en) : '';
    },
    [categories, lang],
  );

  const badge = activeFilterCount(filters);
  const empty = load === 'ok' && assets.length === 0;
  const canAdd = canAddAsset(user?.role);

  const select = (a: MapAsset) => {
    selectOne(a.id);
    map.current?.focus(a);
  };
  const locate = () =>
    void map.current?.locate().then((why) => {
      if (why) setToast(t(why === 'denied' ? 'msg.location_denied' : 'msg.location_timeout'));
    });

  const searchBox = (cls = '') => (
    <label className={`mp-sbox ${cls}`} data-test="search">
      <Icon name="ph-magnifying-glass" />
      <input type="search" value={text} dir={text ? 'ltr' : 'auto'} placeholder={t('search.placeholder')} aria-label={t('search')} autoComplete="off" onChange={(e) => setText(e.target.value)} />
      <button type="button" className="btn ic" aria-label={t('filter')} aria-expanded={filtersOpen} aria-controls="mp-filters" aria-haspopup="dialog" data-test="filter-button" onClick={toggleFilters}>
        <Icon name="ph-funnel" />
        {badge > 0 && <span className="badge">{n(badge)}</span>}
      </button>
    </label>
  );

  const rows = assets.slice(0, LIST_LIMIT).map((a) => (
    <li key={a.id}>
      <button type="button" className="mp-row" data-test="result-row" aria-current={a.id === selectedId ? 'true' : undefined} onClick={() => select(a)}>
        <span className="cb">
          <Icon name="ph-map-pin" />
        </span>
        <span className="rt">
          <b>
            <bdi>{a.name}</bdi>
          </b>
          <small>
            <StatusIcon status={a.status} />
            {t(statusLabelKey(a.status))}
          </small>
          <span className="no">
            <bdi dir="ltr">{digits(a.asset_no)}</bdi>
          </span>
        </span>
      </button>
    </li>
  ));

  const message = (variant: 'panel' | 'sheet') => {
    if (load === 'loading')
      return (
        <div data-test="state-loading">
          <p className={variant === 'panel' ? 'count' : undefined} role="status">
            {t('map.loading')}
          </p>
          <div className="sk" style={{ height: 48, marginBlock: 8 }} />
        </div>
      );
    if (load === 'error')
      return (
        <div className={variant === 'panel' ? 'mp-msg' : 'mp-peek'} role="alert" data-test="state-error">
          <button type="button" className="btn sec" onClick={() => setAttempt((x) => x + 1)}>
            <span>{t('action.retry')}</span>
          </button>
          <p>{t('msg.load_failed')}</p>
        </div>
      );
    if (empty)
      return (
        <div className={variant === 'panel' ? 'mp-msg' : 'mp-peek'} role="status" data-test="state-empty">
          <button type="button" className="btn sec" onClick={clear}>
            <span>{t('action.clear_filters')}</span>
          </button>
          <p>{t('msg.no_assets')}</p>
        </div>
      );
    return null;
  };

  const zoomToSelected = () => selected && map.current?.focus(selected);
  const card = selected && (
    <MapAssetCard
      asset={selected}
      details={details}
      category={categoryName(selected.category_id)}
      onClose={closePopup}
      onZoom={zoomToSelected}
      onBack={group?.ids.includes(selected.id) ? () => setSelectedId(null) : undefined}
    />
  );
  const list = !selected && groupAssets.length > 0 && <MapGroupList assets={groupAssets} onPick={(a) => setSelectedId(a.id)} onClose={closePopup} />;
  const popupOpen = !!(card || list);

  // The desktop popup stands above the asset's marker and follows it while the map moves; below it when there is no room above.
  const place = useCallback(() => {
    const el = popup.current;
    const a = anchor.current;
    if (!el) return;
    if (!a || a.x < -24 || a.x > a.w + 24 || a.y < -24 || a.y > a.h + 24) {
      el.style.visibility = 'hidden';
      return;
    }
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const top = POPUP_MARGIN + (Number.parseFloat(getComputedStyle(el).getPropertyValue('--t')) || 0); // under the top bar
    const roomBelow = a.y + POPUP_GAP + h <= a.h - POPUP_MARGIN;
    const below = a.y - POPUP_GAP - h < top && roomBelow;
    const x = Math.min(Math.max(a.x - w / 2, POPUP_MARGIN), Math.max(POPUP_MARGIN, a.w - w - POPUP_MARGIN));
    const y = below ? a.y + POPUP_GAP : Math.max(top, a.y - POPUP_GAP - h);
    el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
    el.style.setProperty('--px', `${Math.round(Math.min(Math.max(a.x - x, 28), w - 28))}px`);
    el.dataset.side = below ? 'below' : 'above';
    el.dataset.ax = String(Math.round(a.x)); // the marker's place on the map, read by the smoke test that clicks it
    el.dataset.ay = String(Math.round(a.y));
    el.style.visibility = 'visible';
  }, []);
  const onAnchor = useCallback(
    (a: ScreenAnchor | null) => {
      anchor.current = a;
      place();
    },
    [place],
  );
  const popupRef = useCallback(
    (el: HTMLDivElement | null) => {
      popup.current = el;
      if (el) place();
    },
    [place],
  );
  useLayoutEffect(place, [place, selected, details, lang, group]);

  // A newly opened popup is moved into view: when it does not fit above the marker, the map slides down under it (once per asset).
  const panned = useRef<number | null>(null);
  useEffect(() => {
    if (selectedId === null) panned.current = null;
    if (selectedId === null || !selected || !details || panned.current === selectedId) return;
    const id = requestAnimationFrame(() => {
      const el = popup.current;
      if (!el || el.offsetParent === null) return; // phone: the sheet is used, not the popup
      panned.current = selectedId;
      const top = POPUP_MARGIN + (Number.parseFloat(getComputedStyle(el).getPropertyValue('--t')) || 0);
      void map.current?.reveal(selected, top + el.offsetHeight + POPUP_GAP);
    });
    return () => cancelAnimationFrame(id);
  }, [selectedId, selected, details]);
  useEffect(() => {
    const el = popup.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(place);
    ro.observe(el);
    return () => ro.disconnect();
  }, [place, selectedId, group]);

  return (
    <div className="mp" ref={root} data-test="map-page">
      <aside className="mp-panel on-desk" aria-label={t('list.results')}>
        <div className="mp-pt">
          {searchBox('f')}
        </div>
        {load === 'ok' && !empty && (
          <>
            <p className="count" data-count>
              {t('list.count', { n: total })}
            </p>
            {total > LIST_LIMIT && <p className="note">{t('map.list_limit', { n: LIST_LIMIT })}</p>}
            <ul className="mp-rows">{rows}</ul>
          </>
        )}
        {message('panel')}
      </aside>

      <div className="mp-map">
        <AssetMap ref={map} assets={assets} selectedId={selectedId} layers={layers} lang={lang} label={t('interactive_map')} onSelect={selectOne} onSelectGroup={selectGroup} anchorAt={group?.at ?? null} onBoundaries={setBoundariesOk} onBasemapFailed={() => setToast(t('msg.basemap_unavailable'))} onAnchor={onAnchor} bottomInset={popupOpen ? sheetH : 0} />
        {popupOpen && (
          <div className="mp-anchor on-desk">
            <div className="mp-pop" ref={popupRef} data-side="above">
              {card || list}
            </div>
          </div>
        )}
      </div>

      <div className="mp-top on-phone">
        {searchBox()}
      </div>

      <div className="mctl" role="group" aria-label={t('map.controls')} data-test="ctrl-stack">
        <button type="button" className="btn ic" aria-label={t('map.zoom_in')} data-test="zoom-in" onClick={() => map.current?.zoomIn()}>
          <Icon name="ph-plus" />
        </button>
        <button type="button" className="btn ic" aria-label={t('map.zoom_out')} data-test="zoom-out" onClick={() => map.current?.zoomOut()}>
          <Icon name="ph-minus" />
        </button>
        <hr aria-hidden="true" />
        <button type="button" className="btn ic" aria-label={t('map.locate')} data-test="locate" onClick={locate}>
          <Icon name="ph-crosshair" />
        </button>
        <button
          type="button"
          className="btn ic"
          aria-label={t('boundary_layers')}
          aria-expanded={layersOpen}
          aria-controls="mp-layers"
          data-test="layers-button"
          onClick={() => {
            setLayersOpen((v) => !v);
            setLegendOpen(false);
            setFiltersOpen(false);
          }}
        >
          <Icon name="ph-stack" />
        </button>
      </div>

      <div className="mp-foot" data-test="legend">
        {legendOpen && (
          <div className="mp-lgcard" id="mp-legend" role="dialog" aria-labelledby="mp-lgh" data-test="legend-card">
            <h2 id="mp-lgh">{t('map.legend')}</h2>
            {(['good', 'maint', 'out'] as const).map((s) => (
              <div className="st" key={s}>
                <StatusIcon status={s} />
                <span>{t(statusLabelKey(s))}</span>
              </div>
            ))}
            <div className="lr">
              <span className="mkm" aria-hidden="true">
                <Icon name="ph-map-pin" />
              </span>
              <span className="t">{t('legend.marker')}</span>
            </div>
            <div className="lr">
              <span className="clm" aria-hidden="true">
                {n(12)}
              </span>
              <span className="t">{t('legend.cluster')}</span>
            </div>
          </div>
        )}
        {!(popupOpen && !legendOpen) && (
          <button type="button" className="mp-lgd" aria-label={t('map.legend')} aria-expanded={legendOpen} aria-controls="mp-legend" data-test="legend-button" onClick={() => setLegendOpen((v) => !v)}>
            <Icon name="ph-list-bullets" />
          </button>
        )}
      </div>

      {filtersOpen && <MapFilters categories={categories} total={total} loading={load === 'loading'} onClose={closeFilters} />}

      {layersOpen && (
        <section className="mp-lyr gl2" id="mp-layers" role="dialog" aria-labelledby="mp-lyh" data-test="layers-panel">
          <div className="lh">
            <h2 id="mp-lyh">{t('boundary_layers')}</h2>
            <button type="button" className="btn ic" aria-label={t('action.close')} onClick={() => setLayersOpen(false)}>
              <Icon name="ph-x" />
            </button>
          </div>
          {!boundariesOk && (
            <div className="ban w" role="status" data-test="state-error">
              <Icon name="ph-warning" />
              <p>{t('msg.boundaries_unavailable')}</p>
            </div>
          )}
          {LAYER_SWITCHES.map((s) => (
            <label className="mp-sw" key={s.key}>
              <span>{t(s.label)}</span>
              <input type="checkbox" role="switch" data-test={s.test} checked={layers[s.key]} onChange={(e) => setLayers((l) => ({ ...l, [s.key]: e.target.checked }))} />
            </label>
          ))}
        </section>
      )}

      <div className="mp-sheet gl2 on-phone" ref={sheet} hidden={layersOpen || filtersOpen} data-test="sheet">
        <button type="button" className="mp-grab" aria-label={t('sheet.toggle')} aria-expanded={expanded} onClick={() => setExpanded((v) => !v)} />
        {popupOpen ? (
          card || list
        ) : (
          <>
            {load === 'ok' && !empty && (
              <div className="mp-peek">
                {canAdd && (
                  <Link className="btn pri" to="/assets/new" data-test="add-asset">
                    <Icon name="ph-plus" />
                    <span>{t('action.add_asset')}</span>
                  </Link>
                )}
                <p data-count>{t('list.count', { n: total })}</p>
              </div>
            )}
            {expanded && load === 'ok' && !empty && <ul className="mp-rows">{rows}</ul>}
            {message('sheet')}
          </>
        )}
      </div>

      {toast && <div className="mp-toast"><Toast text={toast} onDone={() => setToast(null)} /></div>}
    </div>
  );
}
