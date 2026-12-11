import { useEffect, useState } from 'react';
import { api } from '../../api';
import type { Lang } from '../../i18n';
import { Icon } from '../../components/Icon';
import { useT } from '../../useT';

// Shapes of the TASK-009 API (docs/04-implementation/TASK-009-assets-notes.md) that the asset pages read.
export interface CategoryRef {
  id: number;
  name_ar: string;
  name_en: string;
}
export interface Person {
  id: number;
  full_name: string;
}
export interface AssetRow {
  id: number;
  asset_no: string;
  name: string;
  category: CategoryRef;
  status: string;
  registered_at: string;
  has_photo: boolean;
}
export interface AssetPage<T> {
  assets: T[];
  total: number;
  page: number;
  page_size: number;
}
export interface AssetDetails {
  id: number;
  asset_no: string;
  name: string;
  category: CategoryRef;
  status: string;
  latitude: number;
  longitude: number;
  notes: string | null;
  registered_at: string;
  created_by: Person;
  updated_by: Person | null;
  updated_at: string | null;
  version: number;
  photos: { id: number; position: number; width: number; height: number; url: string }[];
  deleted: boolean;
  deleted_at?: string;
  deleted_by?: Person;
  can_edit: boolean;
}

// Latitude and longitude, each in its own isolate: with Arabic-Indic digits one run of "number, number" would
// otherwise display in the wrong order (the digits count as right-to-left for neutral characters).
export function Coordinates({ values, testId }: { values: number[]; testId?: string }) {
  const { digits } = useT();
  if (values.length === 0) return <>—</>;
  return (
    <bdi dir="ltr" data-test={testId}>
      {values.map((v, i) => (
        <span key={i}>
          {i > 0 && ', '}
          <bdi dir="ltr">{digits(v.toFixed(6))}</bdi>
        </span>
      ))}
    </bdi>
  );
}

export const catName = (c: CategoryRef, lang: Lang): string => (lang === 'ar' ? c.name_ar : c.name_en);

// The photo tile of a row: the asset's photo is not in the list reply, so a tile with the image icon marks
// "has a photo" and the dashed "No photo" tile marks an asset without one (design 03).
export function Thumb({ has }: { has: boolean }) {
  const { t } = useT();
  return has ? (
    <span className="thumb" aria-hidden="true">
      <Icon name="ph-image" />
    </span>
  ) : (
    <span className="thumb none">{t('import.no_photo')}</span>
  );
}

// Loads one JSON resource. `reload` runs the request again (Try again).
export type Load<T> = { state: 'loading' } | { state: 'error'; status: number } | { state: 'ready'; data: T };

export function useLoad<T>(path: string | null): [Load<T>, () => void] {
  const [load, setLoad] = useState<Load<T>>({ state: 'loading' });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (path === null) return;
    let alive = true;
    setLoad((prev) => (prev.state === 'ready' ? prev : { state: 'loading' }));
    api<T>(path)
      .then((data) => alive && setLoad({ state: 'ready', data }))
      .catch((err: { status?: number }) => alive && setLoad({ state: 'error', status: err.status ?? 0 }));
    return () => {
      alive = false;
    };
  }, [path, tick]);
  return [load, () => setTick((n) => n + 1)];
}

export function ErrorBanner({ onRetry }: { onRetry: () => void }) {
  const { t } = useT();
  return (
    <div className="ban e" role="alert" data-test="error">
      <Icon name="ph-warning-circle" />
      <div>
        <p data-test="state-error">{t('msg.load_failed')}</p>
        <button type="button" className="btn sec" style={{ marginBlockStart: 8 }} onClick={onRetry}>
          <span>{t('action.retry')}</span>
        </button>
      </div>
    </div>
  );
}

export function SkeletonRows() {
  const { t } = useT();
  return (
    <ul className="al-rows" aria-busy="true" aria-label={t('loading')} data-test="state-loading">
      {[70, 60, 75].map((w) => (
        <li key={w} className="al-skrow">
          <span className="thumb" />
          <span className="g">
            <span className="sk" style={{ width: `${w}%` }} />
            <span className="sk" style={{ width: `${w - 25}%` }} />
          </span>
        </li>
      ))}
    </ul>
  );
}

// Paging of 25 rows: Previous and Next with "1–25 of 10,000" between (design 03).
export function Pager({ page, pageSize, total, onPage }: { page: number; pageSize: number; total: number; onPage: (p: number) => void }) {
  const { t } = useT();
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  return (
    <nav className="al-pager" aria-label={t('list.pages')}>
      <button type="button" className="btn sec" disabled={page <= 1} data-test="pager-prev" onClick={() => onPage(page - 1)}>
        <Icon name="ph-caret-left" flip />
        <span>{t('action.prev')}</span>
      </button>
      <span data-test="pager-range">{t('list.range', { from, to, total })}</span>
      <button type="button" className="btn sec" disabled={to >= total} data-test="pager-next" onClick={() => onPage(page + 1)}>
        <span>{t('action.next')}</span>
        <Icon name="ph-caret-right" flip />
      </button>
    </nav>
  );
}
