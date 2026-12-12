import { Link } from 'react-router';
import { Icon } from '../../components/Icon';
import type { MapAsset } from '../../map/mapData';
import { useT } from '../../useT';
import { Coordinates } from '../assets/common';
import { formatDate } from '../../format';
import { formatGregorianOnly, formatHijriOnly } from '../assets/dates';
import { StatusIcon, statusLabelKey } from '../assets/StatusShape';

// What GET /api/assets/:id adds to the map's own few columns (photos, place names, edit right, dates).
export interface MapDetails {
  photos: { id: number; url: string }[];
  district?: { name_ar: string; name_en: string } | null;
  municipality?: { name_ar: string; name_en: string } | null;
  can_edit?: boolean;
  registered_at?: string;
  latitude?: number;
  longitude?: number;
  updated_by?: { full_name: string } | null;
  updated_at?: string | null;
}

interface Props {
  asset: MapAsset;
  details: MapDetails | null;
  category: string;
  onClose: () => void;
  onZoom: () => void;
  /** Shown when the card was opened from a cluster's list: goes back to it. */
  onBack?: () => void;
}

// CR-03 (D-091, D-092): the asset's properties, in the popup anchored on the map (desktop) and in the bottom sheet (phone).
// The popup shows the same fields in both; Edit only when the server says this user may edit this asset (role and geofence).
export function MapAssetCard({ asset, details, category, onClose, onZoom, onBack }: Props) {
  const { t, lang, digits } = useT();
  const place = (p: MapDetails['district']) => (p ? (lang === 'ar' ? p.name_ar : p.name_en) : '—');
  const photo = details?.photos[0];

  return (
    <div className="mp-card" data-test="popup" role="dialog" aria-label={asset.name} dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      {onBack && (
        <button type="button" className="btn sec mp-back" data-test="popup-back" onClick={onBack}>
          <Icon name="ph-caret-left" flip />
          <span>{t('popup.back_to_list')}</span>
        </button>
      )}
      <div className="top">
        <Link className="mp-thumb-l" to={`/assets/${asset.id}`} tabIndex={-1} aria-hidden="true" data-test="popup-photo">
          {photo ? <img className="mp-thumb" src={photo.url} alt="" /> : <span className="mp-thumb none">{t('import.no_photo')}</span>}
        </Link>
        <span className="grow">
          <b data-test="popup-name">
            <bdi>{asset.name}</bdi>
          </b>
          <small className="no">
            <bdi dir="ltr">{digits(asset.asset_no)}</bdi>
          </small>
        </span>
        <button type="button" className="btn ic" aria-label={t('action.close')} data-test="popup-close" onClick={onClose}>
          <Icon name="ph-x" />
        </button>
      </div>
      <div className="mp-chipsrow">
        <span className="st mp-st">
          <StatusIcon status={asset.status} />
          <span>{t(statusLabelKey(asset.status))}</span>
        </span>
        <span className="mp-cat">{category}</span>
      </div>

      <dl className="mp-dl" data-test="popup-fields" aria-busy={details ? undefined : true}>
        <div>
          <dt>{t('district')}</dt>
          <dd data-test="popup-district">{details ? place(details.district) : <span className="sk" />}</dd>
        </div>
        <div>
          <dt>{t('municipality')}</dt>
          <dd data-test="popup-municipality">{details ? place(details.municipality) : <span className="sk" />}</dd>
        </div>
        <div>
          <dt>{t('asset.registered_at')}</dt>
          <dd data-test="popup-registered">
            {details?.registered_at ? (
              <>
                <span>{formatGregorianOnly(details.registered_at, lang)}</span>
                <small>{formatHijriOnly(details.registered_at, lang)}</small>
              </>
            ) : (
              <span className="sk" />
            )}
          </dd>
        </div>
        <div>
          <dt>{t('coordinates')}</dt>
          <dd data-test="popup-coordinates">
            <Coordinates values={[details?.latitude ?? asset.latitude, details?.longitude ?? asset.longitude]} />
          </dd>
        </div>
        <div>
          <dt>{t('popup.last_edited')}</dt>
          <dd data-test="popup-edited">
            {!details ? (
              <span className="sk" />
            ) : details.updated_by && details.updated_at ? (
              <>
                <bdi>{details.updated_by.full_name}</bdi>
                <small title={formatDate(details.updated_at, lang)}>{formatGregorianOnly(details.updated_at, lang)}</small>
              </>
            ) : (
              '—'
            )}
          </dd>
        </div>
      </dl>

      <div className="mp-acts">
        <Link className="btn pri" to={`/assets/${asset.id}`} data-test="view-details">
          <span>{t('action.view_details')}</span>
        </Link>
        {details?.can_edit && (
          <Link className="btn sec" to={`/assets/${asset.id}/edit`} data-test="popup-edit">
            <Icon name="ph-pencil-simple" />
            <span>{t('action.edit')}</span>
          </Link>
        )}
        <button type="button" className="btn ic" aria-label={t('popup.zoom_to')} title={t('popup.zoom_to')} data-test="popup-zoom" onClick={onZoom}>
          <Icon name="ph-crosshair" />
        </button>
      </div>
    </div>
  );
}
