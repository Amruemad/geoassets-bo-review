import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Icon } from '../../components/Icon';
import { useT } from '../../useT';
import { ErrorBanner, useLoad } from '../assets/common';
import { StatusIcon, statusLabelKey } from '../assets/StatusShape';
import type { StatusCode } from '../assets/filterStore';
import { BarChart, DonutChart, type DonutSlice } from './charts';
import { share } from './chartMath';
import './dashboard.css';

// GET /api/dashboard (US-032, V2-T7, feature F6): total, status counts, and category counts (active assets only).
interface Named {
  id: number;
  name_ar: string;
  name_en: string;
}
interface DashboardData {
  total: number;
  by_status: Record<StatusCode, number>;
  categories: (Named & { count: number })[];
}

const STATUSES: StatusCode[] = ['good', 'maint', 'out'];
const COLOR: Record<StatusCode, string> = { good: 'var(--good)', maint: 'var(--maint)', out: 'var(--out)' };

// Screen 08 (V2-T7): accessible to both admin and viewer. Shows total, status donut, and category bars only.
export function Dashboard() {
  const { t, lang, n } = useT();
  const [load, reload] = useLoad<DashboardData>('/api/dashboard');
  const name = (x: Named) => (lang === 'ar' ? x.name_ar : x.name_en);

  return (
    <>
      <div className="db-top">
        <h1 className="ttl">{t('dashboard')}</h1>
      </div>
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
            <Kpi cls="total" testId="kpi-total" to="/assets#status=all" label={<span>{t('total_assets')}</span>} icon="ph-squares-four" value={n(load.data.total)} />
            {STATUSES.map((s) => (
              <Kpi
                key={s}
                cls={s}
                testId={`kpi-${s}`}
                to={`/assets#status=${s}`}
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
          </div>

          <Panel cls="status" id="db-status" title={t('assets_by_status')} testId="chart-status">
            <DonutChart
              title={t('assets_by_status')}
              totalLabel={t('dash.total')}
              slices={STATUSES.map<DonutSlice>((s) => ({ key: s, label: t(statusLabelKey(s)), value: load.data.by_status[s], color: COLOR[s], status: s, to: `/assets#status=${s}` }))}
            />
          </Panel>

          <Panel cls="category" id="db-category" title={t('assets_by_category')} testId="chart-category">
            <BarChart
              tone="a"
              rows={load.data.categories.map((c) => ({ key: c.id, label: <bdi>{name(c)}</bdi>, value: c.count, to: `/assets#category=${c.id}`, testId: 'drill-category' }))}
            />
          </Panel>
        </div>
      )}
    </>
  );
}

function Panel({ cls, id, title, testId, children }: { cls: string; id: string; title: string; testId: string; children: ReactNode }) {
  return (
    <section className={`db-card db-p ${cls}`} aria-labelledby={id} data-test={testId}>
      <header className="db-ph">
        <h2 id={id}>{title}</h2>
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
      <span className="num">{value}</span>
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
        {[0, 1, 2, 3].map((i) => (
          <section key={i} className="db-card db-kpi">
            <span className="sk" style={{ width: '60%' }} />
            <span className="sk" style={{ height: 32, width: '40%' }} />
          </section>
        ))}
      </div>
      {['status', 'category'].map((c) => (
        <section key={c} className={`db-card db-p ${c}`}>
          <span className="sk" style={{ width: '35%' }} />
          <span className="sk" style={{ height: 120, borderRadius: 16 }} />
          <span className="sk" />
        </section>
      ))}
    </div>
  );
}
