import { Link } from 'react-router';
import { Icon } from '../../components/Icon';
import { useT } from '../../useT';
import { ErrorBanner, useLoad } from '../assets/common';
import { StatusIcon, statusLabelKey } from '../assets/StatusShape';
import type { StatusCode } from '../assets/filterStore';
import './dashboard.css';

// GET /api/dashboard (US-032, D-080): totals only, deleted assets are never counted.
interface DashboardData {
  total: number;
  by_status: Record<StatusCode, number>;
  categories: { id: number; name_ar: string; name_en: string; count: number }[];
}

const STATUSES: StatusCode[] = ['good', 'maint', 'out'];
const SEGMENT: Record<StatusCode, string> = { good: 'g', maint: 'm', out: 'o' };
const share = (n: number, total: number): number => (total > 0 ? Math.round((n / total) * 100) : 0);

// Screen 08. Admin only: the shell shows the no-permission page to anyone else, and the server answers 403.
// Every number is a link into the asset list with that filter in the hash (the list reads it on load).
export function Dashboard() {
  const { t, lang, n } = useT();
  const [load, reload] = useLoad<DashboardData>('/api/dashboard');
  const pct = (value: number) => (lang === 'ar' ? `${n(value)}٪` : `${value}%`);

  return (
    <>
      <h1 className="ttl">{t('dashboard')}</h1>
      {load.state === 'error' && <ErrorBanner onRetry={reload} />}
      {load.state === 'loading' && <Skeleton />}
      {load.state === 'ready' && (
        <div className="db-grid">
          {load.data.total === 0 && (
            <div className="ban i" role="status" data-test="state-empty">
              <Icon name="ph-chart-bar" />
              <p>{t('dash.zero')}</p>
            </div>
          )}

          <div className="db-kpis">
            <Kpi testId="kpi-total" to="/assets#status=all" label={<span>{t('total_assets')}</span>} value={n(load.data.total)} />
            {STATUSES.map((s) => (
              <Kpi
                key={s}
                testId={`kpi-${s}`}
                to={`/assets#status=${s}`}
                label={
                  <>
                    <StatusIcon status={s} />
                    <span>{t(statusLabelKey(s))}</span>
                  </>
                }
                value={n(load.data.by_status[s])}
              />
            ))}
          </div>

          <section className="db-card" aria-labelledby="db-t2" data-test="chart-status">
            <h2 id="db-t2">{t('assets_by_status')}</h2>
            <div className="db-stk" role="img" aria-label={t('dash.share')}>
              {STATUSES.filter((s) => load.data.by_status[s] > 0).map((s) => (
                <span key={s} className={`db-sgm ${SEGMENT[s]}`} style={{ flexGrow: load.data.by_status[s] }}>
                  <StatusIcon status={s} />
                </span>
              ))}
            </div>
            <ul className="db-leg">
              {STATUSES.map((s) => (
                <li key={s}>
                  <span className="st">
                    <StatusIcon status={s} />
                    <span>{t(statusLabelKey(s))}</span>
                  </span>
                  <span className="pc">{pct(share(load.data.by_status[s], load.data.total))}</span>
                  <span className="vl">{n(load.data.by_status[s])}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="db-card" aria-labelledby="db-t3" data-test="chart-category">
            <h2 id="db-t3">{t('assets_by_category')}</h2>
            <ul className="db-bl">
              {load.data.categories.map((c, i) => (
                <li key={c.id}>
                  <Link className="db-br" to={`/assets#category=${c.id}`} data-test="drill-category">
                    <span className="tp">
                      <span className="nm">
                        <bdi>{lang === 'ar' ? c.name_ar : c.name_en}</bdi>
                      </span>
                      <span className="vl">{n(c.count)}</span>
                    </span>
                    <Icon name="ph-caret-right" flip />
                    <span className="trk">
                      <span className={`db-fl p${(i % 4) + 1}`} style={{ inlineSize: `${share(c.count, load.data.total)}%` }} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </>
  );
}

function Kpi({ testId, to, label, value }: { testId: string; to: string; label: React.ReactNode; value: string }) {
  const { t } = useT();
  return (
    <Link className="db-card db-kpi" to={to} data-test={testId}>
      <span className="lab">{label}</span>
      <span className="num">{value}</span>
      <span className="go">
        <span>{t('dash.view')}</span>
        <Icon name="ph-caret-right" flip />
      </span>
    </Link>
  );
}

function Skeleton() {
  const { t } = useT();
  return (
    <div className="db-grid" aria-busy="true" aria-label={t('loading')} data-test="state-loading">
      <div className="db-kpis">
        {[0, 1, 2, 3].map((i) => (
          <section key={i} className="db-card">
            <span className="sk" style={{ width: '60%' }} />
            <span className="sk" style={{ height: 32, width: '40%' }} />
          </section>
        ))}
      </div>
      <section className="db-card">
        <span className="sk" style={{ width: '35%' }} />
        <span className="sk" style={{ height: 32, borderRadius: 16 }} />
        <span className="sk" />
        <span className="sk" />
      </section>
      <section className="db-card">
        <span className="sk" style={{ width: '40%' }} />
        <span className="sk" />
        <span className="sk" />
        <span className="sk" />
      </section>
    </div>
  );
}
