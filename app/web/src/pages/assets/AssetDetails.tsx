import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { useAuth } from '../../auth';
import { Icon } from '../../components/Icon';
import { StaticMap } from '../../map/StaticMap';
import { useFormChrome } from '../../components/Shell';
import { districtNames } from '../../districts';
import { Toast } from '../../components/Toast';
import { useT } from '../../useT';
import { Coordinates, ErrorBanner, catName, useLoad, type AssetDetails as Asset } from './common';
import { formatDateTime } from './dates';
import { DeleteDialog, RestoreDialog } from './dialogs';
import type { StatusCode } from './filterStore';
import { StatusShape } from './StatusShape';
import './assets.css';

type Dialogs = 'none' | 'delete' | 'restore';

// Screen 04 (US-023, US-015, US-045, US-039 AC4, US-043). What each role sees is decided by the server's
// answer (`can_edit`, a deleted asset is 404 for anyone but an admin) and by the role.
export function AssetDetails() {
  const { id = '' } = useParams();
  const { t, lang, digits } = useT();
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [load, reload] = useLoad<{ asset: Asset }>(`/api/assets/${encodeURIComponent(id)}`);
  const [dialog, setDialog] = useState<Dialogs>('none');
  const [viewer, setViewer] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>((location.state as { saved?: boolean } | null)?.saved ? 'msg.asset_saved' : null);
  useFormChrome('/assets');

  useEffect(() => {
    if (viewer === null) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setViewer(null);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [viewer]);

  if (load.state === 'loading') {
    return (
      <div className="ad-body" aria-busy="true" aria-label={t('loading')} data-test="state-loading">
        <div className="ad-card">
          <span className="sk" style={{ height: 200, borderRadius: 16 }} />
          <span className="sk" style={{ width: '60%', height: 20, marginBlockStart: 16 }} />
          <span className="sk" style={{ width: '40%', marginBlockStart: 8 }} />
          <span className="sk" style={{ marginBlockStart: 16 }} />
        </div>
      </div>
    );
  }
  if (load.state === 'error' && load.status !== 404) return <ErrorBanner onRetry={reload} />;
  if (load.state === 'error') {
    return (
      <div className="al-msg ad-nf" role="alert" data-test="not-found">
        <Icon name="ph-magnifying-glass" className="big" />
        <p data-test="state-error">{t('asset.not_found')}</p>
        <Link className="btn pri" to="/assets">
          <span>{t('nav.back_assets')}</span>
        </Link>
      </div>
    );
  }

  const a = load.data.asset;
  const isAdmin = user?.role === 'admin';
  const canEdit = a.can_edit && !a.deleted;
  const outside = user?.role === 'data_entry' && !a.can_edit && !a.deleted;
  const photo = viewer !== null ? a.photos[viewer] : undefined;

  const actions = (
    <>
      {canEdit && (
        <Link className="btn pri" to={`/assets/${a.id}/edit`} data-test="edit">
          <Icon name="ph-pencil-simple" />
          <span>{t('action.edit')}</span>
        </Link>
      )}
      {isAdmin && a.deleted && (
        <button type="button" className="btn pri" data-test="restore" onClick={() => setDialog('restore')}>
          <Icon name="ph-arrow-counter-clockwise" />
          <span>{t('action.restore')}</span>
        </button>
      )}
      {isAdmin && (
        <Link className="btn sec" to={`/assets/${a.id}/history`} data-test="history">
          <Icon name="ph-clock-counter-clockwise" />
          <span>{t('action.history')}</span>
        </Link>
      )}
      {isAdmin && !a.deleted && (
        <button type="button" className="btn ad-del" data-test="delete" aria-label={t('action.delete')} onClick={() => setDialog('delete')}>
          <Icon name="ph-trash" />
          <span className="on-desk">{t('action.delete')}</span>
        </button>
      )}
    </>
  );
  const hasActions = canEdit || isAdmin;

  return (
    <div className={`ad${hasActions ? ' has-acts' : ''}`}>
      <div className="ad-trow on-desk">
        <Link className="btn" to="/assets" data-test="back">
          <Icon name="ph-caret-left" flip />
          <span>{t('nav.assets')}</span>
        </Link>
        <span className="sp" />
        <div className="grp">{actions}</div>
      </div>

      <div className="ad-body">
        {a.deleted && isAdmin && (
          <div className="ad-full">
            <div className="ban i" role="status" data-test="deleted-banner">
              <Icon name="ph-trash" />
              <p>
                <b>{t('asset.deleted')}</b>{' '}
                {a.deleted_by && a.deleted_at ? `${t('asset.deleted_by_on', { who: a.deleted_by.full_name })} ${formatDateTime(a.deleted_at, lang)}` : ''}
              </p>
            </div>
          </div>
        )}
        {outside && (
          <div className="ad-full">
            <div className="ban i" role="status" data-test="outside-districts">
              <Icon name="ph-info" />
              <p>{user?.districts?.length ? t('asset.outside_my_districts_named', { districts: districtNames(user.districts, lang) }) : t('asset.outside_my_districts')}</p>
            </div>
          </div>
        )}

        <section className="ad-card" aria-label={t('asset.photos')}>
          {a.photos.length > 0 ? (
            <div className="gal">
              <button type="button" className="hero" aria-label={t('photo.open', { n: 1 })} data-test="photo" onClick={() => setViewer(0)}>
                <img src={a.photos[0]!.url} alt="" />
              </button>
              <div className="thumbs">
                {a.photos.map((p, i) => (
                  <button key={p.id} type="button" className="pt" aria-label={t('photo.open', { n: i + 1 })} onClick={() => setViewer(i)}>
                    <img src={p.url} alt="" />
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="nophoto" data-test="no-photo">
              <Icon name="ph-image" className="big" />
              <span>{t('import.no_photo')}</span>
            </div>
          )}
        </section>

        <section className="ad-card" data-test="details">
          <h1 className="ttl2">
            <bdi>{a.name}</bdi>
          </h1>
          <div className="meta">
            <StatusShape status={a.status} />
            <span>{catName(a.category, lang)}</span>
            <span className="no">
              <bdi dir="ltr" data-test="asset-no">{digits(a.asset_no)}</bdi>
            </span>
          </div>
          <dl>
            <div>
              <dt>{t('coordinates')}</dt>
              <dd>
                <Coordinates values={[a.latitude, a.longitude]} testId="coordinates" />
                <StaticMap lat={a.latitude} lng={a.longitude} status={a.status as StatusCode} lang={lang} />
              </dd>
            </div>
            <div>
              <dt>{t('asset.notes')}</dt>
              <dd data-test="notes">{a.notes ? <bdi dir="auto">{a.notes}</bdi> : '—'}</dd>
            </div>
            <div>
              <dt>{t('asset.registered_at')}</dt>
              <dd>{formatDateTime(a.registered_at, lang)}</dd>
            </div>
            <div>
              <dt>{t('asset.created_by')}</dt>
              <dd>
                <bdi>{a.created_by.full_name}</bdi>
              </dd>
            </div>
            <div>
              <dt>{t('asset.last_edited_by')}</dt>
              <dd data-test={a.updated_by ? undefined : 'last-edited-empty'}>{a.updated_by ? <bdi>{a.updated_by.full_name}</bdi> : '—'}</dd>
            </div>
            <div>
              <dt>{t('asset.last_edited_at')}</dt>
              <dd data-test={a.updated_at ? undefined : 'last-edited-empty'}>{a.updated_at ? formatDateTime(a.updated_at, lang) : '—'}</dd>
            </div>
          </dl>
        </section>
      </div>

      {hasActions && (
        <div className="ad-acts on-phone" data-test="actions">
          {actions}
        </div>
      )}

      {photo && viewer !== null && (
        <div className="viewer" role="dialog" aria-modal="true" aria-label={t('asset.photos')} data-test="photo-viewer">
          <div className="vh">
            <span>{t('photo.count', { i: viewer + 1, n: a.photos.length })}</span>
            <button type="button" className="btn ic" autoFocus aria-label={t('action.close')} onClick={() => setViewer(null)}>
              <Icon name="ph-x" />
            </button>
          </div>
          <div className="img">
            <img src={photo.url} alt={t('photo.open', { n: viewer + 1 })} />
          </div>
          <div className="vf">
            <button type="button" className="btn ic" aria-label={t('action.prev')} disabled={viewer === 0} onClick={() => setViewer(viewer - 1)}>
              <Icon name="ph-caret-left" flip />
            </button>
            <button type="button" className="btn ic" aria-label={t('action.next')} disabled={viewer >= a.photos.length - 1} onClick={() => setViewer(viewer + 1)}>
              <Icon name="ph-caret-right" flip />
            </button>
          </div>
        </div>
      )}

      {dialog === 'delete' && (
        <DeleteDialog
          asset={a}
          onCancel={() => setDialog('none')}
          onDone={() => navigate('/assets', { replace: true, state: { deleted: true } })}
        />
      )}
      {dialog === 'restore' && (
        <RestoreDialog
          asset={a}
          onCancel={() => setDialog('none')}
          onDone={() => {
            setDialog('none');
            setToast('msg.asset_restored');
            reload();
          }}
        />
      )}
      {toast && <Toast text={t(toast)} onDone={() => setToast(null)} />}
    </div>
  );
}
