import type { ReactNode } from 'react';
import { Link, useParams } from 'react-router';
import { Icon } from '../../components/Icon';
import { useFormChrome } from '../../components/Shell';
import { useT } from '../../useT';
import { Coordinates, ErrorBanner, catName, useLoad, type AssetDetails, type CategoryRef, type Person } from '../assets/common';
import { formatDateTime } from '../assets/dates';
import { StatusShape } from '../assets/StatusShape';
import '../assets/assets.css';

interface Change {
  old?: unknown;
  new?: unknown;
}
export interface HistoryEntry {
  id: number;
  at: string;
  action: 'create' | 'edit' | 'status' | 'delete' | 'restore' | 'import';
  user: Person;
  changes: Record<string, Change | string[] | undefined>;
  nearby_confirmed: string[] | null;
}

const TILE: Record<string, string> = { create: 'ph-plus', import: 'ph-upload-simple', edit: 'ph-pencil-simple', status: 'ph-pencil-simple', delete: 'ph-trash', restore: 'ph-arrow-counter-clockwise' };
const TITLE: Record<string, string> = { create: 'hist.created', import: 'hist.created_import', edit: 'hist.edited', status: 'hist.edited', delete: 'hist.deleted', restore: 'hist.restored' };

// Screen 12 (US-043, US-042 what an entry shows). Admin only (D-028). The server only ever appends to the
// history, and this page only reads it.
export function ChangeHistory() {
  const { id = '' } = useParams();
  const { t, lang, digits } = useT();
  useFormChrome(`/assets/${id}`);
  const [asset] = useLoad<{ asset: AssetDetails }>(`/api/assets/${encodeURIComponent(id)}`);
  const numericId = asset.state === 'ready' ? asset.data.asset.id : null;
  const [history, reload] = useLoad<{ history: HistoryEntry[] }>(numericId === null ? null : `/api/assets/${numericId}/history`);

  const value = (field: string, v: unknown): ReactNode => {
    if (v === null || v === undefined || v === '') return '—';
    if (field === 'status') return <StatusShape status={String(v)} />;
    if (field === 'category_id') return typeof v === 'object' && 'name_ar' in (v as object) ? catName(v as CategoryRef, lang) : '—';
    return <bdi dir="auto">{String(v)}</bdi>;
  };
  const place = (c: Record<string, Change | string[] | undefined>, side: 'old' | 'new'): number[] =>
    [(c.latitude as Change | undefined)?.[side], (c.longitude as Change | undefined)?.[side]].filter((v): v is number => typeof v === 'number');

  const pair = (key: string, label: string, before: ReactNode, after: ReactNode) => (
    <li key={key} className="fr d3">
      <span className="f">{label}</span>
      <span className="pair">
        <span className="cell old">
          <span className="cl">{t('hist.before')}</span>
          <span className="v">{before}</span>
        </span>
        <span className="cell new">
          <span className="cl">{t('hist.after')}</span>
          <span className="v">{after}</span>
        </span>
      </span>
    </li>
  );
  const single = (key: string, label: string, v: ReactNode) => (
    <li key={key} className="fr one">
      <span className="f">{label}</span>
      <span>{v}</span>
    </li>
  );

  const body = (e: HistoryEntry): ReactNode => {
    const c = e.changes;
    if (e.action === 'delete' || e.action === 'restore') return null;
    if (e.action === 'create' || e.action === 'import') {
      const added = (c.photos_added as string[] | undefined) ?? [];
      return (
        <ul className="chg">
          {single('name', t('asset.name'), value('name', (c.name as Change | undefined)?.new))}
          {single('category', t('asset.category'), value('category_id', (c.category_id as Change | undefined)?.new))}
          {single('status', t('asset.status'), value('status', (c.status as Change | undefined)?.new))}
          {single('location', t('asset.location'), <Coordinates values={place(c, 'new')} />)}
          {single('photos', t('asset.photos'), added.length > 0 ? t('hist.photo_count', { n: added.length }) : t('import.no_photo'))}
        </ul>
      );
    }
    const rows: ReactNode[] = [];
    for (const field of ['name', 'category_id', 'status', 'notes'] as const) {
      const ch = c[field] as Change | undefined;
      if (ch) rows.push(pair(field, t(field === 'category_id' ? 'asset.category' : field === 'notes' ? 'asset.notes' : `asset.${field}`), value(field, ch.old), value(field, ch.new)));
    }
    if (c.latitude || c.longitude) {
      rows.push(pair('location', t('asset.location'), <Coordinates values={place(c, 'old')} />, <Coordinates values={place(c, 'new')} />));
    }
    const tags: ReactNode[] = [];
    if (((c.photos_added as string[] | undefined) ?? []).length > 0) {
      tags.push(
        <li key="pa">
          <span className="tag2">
            <Icon name="ph-image" />
            <span>{t('hist.photo_added')}</span>
          </span>
        </li>,
      );
    }
    if (((c.photos_removed as string[] | undefined) ?? []).length > 0) {
      tags.push(
        <li key="pr">
          <span className="tag2">
            <Icon name="ph-image" />
            <span>{t('hist.photo_removed')}</span>
          </span>
        </li>,
      );
    }
    const warn = e.nearby_confirmed && e.nearby_confirmed.length > 0 && (
      <li key="nb" className="warn" data-test="nearby-confirmed">
        <Icon name="ph-warning-circle" />
        <span>{t('hist.nearby_confirmed', { numbers: digits(e.nearby_confirmed.join(', ')) })}</span>
      </li>
    );
    if (rows.length === 0 && tags.length === 0 && !warn) return null;
    return (
      <ul className="chg" data-test="before-after">
        <li className="chh on" aria-hidden="true">
          <span />
          <span>{t('hist.before')}</span>
          <span>{t('hist.after')}</span>
        </li>
        {rows}
        {tags}
        {warn}
      </ul>
    );
  };

  return (
    <div className="hs">
      <Link className="btn back on-desk" to={`/assets/${id}`} data-test="back">
        <Icon name="ph-arrow-left" flip />
        <span>{t('action.back')}</span>
      </Link>
      <h1 className="ttl">{t('history')}</h1>
      {asset.state === 'ready' && (
        <p className="sub">
          <bdi dir="ltr">{digits(asset.data.asset.asset_no)}</bdi> · <bdi>{asset.data.asset.name}</bdi>
        </p>
      )}

      {asset.state === 'error' && asset.status === 404 && (
        <div className="al-msg ad-nf" role="alert" data-test="not-found">
          <Icon name="ph-magnifying-glass" className="big" />
          <p data-test="state-error">{t('asset.not_found')}</p>
        </div>
      )}
      {asset.state === 'error' && asset.status !== 404 && <ErrorBanner onRetry={() => window.location.reload()} />}
      {(asset.state === 'loading' || (asset.state === 'ready' && history.state === 'loading')) && (
        <ul className="log" aria-busy="true" aria-label={t('loading')} data-test="state-loading">
          {[55, 50].map((w) => (
            <li key={w} className="ent">
              <span className="sk" style={{ width: `${w}%` }} />
              <span className="sk" style={{ width: `${w - 15}%` }} />
              <span className="sk" style={{ width: `${w + 25}%` }} />
            </li>
          ))}
        </ul>
      )}
      {history.state === 'error' && <ErrorBanner onRetry={reload} />}
      {history.state === 'ready' && (
        <ol className="log" data-test="history-log">
          {history.data.history.map((e) => (
            <li key={e.id} className="ent" data-test="history-entry" data-action={e.action}>
              <div className="eh">
                <span className={`tile${e.action === 'delete' ? ' dl' : ''}`}>
                  <Icon name={TILE[e.action] ?? 'ph-pencil-simple'} />
                </span>
                <div>
                  <b>{t(TITLE[e.action] ?? 'hist.edited')}</b>
                  <small>
                    <bdi>{e.user.full_name}</bdi>
                  </small>
                  <small>{formatDateTime(e.at, lang)}</small>
                </div>
              </div>
              {body(e)}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
