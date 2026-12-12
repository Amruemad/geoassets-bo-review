import { Icon } from '../../components/Icon';
import type { MapAsset } from '../../map/mapData';
import { useT } from '../../useT';
import { StatusIcon, statusLabelKey } from '../assets/StatusShape';

interface Props {
  assets: MapAsset[];
  onPick: (asset: MapAsset) => void;
  onClose: () => void;
}

// BO retest of 1.1.0: a click on a cluster (or on markers on top of each other) lists every asset there in the popup;
// picking one opens its card, with a way back to this list.
export function MapGroupList({ assets, onPick, onClose }: Props) {
  const { t, lang, digits } = useT();
  const title = t('popup.group_title', { n: assets.length });
  return (
    <div className="mp-card mp-group" data-test="popup-group" role="dialog" aria-label={title} dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <div className="top">
        <span className="grow">
          <b data-test="popup-group-title">{title}</b>
        </span>
        <button type="button" className="btn ic" aria-label={t('action.close')} data-test="popup-close" onClick={onClose}>
          <Icon name="ph-x" />
        </button>
      </div>
      <ul className="mp-rows mp-grows">
        {assets.map((a) => (
          <li key={a.id}>
            <button type="button" className="mp-row" data-test="popup-group-row" onClick={() => onPick(a)}>
              <span className="rt">
                <b>
                  <bdi>{a.name}</bdi>
                </b>
                <small>
                  <StatusIcon status={a.status} />
                  {t(statusLabelKey(a.status))}
                </small>
                <span className="no">
                  <bdi dir="ltr">{digits(a.asset_no)}</bdi>
                </span>
              </span>
              <Icon name="ph-caret-right" flip />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
