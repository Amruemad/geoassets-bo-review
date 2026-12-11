import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from '../api';
import { Dialog } from '../components/Dialog';
import { Icon } from '../components/Icon';
import { Toast } from '../components/Toast';
import { useT } from '../useT';
import { MAX_CATEGORY_NAME, validateCategoryForm, type FieldErrors } from '../validation';
import { Banner, FieldError, Loading, serverFieldErrors } from './fields';

interface Category {
  id: number;
  name_ar: string;
  name_en: string;
  nearby_distance_m: number;
  asset_count: number;
}

type Load = { state: 'loading' } | { state: 'error' } | { state: 'ready'; items: Category[] };
type View = { kind: 'none' } | { kind: 'form'; editing: Category | null };
type CatField = 'name_ar' | 'name_en' | 'nearby_distance_m';
const FIELDS: readonly CatField[] = ['name_ar', 'name_en', 'nearby_distance_m'];

// Screen 07 (US-028 to US-031). Admin and Data Entry; the server enforces it too.
export function Categories() {
  const { t, lang, n, digits } = useT();
  const [load, setLoad] = useState<Load>({ state: 'loading' });
  const [view, setView] = useState<View>({ kind: 'none' });
  const [toast, setToast] = useState(false);

  const reload = useCallback(() => {
    // Keep the rows on screen while a fresh copy loads, so a save does not flash the loading state.
    setLoad((prev) => (prev.state === 'ready' ? prev : { state: 'loading' }));
    api<{ categories: Category[] }>('/api/categories')
      .then((r) => setLoad({ state: 'ready', items: r.categories }))
      .catch(() => setLoad({ state: 'error' }));
  }, []);
  useEffect(reload, [reload]);

  const loading = load.state === 'loading';
  const items = load.state === 'ready' ? load.items : [];
  const nameOf = (c: Category) => (lang === 'ar' ? c.name_ar : c.name_en);
  const otherOf = (c: Category) => (lang === 'ar' ? c.name_en : c.name_ar);

  return (
    <>
      <h1 className="ttl">{t('nav.categories')}</h1>
      {!loading && load.state !== 'error' && items.length > 0 && (
        <div className="bar">
          <button type="button" className="btn pri" data-test="add-category" onClick={() => setView({ kind: 'form', editing: null })}>
            <Icon name="ph-plus" />
            <span>{t('category.add')}</span>
          </button>
        </div>
      )}
      {load.state === 'ready' && items.length > 0 && <p className="hint" style={{ marginBlock: '-4px 16px' }}>{t('category.list_hint')}</p>}

      {loading && <Loading label={t('loading')} />}
      {load.state === 'error' && (
        <div className="ban e" role="alert" data-test="state-error">
          <Icon name="ph-warning-circle" />
          <div>
            <p>{t('msg.load_failed')}</p>
            <button type="button" className="btn sec" style={{ marginBlockStart: 8 }} onClick={reload}>
              <span>{t('action.retry')}</span>
            </button>
          </div>
        </div>
      )}
      {load.state === 'ready' && items.length === 0 && (
        <div className="empty" role="status" data-test="state-empty">
          <Icon name="ph-tag" />
          <p>{t('category.empty')}</p>
          <button type="button" className="btn pri" data-test="add-category" onClick={() => setView({ kind: 'form', editing: null })}>
            <Icon name="ph-plus" />
            <span>{t('category.add')}</span>
          </button>
        </div>
      )}

      {items.length > 0 && (
        <>
          <ul className="rows on-phone">
            {items.map((c) => (
              <li key={c.id}>
                <button type="button" className="row" data-test="category-row" onClick={() => setView({ kind: 'form', editing: c })}>
                  <span className="tile">
                    <Icon name="ph-tag" />
                  </span>
                  <span className="grow">
                    <b lang={lang}>{nameOf(c)}</b>
                    <small lang={lang === 'ar' ? 'en' : 'ar'}>{otherOf(c)}</small>
                  </span>
                  <span className="num">
                    {t('nearby.m', { d: c.nearby_distance_m })}
                    <br />
                    {t('category.asset_count', { n: c.asset_count })}
                  </span>
                  <Icon name="ph-caret-right" flip />
                </button>
              </li>
            ))}
          </ul>
          <div className="tw on-desk">
            <table className="tbl">
              <thead>
                <tr>
                  <th>{t('category.name_ar')}</th>
                  <th>{t('category.name_en')}</th>
                  <th>{t('category.nearby_distance')}</th>
                  <th>{t('category.assets')}</th>
                  <th>{t('action.edit')}</th>
                </tr>
              </thead>
              <tbody>
                {items.map((c) => (
                  <tr key={c.id} data-test="category-row">
                    <td lang="ar" dir="rtl">{c.name_ar}</td>
                    <td lang="en" dir="ltr">{c.name_en}</td>
                    <td>{t('nearby.m', { d: c.nearby_distance_m })}</td>
                    <td>{n(c.asset_count)}</td>
                    <td>
                      <button type="button" className="btn" onClick={() => setView({ kind: 'form', editing: c })}>
                        <Icon name="ph-pencil-simple" />
                        <span>{t('action.edit')}</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {view.kind === 'form' && (
        <CategoryDialog
          key={view.editing?.id ?? 'new'}
          editing={view.editing}
          digits={digits}
          onClose={() => setView({ kind: 'none' })}
          onSaved={() => {
            setView({ kind: 'none' });
            setToast(true);
            reload();
          }}
          onDeleted={() => {
            setView({ kind: 'none' });
            reload();
          }}
        />
      )}
      {toast && <Toast text={t('msg.category_saved')} onDone={() => setToast(false)} />}
    </>
  );
}

function CategoryDialog({
  editing, digits, onClose, onSaved, onDeleted,
}: {
  editing: Category | null;
  digits: (s: string) => string;
  onClose: () => void;
  onSaved: () => void;
  onDeleted: () => void;
}) {
  const { t, lang, errorText } = useT();
  const [nameAr, setNameAr] = useState(editing?.name_ar ?? '');
  const [nameEn, setNameEn] = useState(editing?.name_en ?? '');
  const [distance, setDistance] = useState(digits(String(editing?.nearby_distance_m ?? 10)));
  const [errors, setErrors] = useState<FieldErrors<CatField>>({});
  const [failure, setFailure] = useState<ApiError | null>(null);
  const [inUse, setInUse] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const len = (s: string) => [...s].length;
  const over = len(nameAr) > MAX_CATEGORY_NAME || len(nameEn) > MAX_CATEGORY_NAME;

  async function save() {
    if (busy) return;
    const { errors: found, value } = validateCategoryForm({ name_ar: nameAr, name_en: nameEn, distance });
    setErrors(found);
    setFailure(null);
    if (!value) return;
    setBusy(true);
    try {
      if (editing) await api(`/api/categories/${editing.id}`, { method: 'PUT', body: value });
      else await api('/api/categories', { method: 'POST', body: value });
      onSaved();
    } catch (err) {
      const { fields, other } = serverFieldErrors(err, FIELDS);
      setErrors(fields);
      setFailure(other ?? null);
      setBusy(false);
    }
  }

  const nameField = (which: 'ar' | 'en') => {
    const value = which === 'ar' ? nameAr : nameEn;
    const set = which === 'ar' ? setNameAr : setNameEn;
    const key = which === 'ar' ? 'name_ar' : 'name_en';
    const issue = errors[key];
    const tooLong = len(value) > MAX_CATEGORY_NAME;
    return (
      <label className={`fld n-${which}`} key={which}>
        <span className="lb cn">
          <span className="req">{t(`category.name_${which}`)}</span>
          <span className={`cnt${tooLong ? ' over' : ''}`} aria-hidden="true">{`${digits(String(len(value)))} / ${digits(String(MAX_CATEGORY_NAME))}`}</span>
        </span>
        <input
          className={`in${issue ? ' bad' : ''}${tooLong ? ' over-in' : ''}`}
          data-test={`name-${which}`}
          lang={which}
          dir={which === 'ar' ? 'rtl' : 'ltr'}
          value={value}
          aria-invalid={issue ? true : undefined}
          autoFocus={(lang === 'ar') === (which === 'ar')}
          onChange={(e) => set(e.target.value)}
        />
        <FieldError issue={issue} t={t} testId="field-error" />
      </label>
    );
  };

  return (
    <>
    <Dialog
      as="form"
      title={t(editing ? 'category.edit' : 'category.add')}
      titleId="ch"
      testId="category-dialog"
      onClose={confirming ? () => undefined : onClose}
      onSubmit={() => void save()}
      footer={
        <>
          <button type="button" className="btn pri" data-test="save" disabled={over || busy} onClick={() => void save()}>
            <span>{t('action.save')}</span>
          </button>
          <button type="button" className="btn" data-test="cancel" onClick={onClose}>
            <span>{t('action.cancel')}</span>
          </button>
          {editing && (
            <button
              type="button"
              className="btn dng"
              style={{ marginInlineStart: 'auto' }}
              data-test="delete"
              onClick={() => (editing.asset_count > 0 ? setInUse(editing.asset_count) : setConfirming(true))}
            >
              <Icon name="ph-trash" />
              <span>{t('action.delete')}</span>
            </button>
          )}
        </>
      }
    >
      <div className="db">
        {inUse !== null && (
          <Banner kind="e" icon="ph-warning-circle">
            <p>{t('msg.category_in_use', { count: inUse })}</p>
          </Banner>
        )}
        {failure && (
          <Banner kind="e" icon="ph-warning-circle" testId="state-error">
            <p>{errorText(failure)}</p>
          </Banner>
        )}
        <div className="fields">
          {nameField('ar')}
          {nameField('en')}
          <label className="fld n-d">
            <span className="lb req">{t('category.nearby_distance')}</span>
            <span className="unit" dir="ltr">
              <input
                className={`in${errors.nearby_distance_m ? ' bad' : ''}`}
                data-test="distance"
                inputMode="numeric"
                value={distance}
                aria-invalid={errors.nearby_distance_m ? true : undefined}
                onChange={(e) => setDistance(e.target.value)}
              />
              <span className="u">{t('unit.m')}</span>
            </span>
            <FieldError issue={errors.nearby_distance_m} t={t} testId="field-error" />
            <span className="hint" style={{ display: 'block' }}>{t('category.distance_hint')}</span>
            {editing && <span className="hint" style={{ display: 'block' }}>{t('category.distance_edit_hint')}</span>}
          </label>
        </div>
      </div>
      {over && (
        <div className="db">
          <Banner kind="e" icon="ph-warning-circle" testId="state-error">
            <p>{t('msg.max_length', { n: MAX_CATEGORY_NAME })}</p>
          </Banner>
        </div>
      )}
    </Dialog>
    {confirming && editing && (
      <DeleteDialog
        category={editing}
        onCancel={() => setConfirming(false)}
        onDeleted={onDeleted}
        onRefused={(count) => {
          setConfirming(false);
          setInUse(count);
        }}
      />
    )}
    </>
  );
}

function DeleteDialog({
  category, onCancel, onDeleted, onRefused,
}: {
  category: Category;
  onCancel: () => void;
  onDeleted: () => void;
  onRefused: (count: number) => void;
}) {
  const { t } = useT();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function confirm() {
    if (busy) return;
    setBusy(true);
    try {
      await api(`/api/categories/${category.id}`, { method: 'DELETE' });
      onDeleted();
    } catch (err) {
      if (err instanceof ApiError && err.code === 'msg.category_in_use') onRefused(Number(err.params?.count ?? 1));
      else {
        setFailed(true);
        setBusy(false);
      }
    }
  }

  return (
    <Dialog
      title={t('category.delete_title')}
      titleId="dh"
      testId="delete-dialog"
      role="alertdialog"
      closable={false}
      onClose={onCancel}
      footer={
        <>
          <button type="button" className="btn pri" data-test="confirm-delete" disabled={busy} onClick={() => void confirm()}>
            <Icon name="ph-trash" />
            <span>{t('action.delete')}</span>
          </button>
          <button type="button" className="btn" autoFocus onClick={onCancel}>
            <span>{t('action.cancel')}</span>
          </button>
        </>
      }
    >
      <div className="db">
        <p className="nm">
          <bdi lang="ar">{category.name_ar}</bdi> / <bdi lang="en">{category.name_en}</bdi>
        </p>
        <p>{t('category.delete_body')}</p>
        {failed && (
          <Banner kind="e" icon="ph-warning-circle" testId="state-error">
            <p>{t('msg.server_error')}</p>
          </Banner>
        )}
      </div>
    </Dialog>
  );
}
