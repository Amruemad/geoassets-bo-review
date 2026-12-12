import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate, useParams } from 'react-router';
import { api, ApiError } from '../../api';
import { useAuth } from '../../auth';
import { districtNames } from '../../districts';
import { Forbidden, NotFound } from '../../components/Forbidden';
import { Icon } from '../../components/Icon';
import { useFormChrome } from '../../components/Shell';
import { formatDate } from '../../format';
import { formatCoordinate, parseLat, parseLng } from '../../map/coords';
import { getPosition, type LocateFailure } from '../../map/geolocation';
import { PickerMap, type PickerHandle } from '../../map/PickerMap';
import { canAddAsset } from '../../permissions';
import { useT } from '../../useT';
import type { FieldErrors } from '../../validation';
import { STATUS_CODES, type StatusCode } from '../assets/filterStore';
import { StatusIcon, statusLabelKey } from '../assets/StatusShape';
import { Banner, FieldError, Loading } from '../fields';
import { DiscardDialog, NearbyDialog } from './Dialogs';
import { PhotoSlots, type NewPhoto, type SavedPhoto } from './PhotoSlots';
import { checkPhoto, NAME_MAX, NOTES_MAX, PHOTO_MAX, validateAssetForm, type AssetField } from './rules';
import { buildAssetForm, submitAsset, type Failure, type Nearby } from './submit';
import '../../map/map.css';
import './asset-form.css';

interface Category {
  id: number;
  name_ar: string;
  name_en: string;
}
interface SavedAsset {
  id: number;
  asset_no: string;
  name: string;
  category: Category;
  status: StatusCode;
  latitude: number;
  longitude: number;
  notes: string | null;
  registered_at: string;
  created_by: { id: number; full_name: string };
  version: number;
  photos: { id: number; url: string }[];
  can_edit: boolean;
}
type Banners = Failure['kind'] | 'denied' | 'timeout' | null;

const chars = (s: string) => [...s].length;
const EMPTY = JSON.stringify(['', null, null, '', null, null, [], 0]);

function useDesktop(): boolean {
  const query = '(min-width: 1024px)';
  const [on, setOn] = useState(() => typeof window.matchMedia === 'function' && window.matchMedia(query).matches);
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia(query);
    const fn = () => setOn(mq.matches);
    mq.addEventListener?.('change', fn);
    return () => mq.removeEventListener?.('change', fn);
  }, []);
  return on;
}

// Screen 05: add and edit an asset. The location is the D-079 picker (a fixed centre pin over a map that moves: full
// screen on a phone, beside the form on desktop). The server is the authority on every rule; this page shows its answers.
export function AssetFormPage() {
  const { id } = useParams();
  const editing = id !== undefined;
  const { user, changeLanguage } = useAuth();
  const { t, lang, errorText, n, digits } = useT();
  const navigate = useNavigate();
  const desktop = useDesktop();
  const picker = useRef<PickerHandle>(null);
  const nextKey = useRef(1);

  useFormChrome(editing ? `/assets/${id}` : '/assets');

  const [categories, setCategories] = useState<Category[] | null>(null);
  const [asset, setAsset] = useState<SavedAsset | null>(null);
  const [loadState, setLoadState] = useState<'loading' | 'ok' | 'missing' | 'error'>(editing ? 'loading' : 'ok');

  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [status, setStatus] = useState<StatusCode | null>(null);
  const [notes, setNotes] = useState('');
  const [lat, setLat] = useState<number | null>(null);
  const [lng, setLng] = useState<number | null>(null);
  const [latText, setLatText] = useState('');
  const [lngText, setLngText] = useState('');
  const [coordErr, setCoordErr] = useState<{ lat?: string; lng?: string }>({});
  const [saved, setSaved] = useState<SavedPhoto[]>([]);
  const [added, setAdded] = useState<NewPhoto[]>([]);
  const [refused, setRefused] = useState<{ code: string; name: string } | null>(null);

  const [serverErrors, setServerErrors] = useState<FieldErrors<AssetField>>({});
  const [tried, setTried] = useState(false);
  const [banner, setBanner] = useState<Banners>(null);
  const [geofenceParams, setGeofenceParams] = useState<Record<string, string | number> | undefined>();
  const [saving, setSaving] = useState(false);
  const [locating, setLocating] = useState(false);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [nearby, setNearby] = useState<Nearby[] | null>(null);
  const [discard, setDiscard] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const backup = useRef<{ lat: number | null; lng: number | null }>({ lat: null, lng: null });
  const initial = useRef(EMPTY);
  const addedNow = useRef<NewPhoto[]>([]);
  addedNow.current = added;
  useEffect(() => () => addedNow.current.forEach((p) => URL.revokeObjectURL?.(p.url)), []);

  const fill = useCallback(
    (a: SavedAsset) => {
      setAsset(a);
      setName(a.name);
      setCategoryId(String(a.category.id));
      setStatus(a.status);
      setNotes(a.notes ?? '');
      setLat(a.latitude);
      setLng(a.longitude);
      setLatText(formatCoordinate(a.latitude, lang));
      setLngText(formatCoordinate(a.longitude, lang));
      setSaved(a.photos.map((p) => ({ id: p.id, url: p.url })));
      setAdded([]);
      setServerErrors({});
      setBanner(null);
      initial.current = JSON.stringify([a.name, a.category.id, a.status, a.notes ?? '', a.latitude, a.longitude, a.photos.map((p) => p.id), 0]);
    },
    [lang],
  );

  useEffect(() => {
    void api<{ categories: Category[] }>('/api/categories')
      .then((r) => setCategories(r.categories))
      .catch(() => setCategories([]));
  }, []);

  const load = useCallback(() => {
    if (!editing) return;
    setLoadState('loading');
    api<{ asset: SavedAsset }>(`/api/assets/${id}`)
      .then((r) => {
        fill(r.asset);
        setLoadState('ok');
      })
      .catch((e: unknown) => setLoadState(e instanceof ApiError && e.status === 404 ? 'missing' : 'error'));
  }, [editing, id, fill]);
  useEffect(load, [load]);

  const values = { name, category_id: categoryId === '' ? null : Number(categoryId), status, notes, lat, lng, photoCount: saved.length + added.length };
  const dirty = JSON.stringify([name, values.category_id, status, notes, lat, lng, saved.map((p) => p.id), added.length]) !== initial.current;

  // The browser's own prompt when the tab is closed with unsaved entries.
  useEffect(() => {
    if (!dirty) return;
    const fn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', fn);
    return () => window.removeEventListener('beforeunload', fn);
  }, [dirty]);
  // The shell's Back arrow in the phone header leaves the page at once; with unsaved entries it asks first.
  useEffect(() => {
    if (!dirty) return;
    const onClick = (e: MouseEvent) => {
      if ((e.target as Element).closest('.hdr.pu > .btn.ic:first-child')) {
        e.preventDefault();
        e.stopPropagation();
        setDiscard(true);
      }
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [dirty]);

  const leave = () => navigate(editing ? `/assets/${id}` : '/assets');
  const cancel = () => (dirty ? setDiscard(true) : leave());

  const place = (la: number, ln: number) => {
    setLat(la);
    setLng(ln);
    setLatText(formatCoordinate(la, lang));
    setLngText(formatCoordinate(ln, lang));
    setCoordErr({});
    setBanner(null);
    setServerErrors((e) => ({ ...e, location: undefined }));
  };
  const onPick = (la: number, ln: number) => {
    setAccuracy(null);
    place(la, ln);
  };
  const typed = (which: 'lat' | 'lng', text: string) => {
    const parsed = which === 'lat' ? parseLat(text) : parseLng(text);
    if (which === 'lat') setLatText(text);
    else setLngText(text);
    setCoordErr((c) => ({ ...c, [which]: parsed.error }));
    const value = parsed.value ?? null;
    const la = which === 'lat' ? value : lat;
    const ln = which === 'lng' ? value : lng;
    if (which === 'lat') setLat(value);
    else setLng(value);
    setBanner(null);
    setAccuracy(null);
    if (la !== null && ln !== null) picker.current?.setCenter(la, ln);
  };
  const useMyLocation = () => {
    setLocating(true);
    setBanner(null);
    getPosition()
      .then((p) => {
        place(p.lat, p.lng);
        setAccuracy(p.accuracy);
        picker.current?.setCenter(p.lat, p.lng, 18);
      })
      .catch((why: LocateFailure) => setBanner(why === 'denied' ? 'denied' : 'timeout'))
      .finally(() => setLocating(false));
  };

  const addPhotos = (files: File[]) => {
    setRefused(null);
    const room = PHOTO_MAX - saved.length - added.length;
    const take: NewPhoto[] = [];
    for (const f of files) {
      const bad = checkPhoto(f);
      if (bad) setRefused({ code: bad, name: f.name });
      else if (take.length >= room) setRefused({ code: 'msg.photo_max', name: f.name });
      else take.push({ key: nextKey.current++, file: f, url: URL.createObjectURL?.(f) ?? '' });
    }
    if (take.length) {
      setAdded((a) => [...a, ...take]);
      setServerErrors((e) => ({ ...e, photos: undefined }));
    }
  };
  const removeNew = (key: number) => {
    setRefused(null);
    setAdded((a) => a.filter((p) => p.key !== key));
  };

  const live = validateAssetForm(values);
  const tooLong = live.name?.code === 'msg.max_length' || live.notes?.code === 'msg.max_length';
  const noCategories = categories !== null && categories.length === 0;
  // Required-field messages appear after the first Save; a too-long text is flagged at once (D-081).
  const shown: FieldErrors<AssetField> = tried ? { ...serverErrors, ...live } : { ...serverErrors };
  if (!tried) {
    if (live.name?.code === 'msg.max_length') shown.name = live.name;
    if (live.notes?.code === 'msg.max_length') shown.notes = live.notes;
  }
  const hasCoordErr = Boolean(coordErr.lat || coordErr.lng);
  const missing = tried && Object.keys(live).length > 0;

  const save = async (confirmNearby: boolean) => {
    setTried(true);
    setNearby(null);
    if (Object.keys(validateAssetForm(values)).length > 0 || hasCoordErr) return;
    setSaving(true);
    setBanner(null);
    setServerErrors({});
    const body = buildAssetForm({
      name,
      category_id: values.category_id!,
      status: status!,
      notes,
      lat: lat!,
      lng: lng!,
      confirmNearby,
      newPhotos: added.map((p) => p.file),
      ...(editing ? { version: asset!.version, keepPhotoIds: saved.map((p) => p.id) } : {}),
    });
    const result = await submitAsset(editing ? `/api/assets/${id}` : '/api/assets', editing ? 'PUT' : 'POST', body);
    setSaving(false);
    if (result.kind === 'saved') {
      initial.current = JSON.stringify([name, values.category_id, status, notes, lat, lng, saved.map((p) => p.id), added.length]);
      navigate(`/assets/${editing ? id : result.id}`, { state: { saved: true } });
    } else if (result.kind === 'nearby') {
      setNearby(result.nearby);
    } else if (result.kind === 'fields') {
      setServerErrors(result.errors);
    } else {
      if (result.kind === 'geofence') setGeofenceParams(result.params);
      setBanner(result.kind);
    }
  };

  if (!user || !canAddAsset(user.role)) return <Forbidden />;
  if (loadState === 'missing') return <NotFound />;
  if (editing && loadState === 'ok' && asset && !asset.can_edit) return <Forbidden />;
  if (loadState === 'loading' || categories === null)
    return (
      <div className="fm">
        <div className="fm-col">
          <Loading label={t('loading')} />
        </div>
      </div>
    );
  if (loadState === 'error')
    return (
      <div className="fm">
        <div className="fm-col" data-test="state-error">
          <Banner kind="e" icon="ph-warning-circle">
            <p>{t('msg.load_failed')}</p>
            <button type="button" className="btn sec" onClick={load}>
              <span>{t('action.retry')}</span>
            </button>
          </Banner>
        </div>
      </div>
    );

  const coords = (prefix: string) => (
    <div className="fm-coords">
      <label className="fld">
        <span className="lb">{t('latitude')}</span>
        <input className={`in ltr${coordErr.lat ? ' bad' : ''}`} inputMode="decimal" autoComplete="off" value={latText} aria-invalid={Boolean(coordErr.lat)} data-test={`${prefix}latitude`} onChange={(e) => typed('lat', e.target.value)} />
        {coordErr.lat && <FieldError issue={{ code: coordErr.lat }} t={t} testId="state-error" />}
      </label>
      <label className="fld">
        <span className="lb">{t('longitude')}</span>
        <input className={`in ltr${coordErr.lng ? ' bad' : ''}`} inputMode="decimal" autoComplete="off" value={lngText} aria-invalid={Boolean(coordErr.lng)} data-test={`${prefix}longitude`} onChange={(e) => typed('lng', e.target.value)} />
        {coordErr.lng && <FieldError issue={{ code: coordErr.lng }} t={t} testId="state-error" />}
      </label>
    </div>
  );
  const accuracyLine = accuracy !== null && (
    <p className="fm-acc" data-test="accuracy">
      <Icon name="ph-crosshair" />
      <span>{t('loc.accuracy', { m: accuracy })}</span>
    </p>
  );
  const counter = (text: string, max: number, test: string) => (
    <span className={`cnt${chars(text) > max ? ' over' : ''}`} aria-hidden="true" data-test={test}>
      {n(chars(text))} / {n(max)}
    </span>
  );
  const catName = (c: Category) => (lang === 'ar' ? c.name_ar : c.name_en);

  const controls = (
    <div className="mctl gc" role="group" aria-label={t('map.controls')} style={{ insetBlockStart: desktop ? 96 : 'calc(var(--t) + 80px)' }}>
      <button type="button" className="btn ic" aria-label={t('map.zoom_in')} onClick={() => picker.current?.zoomIn()}>
        <Icon name="ph-plus" />
      </button>
      <button type="button" className="btn ic" aria-label={t('map.zoom_out')} onClick={() => picker.current?.zoomOut()}>
        <Icon name="ph-minus" />
      </button>
      <hr aria-hidden="true" />
      <button type="button" className="btn ic" aria-label={t('action.use_my_location')} data-test="map-locate" onClick={useMyLocation}>
        <Icon name="ph-crosshair" />
      </button>
    </div>
  );

  return (
    <div className="fm">
      <form className="fm-lay" noValidate data-test="asset-form" onSubmit={(e) => e.preventDefault()}>
        <div className="fm-col">
          <h1 className="ttl">{t(editing ? 'asset.edit_title' : 'action.add_asset')}</h1>

          {banner === 'conflict' && (
            <Banner kind="e" icon="ph-warning-circle" testId="conflict">
              <p data-test="state-error">{t('msg.edit_conflict')}</p>
              <button type="button" className="btn sec" data-test="reload" onClick={load}>
                <span>{t('action.reload')}</span>
              </button>
            </Banner>
          )}
          {missing && (
            <Banner kind="e" icon="ph-warning-circle" testId="summary">
              <p>{t('msg.check_fields')}</p>
            </Banner>
          )}

          {editing && asset && (
            <section className="fm-card" data-test="readonly">
              <dl className="fm-ro">
                <div>
                  <dt>{t('asset.number')}</dt>
                  <dd>
                    <bdi dir="ltr">{digits(asset.asset_no)}</bdi>
                  </dd>
                </div>
                <div>
                  <dt>{t('asset.registered_at')}</dt>
                  <dd>{formatDate(asset.registered_at, lang)}</dd>
                </div>
                <div>
                  <dt>{t('asset.created_by')}</dt>
                  <dd>
                    <bdi>{asset.created_by.full_name}</bdi>
                  </dd>
                </div>
              </dl>
            </section>
          )}

          <section className="fm-card" aria-labelledby="fm-lh" data-test="location">
            <h2 className="fm-h">
              <span id="fm-lh" className="req">
                {t('asset.location')}
              </span>
            </h2>
            {banner === 'outside' && (
              <Banner kind="e" icon="ph-warning-circle" testId="outside">
                <p data-test="state-error">{t('msg.outside_province')}</p>
              </Banner>
            )}
            {banner === 'geofence' && (
              <Banner kind="e" icon="ph-lock-key" testId="geofence">
                <p data-test="state-error">{errorText({ code: 'msg.geofence_blocked', params: user?.districts?.length ? { districts: districtNames(user.districts, lang) } : geofenceParams })}</p>
              </Banner>
            )}
            {banner === 'nobound' && (
              <Banner kind="e" icon="ph-lock-key" testId="nobound">
                <p data-test="state-error">{t('msg.boundaries_unavailable')}</p>
              </Banner>
            )}
            {banner === 'denied' && (
              <Banner kind="w" icon="ph-warning">
                <p data-test="state-error">{t('msg.location_denied')}</p>
              </Banner>
            )}
            {banner === 'timeout' && (
              <Banner kind="w" icon="ph-warning">
                <p data-test="state-error">{t('msg.location_timeout')}</p>
              </Banner>
            )}
            {shown.location && !hasCoordErr && <FieldError issue={shown.location} t={t} />}
            <div className="fm-locbtns">
              {locating ? (
                <button type="button" className="btn sec bk" aria-busy="true" data-test="use-my-location">
                  <span data-test="state-loading">{t('loc.finding')}</span>
                </button>
              ) : (
                <button type="button" className="btn sec bk" data-test="use-my-location" onClick={useMyLocation}>
                  <Icon name="ph-crosshair" />
                  <span>{t('action.use_my_location')}</span>
                </button>
              )}
              {!desktop && (
                <button
                  type="button"
                  className="btn bk"
                  data-test="set-on-map"
                  onClick={() => {
                    backup.current = { lat, lng };
                    setPickerOpen(true);
                  }}
                >
                  <Icon name="ph-map-pin" />
                  <span>{t('loc.set_on_map')}</span>
                </button>
              )}
            </div>
            {!desktop && lat === null && <p className="hint">{t('loc.none')}</p>}
            {accuracyLine}
            {coords('')}
            <p className="hint">{t('loc.coords_hint')}</p>
          </section>

          <section className="fm-card" aria-labelledby="fm-ph" data-test="photos">
            <h2 className="fm-h">
              <span id="fm-ph" className="req">
                {t('asset.photos')}
              </span>
              <span className="opt-l">{t('photo.count', { i: saved.length + added.length, n: PHOTO_MAX })}</span>
            </h2>
            <FieldError issue={shown.photos} t={t} />
            <PhotoSlots saved={saved} added={added} refused={refused} onAdd={addPhotos} onRemoveSaved={(pid) => setSaved((s) => s.filter((p) => p.id !== pid))} onRemoveNew={removeNew} />
            <p className="hint">{t('photo.rules')}</p>
          </section>

          <section className="fm-card" aria-label={t('asset.details')}>
            <label className="fld">
              <span className="lb cn">
                <span className="req">{t('asset.name')}</span>
                {counter(name, NAME_MAX, 'name-counter')}
              </span>
              <input className={`in${shown.name ? ' bad' : ''}`} dir="auto" value={name} aria-invalid={Boolean(shown.name)} data-test="name" onChange={(e) => setName(e.target.value)} />
              <FieldError issue={shown.name} t={t} testId={shown.name?.code === 'msg.max_length' ? 'state-error' : undefined} />
            </label>
            <label className="fld">
              <span className="lb">
                <span className="req">{t('asset.category')}</span>
              </span>
              <select className={`in${shown.category_id ? ' bad' : ''}`} value={categoryId} aria-invalid={Boolean(shown.category_id)} data-test="category" onChange={(e) => setCategoryId(e.target.value)}>
                <option value="">{t('cat.choose')}</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {catName(c)}
                  </option>
                ))}
              </select>
              <FieldError issue={shown.category_id} t={t} />
              {noCategories && (
                <div className="ban w" data-test="state-empty">
                  <Icon name="ph-warning" />
                  <p>{t('msg.no_categories')}</p>
                </div>
              )}
            </label>
            <fieldset className="fm-sts" data-test="status">
              <legend className="lb">
                <span className="req">{t('asset.status')}</span>
              </legend>
              {STATUS_CODES.map((s) => (
                <label className="fm-so" key={s}>
                  <input type="radio" name="status" value={s} checked={status === s} onChange={() => setStatus(s)} />
                  <StatusIcon status={s} />
                  <span>{t(statusLabelKey(s))}</span>
                </label>
              ))}
              <FieldError issue={shown.status} t={t} />
            </fieldset>
            <label className="fld">
              <span className="lb cn">
                <span>
                  {t('asset.notes')} <span className="opt-l">{t('field.optional')}</span>
                </span>
                {counter(notes, NOTES_MAX, 'notes-counter')}
              </span>
              <textarea className={`in${shown.notes ? ' bad' : ''}`} dir="auto" rows={3} value={notes} data-test="notes" onChange={(e) => setNotes(e.target.value)} />
              <FieldError issue={shown.notes} t={t} testId={shown.notes?.code === 'msg.max_length' ? 'state-error' : undefined} />
            </label>
          </section>
        </div>

        {desktop && (
          <div className="fm-map">
            <PickerMap ref={picker} lat={lat} lng={lng} lang={lang} label={t('asset.location')} onPick={onPick} accuracy={accuracy !== null} districts={user?.districts} />
            <p className="tip" style={{ insetBlockStart: 16 }}>
              {t('loc.tip')}
            </p>
            {controls}
          </div>
        )}
      </form>

      <div className="savebar fm-foot" data-test="footer">
        {banner === 'failed' && (
          <Banner kind="e" icon="ph-warning-circle" testId="save-failed">
            <p data-test="state-error">{t('msg.save_failed')}</p>
          </Banner>
        )}
        {tooLong && (
          <Banner kind="e" icon="ph-warning-circle">
            <p>{t('msg.max_length', { n: live.name?.code === 'msg.max_length' ? NAME_MAX : NOTES_MAX })}</p>
          </Banner>
        )}
        <div className="fm-r">
          {saving ? (
            <button type="button" className="btn pri" aria-busy="true" data-test="save">
              <span data-test="state-loading">{t('action.saving')}</span>
            </button>
          ) : (
            <button type="button" className="btn pri" disabled={noCategories || tooLong} data-test="save" onClick={() => void save(false)}>
              <span>{t('action.save')}</span>
            </button>
          )}
          <button type="button" className="btn" data-test="cancel" onClick={cancel}>
            <span>{t('action.cancel')}</span>
          </button>
        </div>
      </div>

      {!desktop && pickerOpen && createPortal(
        <div className="fm-picker" role="dialog" aria-modal="true" aria-labelledby="fm-pk" data-test="picker">
          <PickerMap ref={picker} lat={lat} lng={lng} lang={lang} label={t('asset.location')} padding={{ top: 56, bottom: 196 }} onPick={onPick} accuracy={accuracy !== null} districts={user?.districts} />
          <header className="fm-pkh">
            <button
              type="button"
              className="btn ic"
              aria-label={t('action.cancel')}
              data-test="picker-close"
              onClick={() => {
                if (backup.current.lat === null || backup.current.lng === null) {
                  setLat(null);
                  setLng(null);
                  setLatText('');
                  setLngText('');
                } else place(backup.current.lat, backup.current.lng);
                setPickerOpen(false);
              }}
            >
              <Icon name="ph-x" />
            </button>
            <h1 id="fm-pk">{t('loc.set_on_map')}</h1>
            <button type="button" className="btn ic fm-lgt" aria-label={t('lang.switch')} data-test="lang-switch" onClick={() => changeLanguage(lang === 'ar' ? 'en' : 'ar')}>
              {lang === 'ar' ? 'EN' : 'ع'}
            </button>
          </header>
          <p className="tip" style={{ insetBlockStart: 64 }}>
            {t('loc.tip')}
          </p>
          {controls}
          <div className="fm-pbar">
            {coords('picker-')}
            {accuracyLine || (
              <p className="fm-acc" aria-hidden="true">
                &nbsp;
              </p>
            )}
            <button type="button" className="btn pri bk" disabled={lat === null || lng === null || hasCoordErr} data-test="use-this-location" onClick={() => setPickerOpen(false)}>
              <span>{t('loc.use_this')}</span>
            </button>
          </div>
        </div>
        ,
        document.body,
      )}

      {nearby && <NearbyDialog nearby={nearby} onSaveAnyway={() => void save(true)} onCancel={() => setNearby(null)} />}
      {discard && <DiscardDialog onKeep={() => setDiscard(false)} onDiscard={leave} />}
    </div>
  );
}
