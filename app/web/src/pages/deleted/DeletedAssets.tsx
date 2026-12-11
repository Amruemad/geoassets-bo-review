import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { Icon } from '../../components/Icon';
import { Toast } from '../../components/Toast';
import { useT } from '../../useT';
import { ErrorBanner, Pager, SkeletonRows, catName, useLoad, type AssetPage, type CategoryRef, type Person } from '../assets/common';
import { formatDateTime } from '../assets/dates';
import { RestoreDialog } from '../assets/dialogs';
import { StatusShape } from '../assets/StatusShape';
import '../assets/assets.css';

interface DeletedRow {
  id: number;
  asset_no: string;
  name: string;
  category: CategoryRef;
  status: string;
  deleted_at: string;
  deleted_by: Person;
}

// Screen 11 (US-044, US-045). Admin only; the route guard and the server both check it (D-029).
export function DeletedAssets() {
  const { t, lang, digits } = useT();
  const [qText, setQText] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [restoring, setRestoring] = useState<DeletedRow | null>(null);
  const [toast, setToast] = useState(false);

  useEffect(() => {
    if (qText === q) return;
    const id = window.setTimeout(() => {
      setQ(qText);
      setPage(1);
    }, 250);
    return () => window.clearTimeout(id);
  }, [qText, q]);

  const path = useMemo(() => {
    const p = new URLSearchParams();
    if (q.trim()) p.set('q', q.trim());
    p.set('page', String(page));
    return `/api/assets/deleted?${p.toString()}`;
  }, [q, page]);
  const [load, reload] = useLoad<AssetPage<DeletedRow>>(path);
  const rows = load.state === 'ready' ? load.data.assets : [];

  const restoreButton = (a: DeletedRow) => (
    <button type="button" className="btn sec rest" data-test="restore" onClick={() => setRestoring(a)}>
      <Icon name="ph-arrow-counter-clockwise" />
      <span>{t('action.restore')}</span>
    </button>
  );

  return (
    <div className="dl">
      <h1 className="ttl">{t('deleted_assets')}</h1>
      <div className="dl-top">
        <label className="sbox" data-test="search">
          <Icon name="ph-magnifying-glass" />
          <input type="search" inputMode="search" placeholder={t('search.placeholder')} aria-label={t('search')} value={qText} onChange={(e) => setQText(e.target.value)} />
        </label>
        {load.state === 'ready' && (
          <p className="count" role="status" data-test="result-count">
            {t('list.count', { n: load.data.total })}
          </p>
        )}
      </div>

      {load.state === 'loading' && <SkeletonRows />}
      {load.state === 'error' && <ErrorBanner onRetry={reload} />}
      {load.state === 'ready' && rows.length === 0 && (
        <div className="empty" role="status" data-test="empty">
          <Icon name={q.trim() ? 'ph-magnifying-glass' : 'ph-trash'} />
          <p data-test="state-empty">{t(q.trim() ? 'msg.no_assets' : 'msg.no_deleted_assets')}</p>
        </div>
      )}
      {load.state === 'ready' && rows.length > 0 && (
        <>
          <ul className="dl-rows on-phone">
            {rows.map((a) => (
              <li key={a.id} className="dl-row" data-test="deleted-row">
                <span className="grow">
                  <b>
                    <Link to={`/assets/${a.id}`}>
                      <bdi>{a.name}</bdi>
                    </Link>
                  </b>
                  <StatusShape status={a.status} />
                  <span className="meta">
                    <bdi dir="ltr">{digits(a.asset_no)}</bdi>
                    <span>{catName(a.category, lang)}</span>
                  </span>
                </span>
                <span className="del">
                  <Icon name="ph-trash" />
                  <span>
                    {t('deleted.by_on', { name: a.deleted_by.full_name })} {formatDateTime(a.deleted_at, lang)}
                  </span>
                </span>
                <span className="acts">{restoreButton(a)}</span>
              </li>
            ))}
          </ul>
          <div className="al-tw on-desk">
            <table className="al-tbl">
              <thead>
                <tr>
                  <th>{t('asset.number')}</th>
                  <th>{t('asset.name')}</th>
                  <th>{t('asset.category')}</th>
                  <th>{t('asset.status')}</th>
                  <th>{t('deleted.by')}</th>
                  <th>{t('deleted.on')}</th>
                  <th>{t('action.restore')}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((a) => (
                  <tr key={a.id} data-test="deleted-row">
                    <td>
                      <Link to={`/assets/${a.id}`}>
                        <bdi dir="ltr">{digits(a.asset_no)}</bdi>
                      </Link>
                    </td>
                    <td>
                      <bdi>{a.name}</bdi>
                    </td>
                    <td>{catName(a.category, lang)}</td>
                    <td>
                      <StatusShape status={a.status} />
                    </td>
                    <td>
                      <bdi>{a.deleted_by.full_name}</bdi>
                    </td>
                    <td>{formatDateTime(a.deleted_at, lang)}</td>
                    <td>{restoreButton(a)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pager page={load.data.page} pageSize={load.data.page_size} total={load.data.total} onPage={setPage} />
        </>
      )}

      {restoring && (
        <RestoreDialog
          asset={restoring}
          onCancel={() => setRestoring(null)}
          onDone={() => {
            setRestoring(null);
            setToast(true);
            // the last row of a later page is gone: step back a page instead of showing an empty one
            if (rows.length === 1 && page > 1) setPage(page - 1);
            else reload();
          }}
        />
      )}
      {toast && <Toast text={t('msg.asset_restored')} onDone={() => setToast(false)} />}
    </div>
  );
}
