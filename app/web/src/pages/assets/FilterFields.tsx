import { useEffect, useState } from 'react';
import { Icon } from '../../components/Icon';
import { useT } from '../../useT';
import { dayToMoment, formatHijriOnly, isoToUi, uiToIso } from './dates';
import { STATUS_CODES, type AssetFilters, type StatusCode } from './filterStore';
import { catName, type CategoryRef } from './common';
import { StatusIcon, statusLabelKey } from './StatusShape';

export interface BoundaryOption {
  id: number;
  name_ar: string;
  name_en: string;
}

interface Props {
  filters: AssetFilters;
  set: (patch: Partial<AssetFilters>) => void;
  categories: CategoryRef[];
  districts: BoundaryOption[];
  municipalities: BoundaryOption[];
  boundariesOk: boolean;
  /** The map shows the status as chips of its own above these fields. */
  hideStatus?: boolean;
  /** Reports whether the two dates make a valid range (the sheet disables "Show results" when not). */
  onValid?: (valid: boolean) => void;
}

const toggle = <T,>(list: T[], value: T): T[] => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);

// The filter fields of design 03: one set for the phone sheet and the desktop panel. Changes apply at once.
export function FilterFields({ filters, set, categories, districts, municipalities, boundariesOk, hideStatus, onValid }: Props) {
  const { t, lang } = useT();
  const [fromText, setFromText] = useState(isoToUi(filters.from, lang));
  const [toText, setToText] = useState(isoToUi(filters.to, lang));

  // Keep the typed text in step with the store when it is changed elsewhere (Clear filters, a tag).
  useEffect(() => {
    if (uiToIso(fromText) !== filters.from) setFromText(isoToUi(filters.from, lang));
    if (uiToIso(toText) !== filters.to) setToText(isoToUi(filters.to, lang));
  }, [filters.from, filters.to, lang]);

  const from = uiToIso(fromText);
  const to = uiToIso(toText);
  const badFrom = from === null;
  const badTo = to === null;
  const badRange = !badFrom && !badTo && from !== '' && to !== '' && from! > to!;
  const valid = !badFrom && !badTo && !badRange;
  useEffect(() => onValid?.(valid), [valid, onValid]);

  const typeDate = (which: 'from' | 'to', text: string) => {
    (which === 'from' ? setFromText : setToText)(text);
    const iso = uiToIso(text);
    const other = which === 'from' ? to : from;
    if (iso === null || other === null) return;
    const [a, b] = which === 'from' ? [iso, other] : [other, iso];
    if (a !== '' && b !== '' && a > b) return; // an invalid range is never sent to the server
    set({ [which]: iso });
  };

  const dateField = (which: 'from' | 'to', text: string, iso: string | null, bad: boolean) => (
    <label key={which}>
      <span className="hint">{t(`filter.${which}`)}</span>
      <input
        className={`in${bad || badRange ? ' bad' : ''}`}
        data-test={`date-${which}`}
        type="text"
        inputMode="numeric"
        dir="ltr"
        placeholder={t('filter.date_placeholder')}
        value={text}
        aria-invalid={bad || badRange ? true : undefined}
        onChange={(e) => typeDate(which, e.target.value)}
      />
      <span className="hij">{iso ? formatHijriOnly(dayToMoment(iso), lang) : ''}</span>
    </label>
  );

  const boundarySelect = (testId: string, labelKey: string, options: BoundaryOption[], value: number | undefined, onPick: (id: number | undefined) => void) => (
    <label className="fld">
      <span className="lb">{t(labelKey)}</span>
      <select
        className="in"
        data-test={testId}
        disabled={!boundariesOk}
        value={value ?? ''}
        onChange={(e) => onPick(e.target.value === '' ? undefined : Number(e.target.value))}
      >
        <option value="">{t('filter.all')}</option>
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {lang === 'ar' ? o.name_ar : o.name_en}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <>
      <fieldset data-test="category">
        <legend>{t('asset.category')}</legend>
        {categories.map((c) => (
          <label key={c.id} className="opt">
            <input type="checkbox" checked={filters.categories.includes(c.id)} onChange={() => set({ categories: toggle(filters.categories, c.id) })} />
            <span>{catName(c, lang)}</span>
          </label>
        ))}
      </fieldset>
      {!hideStatus && (
        <fieldset data-test="status">
          <legend>{t('asset.status')}</legend>
          {STATUS_CODES.map((s: StatusCode) => (
            <label key={s} className="opt">
              <input type="checkbox" checked={filters.statuses.includes(s)} onChange={() => set({ statuses: toggle(filters.statuses, s) })} />
              <StatusIcon status={s} />
              <span>{t(statusLabelKey(s))}</span>
            </label>
          ))}
        </fieldset>
      )}
      {!boundariesOk && (
        <div className="ban w" role="status" data-test="boundaries-unavailable">
          <Icon name="ph-warning" />
          <p>{t('msg.boundaries_unavailable')}</p>
        </div>
      )}
      {boundarySelect('district', 'district', districts, filters.districts[0], (id) => set({ districts: id === undefined ? [] : [id] }))}
      {boundarySelect('municipality', 'municipality', municipalities, filters.municipalities[0], (id) => set({ municipalities: id === undefined ? [] : [id] }))}
      <fieldset>
        <legend>{t('asset.registered_at')}</legend>
        <div className="two">
          {dateField('from', fromText, from, badFrom)}
          {dateField('to', toText, to, badTo)}
        </div>
        {(badFrom || badTo) && (
          <p className="ferr" role="alert" data-test="date-format-error">
            <Icon name="ph-warning-circle" />
            <span>{t('msg.date_invalid')}</span>
          </p>
        )}
        {badRange && (
          <p className="ferr" role="alert" data-test="date-range-error">
            <Icon name="ph-warning-circle" />
            <span>{t('msg.date_range_invalid')}</span>
          </p>
        )}
      </fieldset>
    </>
  );
}
