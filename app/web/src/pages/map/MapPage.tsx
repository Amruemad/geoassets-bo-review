import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { api, ApiError } from '../../api';
import { useAuth } from '../../auth';
import { Icon } from '../../components/Icon';
import { Toast } from '../../components/Toast';
import { AssetMap, type AssetMapHandle } from '../../map/AssetMap';
import { decodeMapPayload, type MapAsset, type MapPayload } from '../../map/mapData';
import type { BoundaryKey } from '../../map/sdk';
import { canAddAsset } from '../../permissions';
import { useT } from '../../useT';
import { StatusIcon, statusLabelKey } from '../assets/StatusShape';
import { activeFilterCount, filtersToParams, useFilters, type StatusCode } from '../assets/filterStore';
import '../../map/map.css';
import './map-page.css';

interface Category {
  id: number;
  name_ar: string;
  name_en: string;
}
interface Details {
  photos: { id: number; url: string }[];
}

const LIST_LIMIT = 100;
const CHIPS: { key: 'all' | StatusCode; label: string }[] = [
  { key: 'all', label: 'filter.all' },
  { key: 'good', label: 'status.good' },
  { key: 'maint', label: 'status.needs_maintenance' },
  { key: 'out', label: 'status.out_of_service' },
];
const LAYER_SWITCHES: { key: BoundaryKey; label: string; test: string }[] = [
  { key: 'province', label: 'layer.provinces', test: 'layer-province' },
  { key: 'municipality', label: 'layer.municipalities', test: 'layer-municipality' },
  { key: 'sub_municipality', label: 'layer.sub_municipalities', test: 'layer-submunicipality' },
  { key: 'district', label: 'layer.districts', test: 'layer-district' },
];

type Load = 'loading' | 'ok' | 'error';

// Screen 06: the map, search and status chips (sharing the filters with the asset list), the layers panel, the legend,
// the asset card, and on a phone the bottom sheet (US-024 to US-027).
export function MapPage() {
  const { t, lang, n, digits } = useT();
  const { user } = useAuth();
  const { filters, set, clear } = useFilters();
  const map = useRef<AssetMapHandle>(null);
  const root = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);

  const [assets, setAssets] = useState<MapAsset[]>([]);
  const [total, setTotal] = useState(0);
  const [load, setLoad] = useState<Load>('loading');
  const [attempt, setAttempt] = useState(0);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [details, setDetails] = useState<Details | null>(null);
  const [layers, setLayers] = useState<Record<BoundaryKey, boolean>>({ province: false, municipality: false, sub_municipality: false, district: false });
  const [boundariesOk, setBoundariesOk] = useState(true);
  const [layersOpen, setLayersOpen] = useState(false);
  const [legendOpen, setLegendOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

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

  useEffect(() => {
    setDetails(null);
    if (selectedId === null) return;
    let current = true;
    void api<{ asset: Details }>(`/api/assets/${selectedId}`)
      .then((r) => current && setDetails(r.asset))
      .catch(() => undefined);
    return () => {
      current = false;
    };
  }, [selectedId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setLegendOpen(false);
      setLayersOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  // The legend button and the tool stack sit above the phone sheet, whatever its height (peek, list or card).
  useEffect(() => {
    const el = sheet.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => root.current?.style.setProperty('--sh', el.offsetParent === null ? '0px' : `${el.offsetHeight}px`));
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

  const chip = filters.statuses.length === 1 ? filters.statuses[0]! : filters.statuses.length === 0 ? 'all' : null;
  const pickChip = (key: 'all' | StatusCode) => set({ statuses: key === 'all' ? [] : [key] });
  const badge = activeFilterCount(filters);
    const empty = load === 'ok' && assets.length === 0;
  const canAdd = canAddAsset(user?.role);

  const select = (a: MapAsset) => {
    setSelectedId(a.id);
    map.current?.focus(a);
  };
  const locate = () =>
    void map.current?.locate().then((why) => {
      if (why) setToast(t(why === 'denied' ? 'msg.location_denied' : 'msg.location_timeout'));
    });

  const chipsRow = (
    <div className="mp-chips" role="group" aria-label={t('filter')} data-test="chips">
      {CHIPS.map((c) => (
        <button key={c.key} type="button" className="mp-chip" aria-pressed={chip === c.key} data-chip={c.key} onClick={() => pickChip(c.key)}>
          {c.key !== 'all' && <StatusIcon status={c.key} />}
          <span>{t(c.label)}</span>
        </button>
      ))}
    </div>
  );
  const searchBox = (cls = '') => (
    <label className={`mp-sbox ${cls}`} data-test="search">
      <Icon name="ph-magnifying-glass" />
      <input type="search" value={text} dir={text ? 'ltr' : 'auto'} placeholder={t('search.placeholder')} aria-label={t('search')} autoComplete="off" onChange={(e) => setText(e.target.value)} />
      <Link className="btn ic" to="/assets" aria-label={t('filter')} data-test="filter-button">
        <Icon name="ph-funnel" />
        {badge > 0 && <span className="badge">{n(badge)}</span>}
      </Link>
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

  const card = selected && (
    <div className="mp-card" data-test="popup" role="dialog" aria-label={selected.name}>
      <div className="top">
        {details?.photos[0] ? <img className="mp-thumb" src={details.photos[0].url} alt="" /> : <span className="mp-thumb none">{t('import.no_photo')}</span>}
        <span className="grow">
          <b>
            <bdi>{selected.name}</bdi>
          </b>
          <small>
            <bdi dir="ltr">{digits(selected.asset_no)}</bdi>
          </small>
          <small>{categoryName(selected.category_id)}</small>
          <span className="st">
            <StatusIcon status={selected.status} />
            <span>{t(statusLabelKey(selected.status))}</span>
          </span>
        </span>
        <button type="button" className="btn ic" aria-label={t('action.close')} onClick={() => setSelectedId(null)}>
          <Icon name="ph-x" />
        </button>
      </div>
      <Link className="btn pri bk" to={`/assets/${selected.id}`} data-test="view-details">
        <span>{t('action.view_details')}</span>
      </Link>
    </div>
  );

  return (
    <div className="mp" ref={root} data-test="map-page">
      <aside className="mp-panel on-desk" aria-label={t('list.results')}>
        <div className="mp-pt">
          {searchBox('f')}
          {chipsRow}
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
        <AssetMap ref={map} assets={assets} selectedId={selectedId} layers={layers} lang={lang} label={t('interactive_map')} onSelect={setSelectedId} onBoundaries={setBoundariesOk} onBasemapFailed={() => setToast(t('msg.basemap_unavailable'))} />
      </div>

      <div className="mp-top on-phone">
        {searchBox()}
        {chipsRow}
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
        {!(selected && !legendOpen) && (
          <button type="button" className="mp-lgd" aria-label={t('map.legend')} aria-expanded={legendOpen} aria-controls="mp-legend" data-test="legend-button" onClick={() => setLegendOpen((v) => !v)}>
            <Icon name="ph-list-bullets" />
          </button>
        )}
      </div>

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

      <div className="mp-pop gl2 on-desk" hidden={!selected} data-hidden={selected ? undefined : 'true'}>
        {card}
      </div>

      <div className="mp-sheet gl2 on-phone" ref={sheet} hidden={layersOpen} data-test="sheet">
        <button type="button" className="mp-grab" aria-label={t('sheet.toggle')} aria-expanded={expanded} onClick={() => setExpanded((v) => !v)} />
        {selected ? (
          card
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
