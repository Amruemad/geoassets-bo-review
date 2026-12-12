import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { useAuth } from '../../auth';
import { Icon } from '../../components/Icon';
import { Toast } from '../../components/Toast';
import { formatDate } from '../../format';
import { canAddAsset } from '../../permissions';
import { useT } from '../../useT';
import { ErrorBanner, Pager, SkeletonRows, Thumb, catName, useLoad, type AssetPage, type AssetRow, type CategoryRef } from './common';
import { formatGregorianOnly, formatHijriOnly } from './dates';
import { FilterFields, type BoundaryOption } from './FilterFields';
import {
  STATUS_CODES,
  activeFilterCount,
  filtersToParams,
  readHashFilters,
  useFilters,
  type StatusCode,
} from './filterStore';
import { StatusShape, statusLabelKey } from './StatusShape';
import './assets.css';

// Screen 03 (US-018 to US-022). All roles; geofencing never limits what a user can see.
export function AssetList() {
  const { t, lang, n, digits } = useT();
  const { user } = useAuth();
  const location = useLocation();
  const { filters, set, clear } = useFilters();
  const [page, setPage] = useState(1);
  const [sheet, setSheet] = useState(false);
  const [datesOk, setDatesOk] = useState(true);
  const [toast, setToast] = useState(Boolean((location.state as { deleted?: boolean } | null)?.deleted));
  const [qText, setQText] = useState(filters.q);

  // Dashboard drill-down (D-080): the hash is read once, on load, and becomes the filters.
  useEffect(() => {
    const fromHash = readHashFilters(location.hash);
    if (fromHash) set({ statuses: [], categories: [], municipalities: [], from: '', to: '', ...fromHash });
  }, []); // run once on load: the hash is only a way in

  // Search text: the field keeps what was typed; the store (and the request) follows after a short pause.
  useEffect(() => {
    if (qText === filters.q) return;
    const id = window.setTimeout(() => set({ q: qText }), 250);
    return () => window.clearTimeout(id);
  }, [qText, filters.q, set]);
  useEffect(() => setQText(filters.q), [filters.q]);

  const query = useMemo(() => {
    const p = filtersToParams(filters);
    p.set('page', String(page));
    return `/api/assets?${p.toString()}`;
  }, [filters, page]);
  // Any filter change goes back to page 1.
  const filterKey = filtersToParams(filters).toString();
  const lastKey = useRef(filterKey);
  useEffect(() => {
    if (lastKey.current !== filterKey) {
      lastKey.current = filterKey;
      setPage(1);
    }
  }, [filterKey]);

  const [list, reload] = useLoad<AssetPage<AssetRow>>(query);
  const [cats] = useLoad<{ categories: (CategoryRef & { nearby_distance_m: number })[] }>('/api/categories');
  const [bstatus] = useLoad<{ loaded: boolean }>('/api/boundaries/status');
  const [districtsLoad] = useLoad<{ boundaries: BoundaryOption[] }>('/api/boundaries?layer=district');
  const [munisLoad] = useLoad<{ boundaries: BoundaryOption[] }>('/api/boundaries?layer=municipality');

  const categories = cats.state === 'ready' ? cats.data.categories : [];
  const districts = districtsLoad.state === 'ready' ? districtsLoad.data.boundaries : [];
  const municipalities = munisLoad.state === 'ready' ? munisLoad.data.boundaries : [];
  const boundariesOk = bstatus.state !== 'ready' ? bstatus.state === 'loading' : bstatus.data.loaded;

  const count = activeFilterCount(filters);
  const total = list.state === 'ready' ? list.data.total : 0;
  const canAdd = canAddAsset(user?.role);
  // Status chips take several statuses, as the map's filter panel does (TASK-029, QA point in HO-027); All clears them.
  const chip = (s: StatusCode | null) => (s === null ? filters.statuses.length === 0 : filters.statuses.includes(s));
  const pickStatus = (s: StatusCode) => set({ statuses: filters.statuses.includes(s) ? filters.statuses.filter((x) => x !== s) : [...filters.statuses, s] });
  const anyFilter = count > 0 || filters.q.trim() !== '';

  useEffect(() => {
    if (!sheet) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setSheet(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [sheet]);

  const tags: { key: string; label: React.ReactNode; remove: () => void }[] = [
    ...filters.statuses.map((s) => ({
      key: `s-${s}`,
      label: <StatusShape status={s} />,
      remove: () => set({ statuses: filters.statuses.filter((v) => v !== s) }),
    })),
    ...filters.categories.map((id) => {
      const c = categories.find((x) => x.id === id);
      return { key: `c-${id}`, label: <span>{c ? catName(c, lang) : n(id)}</span>, remove: () => set({ categories: filters.categories.filter((v) => v !== id) }) };
    }),
    ...filters.districts.map((id) => ({ key: `d-${id}`, label: <span>{nameOf(districts, id, lang)}</span>, remove: () => set({ districts: [] }) })),
    ...filters.municipalities.map((id) => ({ key: `m-${id}`, label: <span>{nameOf(municipalities, id, lang)}</span>, remove: () => set({ municipalities: filters.municipalities.filter((v) => v !== id) }) })),
    ...(filters.from || filters.to
      ? [{ key: 'dates', label: <span>{[filters.from, filters.to].filter(Boolean).map((d) => formatGregorianOnly(`${d}T12:00:00+03:00`, lang)).join(' – ')}</span>, remove: () => set({ from: '', to: '' }) }]
      : []),
  ];

  const fields = (onValid?: (v: boolean) => void) => (
    <FilterFields filters={filters} set={set} categories={categories} districts={districts} municipalities={municipalities} boundariesOk={boundariesOk} onValid={onValid} />
  );
  const stable = useCallback((v: boolean) => setDatesOk(v), []);

  return (
    <div className="al-wrap" data-test="asset-list-page">
      <aside className="al-panel on-desk" aria-labelledby="fp" data-test="filter-panel">
        <h2 id="fp">{t('filter')}</h2>
        {fields()}
        <button type="button" className="btn sec bk" data-test="clear-filters" onClick={clear}>
          <span>{t('action.clear_filters')}</span>
        </button>
      </aside>

      <div className="al-res">
        <h1 className="ttl on-desk">{t('nav.assets')}</h1>
        <div className="al-tools">
          <label className="sbox" data-test="search">
            <Icon name="ph-magnifying-glass" />
            <input
              type="search"
              inputMode="search"
              placeholder={t('search.placeholder')}
              aria-label={t('search')}
              value={qText}
              onChange={(e) => setQText(e.target.value)}
            />
            <button type="button" className="btn ic fb on-phone" aria-haspopup="dialog" aria-label={t('filter')} data-test="filter-button" onClick={() => setSheet(true)}>
              <Icon name="ph-funnel" />
              {count > 0 && <span className="badge">{n(count)}</span>}
            </button>
          </label>
        </div>

        <div className="chips" role="group" aria-label={t('asset.status')} data-test="chips">
          <button type="button" className="chip" aria-pressed={chip(null)} onClick={() => set({ statuses: [] })}>
            <span>{t('filter.all')}</span>
          </button>
          {STATUS_CODES.map((s) => (
            <button key={s} type="button" className="chip" aria-pressed={chip(s)} onClick={() => pickStatus(s)}>
              <span>{t(statusLabelKey(s))}</span>
            </button>
          ))}
        </div>

        <div className="al-arow">
          {canAdd && (
            <Link className="btn pri on-phone" to="/assets/new" data-test="add-asset">
              <Icon name="ph-plus" />
              <span>{t('action.add_asset')}</span>
            </Link>
          )}
          <p className="count" role="status" data-test="result-count">
            {list.state === 'loading' ? t('loading') : list.state === 'ready' ? t('list.count', { n: total }) : ''}
          </p>
        </div>

        {tags.length > 0 && (
          <div className="al-tags">
            {tags.map((tag) => (
              <span key={tag.key} className="tag" data-test="tag">
                {tag.label}
                <button type="button" className="btn ic" aria-label={t('filter.remove')} onClick={tag.remove}>
                  <Icon name="ph-x" />
                </button>
              </span>
            ))}
            <button type="button" className="btn" onClick={clear}>
              <span>{t('action.clear_filters')}</span>
            </button>
          </div>
        )}

        {list.state === 'loading' && <SkeletonRows />}
        {list.state === 'error' && (
          <div className="al-msg err">
            <ErrorBanner onRetry={reload} />
          </div>
        )}
        {list.state === 'ready' && list.data.assets.length === 0 && (
          <div className="al-msg" role="status" data-test="empty">
            <Icon name={anyFilter ? 'ph-magnifying-glass' : 'ph-map-pin'} className="big" />
            <p data-test="state-empty">{t('msg.no_assets')}</p>
            {anyFilter ? (
              <button type="button" className="btn sec" onClick={clear}>
                <span>{t('action.clear_filters')}</span>
              </button>
            ) : (
              canAdd && (
                <div className="acts">
                  <Link className="btn pri" to="/assets/new">
                    <Icon name="ph-plus" />
                    <span>{t('action.add_asset')}</span>
                  </Link>
                  <Link className="btn sec" to="/import">
                    <Icon name="ph-upload-simple" />
                    <span>{t('import_csv')}</span>
                  </Link>
                </div>
              )
            )}
          </div>
        )}
        {list.state === 'ready' && list.data.assets.length > 0 && (
          <>
            <ul className="al-rows on-phone" data-test="asset-list">
              {list.data.assets.map((a) => (
                <li key={a.id}>
                  <Link className="al-row" to={`/assets/${a.id}`} data-test="asset-row">
                    <Thumb has={a.has_photo} />
                    <span className="rt">
                      <span className="l1">
                        <b>
                          <bdi>{a.name}</bdi>
                        </b>
                        <span className="no">
                          <bdi dir="ltr">{digits(a.asset_no)}</bdi>
                        </span>
                      </span>
                      <span className="l2">
                        <StatusShape status={a.status} />
                        <span>{catName(a.category, lang)}</span>
                      </span>
                      <span className="l3">{formatDate(a.registered_at, lang)}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <div className="al-tw on-desk">
              <table className="al-tbl" data-test="asset-table">
                <thead>
                  <tr>
                    <th>
                      <span className="sr">{t('asset.photos')}</span>
                    </th>
                    <th>{t('asset.number')}</th>
                    <th>{t('asset.name')}</th>
                    <th>{t('asset.category')}</th>
                    <th>{t('asset.status')}</th>
                    <th>{t('asset.registered_at')}</th>
                  </tr>
                </thead>
                <tbody>
                  {list.data.assets.map((a) => (
                    <tr key={a.id} data-test="asset-row">
                      <td>
                        <Thumb has={a.has_photo} />
                      </td>
                      <td>
                        <Link to={`/assets/${a.id}`}>
                          <bdi dir="ltr">{digits(a.asset_no)}</bdi>
                        </Link>
                      </td>
                      <td>
                        <Link to={`/assets/${a.id}`}>
                          <bdi>{a.name}</bdi>
                        </Link>
                      </td>
                      <td>{catName(a.category, lang)}</td>
                      <td>
                        <StatusShape status={a.status} />
                      </td>
                      <td>
                        <DateCell value={a.registered_at} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pager page={list.data.page} pageSize={list.data.page_size} total={list.data.total} onPage={setPage} />
          </>
        )}
      </div>

      {sheet && (
        <div className="scrim on-phone">
          <div className="sheet al-sheet" role="dialog" aria-modal="true" aria-labelledby="fh" data-test="filter-sheet">
            <div className="sh">
              <h2 id="fh">{t('filter')}</h2>
              <button type="button" className="btn ic" aria-label={t('action.close')} onClick={() => setSheet(false)}>
                <Icon name="ph-x" />
              </button>
            </div>
            <div className="sb">{fields(stable)}</div>
            <div className="sf">
              <button type="button" className="btn pri" disabled={!datesOk} data-test="apply-filters" onClick={() => setSheet(false)}>
                <span>{datesOk && list.state === 'ready' ? t('filter.show', { n: total }) : t('filter.show_plain')}</span>
              </button>
              <button type="button" className="btn sec" data-test="clear-filters" onClick={clear}>
                <span>{t('action.clear_filters')}</span>
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <Toast text={t('msg.asset_deleted')} onDone={() => setToast(false)} />}
    </div>
  );
}

const nameOf = (list: BoundaryOption[], id: number, lang: 'ar' | 'en'): string => {
  const b = list.find((x) => x.id === id);
  return b ? (lang === 'ar' ? b.name_ar : b.name_en) : String(id);
};

// Desktop date cell: the Gregorian date, with the Hijri date in the tooltip and under it on tap (US-048 AC4).
function DateCell({ value }: { value: string }) {
  const { lang } = useT();
  const [open, setOpen] = useState(false);
  const hijri = formatHijriOnly(value, lang);
  return (
    <button type="button" className={`dt${open ? ' open' : ''}`} title={hijri} data-hijri={hijri} onClick={() => setOpen((v) => !v)}>
      {formatGregorianOnly(value, lang)}
    </button>
  );
}
