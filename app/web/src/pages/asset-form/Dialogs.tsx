import { Dialog } from '../../components/Dialog';
import { useT } from '../../useT';
import type { Nearby } from './submit';

// The nearby warning (US-013): a warning, never a block. Save anyway is first (the start side); Cancel has the focus.
export function NearbyDialog({ nearby, onSaveAnyway, onCancel }: { nearby: Nearby[]; onSaveAnyway: () => void; onCancel: () => void }) {
  const { t, n, digits } = useT();
  return (
    <Dialog
      title={t('nearby.title')}
      titleId="nh"
      testId="nearby-dialog"
      role="alertdialog"
      closable={false}
      onClose={onCancel}
      footer={
        <>
          <button type="button" className="btn pri" data-test="save-anyway" onClick={onSaveAnyway}>
            <span>{t('action.save_anyway')}</span>
          </button>
          <button type="button" className="btn sec" autoFocus data-test="cancel-nearby" onClick={onCancel}>
            <span>{t('action.cancel')}</span>
          </button>
        </>
      }
    >
      <div className="db">
        <p>{t('msg.nearby_warning')}</p>
        <ul className="fm-near" data-test="nearby-list">
          {nearby.map((a) => (
            <li key={a.id}>
              <span className="g">
                <b>
                  <bdi>{a.name}</bdi>
                </b>
                <small>
                  <bdi dir="ltr">{digits(a.asset_no)}</bdi>
                </small>
              </span>
              <span className="dist">{t('nearby.m', { d: n(Math.round(a.distance_m)) })}</span>
            </li>
          ))}
        </ul>
      </div>
    </Dialog>
  );
}

export function DiscardDialog({ onKeep, onDiscard }: { onKeep: () => void; onDiscard: () => void }) {
  const { t } = useT();
  return (
    <Dialog
      title={t('form.discard_title')}
      titleId="xh"
      testId="discard-dialog"
      role="alertdialog"
      closable={false}
      onClose={onKeep}
      footer={
        <>
          <button type="button" className="btn pri" data-test="discard" onClick={onDiscard}>
            <span>{t('form.discard')}</span>
          </button>
          <button type="button" className="btn sec" autoFocus data-test="keep-editing" onClick={onKeep}>
            <span>{t('form.keep_editing')}</span>
          </button>
        </>
      }
    >
      <div className="db">
        <p>{t('form.discard_body')}</p>
      </div>
    </Dialog>
  );
}
