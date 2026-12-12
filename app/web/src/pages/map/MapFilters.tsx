import { useEffect, useRef } from 'react';
import { Icon } from '../../components/Icon';
import { useT } from '../../useT';
import { useLoad, type CategoryRef } from '../assets/common';
import { FilterFields, type BoundaryOption } from '../assets/FilterFields';
import { STATUS_CODES, useFilters, type StatusCode } from '../assets/filterStore';
import { StatusIcon, statusLabelKey } from '../assets/StatusShape';

interface Props {
  categories: CategoryRef[];
  /** How many assets match the filters right now (the map's own answer). */
  total: number;
  loading: boolean;
  onClose: () => void;
}

// CR-01, CR-02 (D-091, D-092): the filters on the map. The status as multi-select chips, then the same fields as the asset
// list, Clear filters and the live count. It is the list's own filter store, so a choice here also filters the list, and
// the map behind it updates at once. Opens with the focus inside; the page returns the focus to the filter button on close.
export function MapFilters({ categories, total, loading, onClose }: Props) {
  const { t } = useT();
  const { filters, set, clear } = useFilters();
  const root = useRef<HTMLElement>(null);
  const [bstatus] = useLoad<{ loaded: boolean }>('/api/boundaries/status');
  const [districtsLoad] = useLoad<{ boundaries: BoundaryOption[] }>('/api/boundaries?layer=district');
  const [munisLoad] = useLoad<{ boundaries: BoundaryOption[] }>('/api/boundaries?layer=municipality');
  const districts = districtsLoad.state === 'ready' ? districtsLoad.data.boundaries : [];
  const municipalities = munisLoad.state === 'ready' ? munisLoad.data.boundaries : [];
  const boundariesOk = bstatus.state !== 'ready' ? bstatus.state === 'loading' : bstatus.data.loaded;

  useEffect(() => root.current?.focus(), []);

  const pickStatus = (s: StatusCode) => set({ statuses: filters.statuses.includes(s) ? filters.statuses.filter((x) => x !== s) : [...filters.statuses, s] });
  const none = filters.statuses.length === 0;

  return (
    <section ref={root} tabIndex={-1} className="mf gl2" id="mp-filters" role="dialog" aria-labelledby="mf-h" data-test="filter-panel">
      <div className="mf-h">
        <h2 id="mf-h">{t('map.filters')}</h2>
        <button type="button" className="btn ic" aria-label={t('action.close')} data-test="filter-close" onClick={onClose}>
          <Icon name="ph-x" />
        </button>
      </div>
      <div className="mf-b">
        <fieldset className="mf-sf">
          <legend>{t('asset.status')}</legend>
          <div className="mf-st" role="group" aria-label={t('map.filters_status')} data-test="chips">
            <button type="button" className="mp-chip" aria-pressed={none} data-chip="all" onClick={() => set({ statuses: [] })}>
              <span>{t('filter.all')}</span>
            </button>
            {STATUS_CODES.map((s) => (
              <button key={s} type="button" className="mp-chip" aria-pressed={filters.statuses.includes(s)} data-chip={s} onClick={() => pickStatus(s)}>
                <StatusIcon status={s} />
                <span>{t(statusLabelKey(s))}</span>
              </button>
            ))}
          </div>
        </fieldset>
        <FilterFields filters={filters} set={set} categories={categories} districts={districts} municipalities={municipalities} boundariesOk={boundariesOk} hideStatus />
      </div>
      <div className="mf-f">
        <p className="mf-n" role="status" data-test="filter-count">
          {loading ? t('map.loading') : t('list.count', { n: total })}
        </p>
        <button type="button" className="btn sec" data-test="filter-clear" onClick={clear}>
          <Icon name="ph-x-circle" />
          <span>{t('action.clear_filters')}</span>
        </button>
      </div>
    </section>
  );
}
