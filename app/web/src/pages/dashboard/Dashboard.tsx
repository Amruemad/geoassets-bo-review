import { useMemo, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Icon } from '../../components/Icon';
import { formatDate } from '../../format';
import { AssetMap } from '../../map/AssetMap';
import { decodeMapPayload, type MapPayload } from '../../map/mapData';
import { useT } from '../../useT';
import { ErrorBanner, useLoad } from '../assets/common';
import { formatGregorianOnly, formatHijriOnly } from '../assets/dates';
import type { BoundaryOption } from '../assets/FilterFields';
import { StatusIcon, statusLabelKey } from '../assets/StatusShape';
import type { StatusCode } from '../assets/filterStore';
import { BarChart, ColumnChart, DonutChart, type DonutSlice } from './charts';
import { share } from './chartMath';
import './dashboard.css';

// GET /api/dashboard (US-032, D-080, CR-05): totals and figures only, deleted assets are never counted.
interface Named {
  id: number;
  name_ar: string;
  name_en: string;
}
interface DashboardData {
  total: number;
  by_status: Record<StatusCode, number>;
  categories: (Named & { count: number })[];
  by_municipality: (Named & { count: number })[];
  monthly: { month: string; count: number }[];
  added_30d: number;
  recent: { id: number; asset_no: string; name: string; category: Omit<Named, 'id'> & { id: number }; status: string; registered_at: string }[];
}

const STATUSES: StatusCode[] = ['good', 'maint', 'out'];
const COLOR: Record<StatusCode, string> = { good: 'var(--good)', maint: 'var(--maint)', out: 'var(--out)' };
const DAYS = 30;

// The first of the last 30 Riyadh days (today and the 29 before it), as the list's From filter takes it.
const sinceDay = (): string => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Riyadh' }).format(new Date(Date.now() - (DAYS - 1) * 86_400_000));

// Screen 08 (CR-05): panels in the style of an operations dashboard. Admin only: the shell shows the no-permission page to
// anyone else, and the server answers 403. Every figure is a link into the asset list with that filter in the hash (the
// list reads it on load).
export function Dashboard() {
  const { t, lang, n } = useT();
  // CR-07 (D-096): one or more municipalities for the whole dashboard, kept in the address (`?municipality=<id>,<id>`) so a
  // reload or a shared link keeps them. Every figure, the map and every drill-down link carry them.
  const [params, setParams] = useSearchParams();
  const rawMuni = params.get('municipality') ?? '';
  const chosen = useMemo(() => (/^\d{1,9}(,\d{1,9}){0,99}$/.test(rawMuni) ? [...new Set(rawMuni.split(',').map(Number))] : []), [rawMuni]);
  const scope = chosen.length === 0 ? '' : `municipality=${chosen.join(',')}`;
  const and = scope ? `&${scope}` : '';
  const [load, reload] = useLoad<DashboardData>(`/api/dashboard${scope ? `?${scope}` : ''}`);
  const [mapLoad] = useLoad<MapPayload>(`/api/assets/map${scope ? `?${scope}` : ''}`);
  const [munisLoad] = useLoad<{ boundaries: BoundaryOption[] }>('/api/boundaries?layer=municipality');
  const munis = munisLoad.state === 'ready' ? munisLoad.data.boundaries : [];
  const setChosen = (ids: number[]) => setParams(ids.length === 0 ? {} : { municipality: ids.join(',') }, { replace: true });
  const muniName = (id: number) => {
    const m = munis.find((x) => x.id === id);
    return m ? (lang === 'ar' ? m.name_ar : m.name_en) : n(id);
  };
  const mapAssets = useMemo(() => (mapLoad.state === 'ready' ? decodeMapPayload(mapLoad.data) : []), [mapLoad]);
  const name = (x: Named) => (lang === 'ar' ? x.name_ar : x.name_en);

  return (
    <>
      <div className="db-top">
        <h1 className="ttl">{t('dashboard')}</h1>
        <label className="fld db-scope">
          <span className="lb">{t('municipality')}</span>
          <select
            className="in"
            data-test="dash-municipality"
            disabled={munisLoad.state === 'error'}
            value=""
            onChange={(e) => e.target.value !== '' && setChosen([...chosen, Number(e.target.value)])}
          >
            <option value="">{chosen.length === 0 ? t('filter.all') : t('dash.add_municipality')}</option>
            {munis
              .filter((m) => !chosen.includes(m.id))
              .map((m) => (
                <option key={m.id} value={m.id}>
                  {lang === 'ar' ? m.name_ar : m.name_en}
                </option>
              ))}
          </select>
        </label>
      </div>
      {chosen.length > 0 && (
        <div className="db-tags" role="group" aria-label={t('municipality')} data-test="dash-municipality-tags">
          {chosen.map((id) => (
            <span key={id} className="tag" data-test="dash-municipality-tag">
              <bdi>{muniName(id)}</bdi>
              <button type="button" className="btn ic" aria-label={`${t('filter.remove')}: ${muniName(id)}`} onClick={() => setChosen(chosen.filter((v) => v !== id))}>
                <Icon name="ph-x" />
              </button>
            </span>
          ))}
          <button type="button" className="btn" data-test="dash-municipality-clear" onClick={() => setChosen([])}>
            <span>{t('action.clear_filters')}</span>
          </button>
        </div>
      )}
      {load.state === 'error' && <ErrorBanner onRetry={reload} />}
      {load.state === 'loading' && <Skeleton />}
      {load.state === 'ready' && (
        <div className="db">
          {load.data.total === 0 && (
            <div className="ban i db-zero" role="status" data-test="state-empty">
              <Icon name="ph-chart-bar" />
              <p>{t('dash.zero')}</p>
            </div>
          )}

          <div className="db-kpis">
            <Kpi cls="total" testId="kpi-total" to={`/assets#status=all${and}`} label={<span>{t('total_assets')}</span>} icon="ph-squares-four" value={n(load.data.total)} />
            {STATUSES.map((s) => (
              <Kpi
                key={s}
                cls={s}
                testId={`kpi-${s}`}
                to={`/assets#status=${s}${and}`}
                label={
                  <>
                    <StatusIcon status={s} />
                    <span>{t(statusLabelKey(s))}</span>
                  </>
                }
                value={n(load.data.by_status[s])}
                pct={share(load.data.by_status[s], load.data.total)}
              />
            ))}
            <Kpi
              cls="added"
              testId="kpi-added"
              to={`/assets#from=${sinceDay()}${and}`}
              label={<span>{t('dash.added_30d', { n: DAYS })}</span>}
              icon="ph-plus"
              value={n(load.data.added_30d)}
            />
          </div>

          <Panel cls="status" id="db-status" title={t('assets_by_status')} testId="chart-status">
            <DonutChart
              title={t('assets_by_status')}
              totalLabel={t('dash.total')}
              slices={STATUSES.map<DonutSlice>((s) => ({ key: s, label: t(statusLabelKey(s)), value: load.data.by_status[s], color: COLOR[s], status: s, to: `/assets#status=${s}${and}` }))}
            />
          </Panel>

          <Panel
            cls="map"
            id="db-map"
            title={t('dash.map')}
            testId="panel-map"
            action={
              <Link className="btn" to="/map" data-test="dash-map-open">
                <span>{t('dash.map_open')}</span>
                <Icon name="ph-caret-right" flip />
              </Link>
            }
          >
            <div className="db-mapbox">
              <AssetMap
                assets={mapAssets}
                selectedId={null}
                layers={{ province: false, municipality: false, sub_municipality: false, district: false }}
                lang={lang}
                label={t('dash.map')}
                fit
                onSelect={() => undefined}
                onBoundaries={() => undefined}
                onBasemapFailed={() => undefined}
              />
              <Link className="db-maplink" to="/map" aria-label={t('dash.map_open')} data-test="dash-map-link" />
            </div>
          </Panel>

          <Panel cls="monthly" id="db-monthly" title={t('dash.monthly')} testId="panel-monthly">
            <ColumnChart title={t('dash.monthly')} extra={and} columns={load.data.monthly.map((m) => ({ key: m.month, value: m.count }))} />
          </Panel>

          <Panel cls="recent" id="db-recent" title={t('dash.recent')} testId="panel-recent">
            {load.data.recent.length === 0 ? (
              <p className="db-none">{t('dash.no_recent')}</p>
            ) : (
              <ul className="rc">
                {load.data.recent.map((a) => (
                  <li key={a.id}>
                    <Link className="rc-r" to={`/assets/${a.id}`} data-test="recent-asset">
                      <span className="ic">
                        <StatusIcon status={a.status} />
                      </span>
                      <span className="tx">
                        <b>
                          <bdi>{a.name}</bdi>
                        </b>
                        <small>
                          <bdi dir="ltr">{lang === 'ar' ? a.asset_no.replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]!) : a.asset_no}</bdi>
                        </small>
                      </span>
                      {/* Gregorian, with the Hijri date as a second line so a phone shows it too (TASK-026 finding 11). */}
                      <time dateTime={a.registered_at} title={formatDate(a.registered_at, lang)}>
                        {formatGregorianOnly(a.registered_at, lang)}
                        <small data-test="recent-hijri">{formatHijriOnly(a.registered_at, lang)}</small>
                      </time>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel cls="category" id="db-category" title={t('assets_by_category')} testId="chart-category">
            <BarChart
              tone="a"
              rows={load.data.categories.map((c) => ({ key: c.id, label: <bdi>{name(c)}</bdi>, value: c.count, to: `/assets#category=${c.id}${and}`, testId: 'drill-category' }))}
            />
          </Panel>

          <Panel cls="muni" id="db-muni" title={t('dash.top_municipalities', { n: 10 })} testId="chart-municipality">
            {load.data.by_municipality.length === 0 ? (
              <p className="db-none">{t('dash.no_municipalities')}</p>
            ) : (
              <BarChart
                tone="b"
                rows={load.data.by_municipality.map((m) => ({ key: m.id, label: <bdi>{name(m)}</bdi>, value: m.count, to: `/assets#municipality=${m.id}`, testId: 'drill-municipality' }))}
              />
            )}
          </Panel>
        </div>
      )}
    </>
  );
}

function Panel({ cls, id, title, testId, action, children }: { cls: string; id: string; title: string; testId: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className={`db-card db-p ${cls}`} aria-labelledby={id} data-test={testId}>
      <header className="db-ph">
        <h2 id={id}>{title}</h2>
        {action}
      </header>
      <div className="db-pb">{children}</div>
    </section>
  );
}

function Kpi({ cls, testId, to, label, value, icon, pct }: { cls: string; testId: string; to: string; label: ReactNode; value: string; icon?: string; pct?: number }) {
  const { t, lang, n } = useT();
  return (
    <Link className={`db-card db-kpi ${cls}`} to={to} data-test={testId}>
      <span className="lab">
        {icon && <Icon name={icon} />}
        {label}
      </span>
      <span className="num">{cls === 'added' ? <bdi dir="ltr">{`+${value}`}</bdi> : value}</span>
      {pct !== undefined ? (
        <span className="sh">
          <svg viewBox="0 0 100 6" preserveAspectRatio="none" aria-hidden="true" focusable="false">
            <rect className="t" width="100" height="6" />
            <rect className="f" x={lang === 'ar' ? 100 - pct : 0} width={pct} height="6" />
          </svg>
          <span className="pc">{lang === 'ar' ? `${n(pct)}٪` : `${pct}%`}</span>
        </span>
      ) : (
        <span className="go">
          <span>{t('dash.view')}</span>
          <Icon name="ph-caret-right" flip />
        </span>
      )}
    </Link>
  );
}

function Skeleton() {
  const { t } = useT();
  return (
    <div className="db" aria-busy="true" aria-label={t('loading')} data-test="state-loading">
      <div className="db-kpis">
        {[0, 1, 2, 3, 4].map((i) => (
          <section key={i} className="db-card db-kpi">
            <span className="sk" style={{ width: '60%' }} />
            <span className="sk" style={{ height: 32, width: '40%' }} />
          </section>
        ))}
      </div>
      {['status', 'map', 'monthly', 'recent', 'category', 'muni'].map((c) => (
        <section key={c} className={`db-card db-p ${c}`}>
          <span className="sk" style={{ width: '35%' }} />
          <span className="sk" style={{ height: 120, borderRadius: 16 }} />
          <span className="sk" />
        </section>
      ))}
    </div>
  );
}
