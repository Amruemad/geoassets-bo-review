import { useState } from 'react';
import { ApiError, api } from '../../api';
import { Dialog } from '../../components/Dialog';
import { Icon } from '../../components/Icon';
import { useT } from '../../useT';

interface Target {
  id: number;
  asset_no: string;
  name: string;
}

// The summary line of both dialogs: number and name, the same on 04 and 11 (TF-09).
function Summary({ asset }: { asset: Target }) {
  const { digits } = useT();
  return (
    <p className="nm" data-test="dialog-asset">
      <bdi dir="ltr">{digits(asset.asset_no)}</bdi> · <bdi>{asset.name}</bdi>
    </p>
  );
}

interface ActionProps {
  asset: Target;
  onDone: () => void;
  onCancel: () => void;
}

// Confirmations (D-084): the actions are buttons, Cancel is the one that has the focus, and the server decides.
function useAction(path: string, method: 'DELETE' | 'POST', onDone: () => void) {
  const { errorText } = useT();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const run = async () => {
    setBusy(true);
    setError(null);
    try {
      await api(path, { method });
      onDone();
    } catch (err) {
      setError(err instanceof ApiError ? errorText(err) : errorText({ code: 'msg.server_error' }));
      setBusy(false);
    }
  };
  return { busy, error, run };
}

export function DeleteDialog({ asset, onDone, onCancel }: ActionProps) {
  const { t } = useT();
  const { busy, error, run } = useAction(`/api/assets/${asset.id}`, 'DELETE', onDone);
  return (
    <Dialog
      title={t('asset.delete_title')}
      titleId="dh"
      testId="delete-dialog"
      role="alertdialog"
      closable={false}
      onClose={onCancel}
      footer={
        <>
          <button type="button" className="btn pri" data-test="confirm" disabled={busy} aria-busy={busy || undefined} onClick={() => void run()}>
            <Icon name="ph-trash" />
            <span>{t('action.delete')}</span>
          </button>
          <button type="button" className="btn sec" autoFocus data-test="cancel" onClick={onCancel}>
            <span>{t('action.cancel')}</span>
          </button>
        </>
      }
    >
      <div className="db">
        <Summary asset={asset} />
        <p>{t('asset.delete_body')}</p>
        {error && (
          <div className="ban e" role="alert" data-test="dialog-error">
            <Icon name="ph-warning-circle" />
            <p>{error}</p>
          </div>
        )}
      </div>
    </Dialog>
  );
}

export function RestoreDialog({ asset, onDone, onCancel }: ActionProps) {
  const { t } = useT();
  const { busy, error, run } = useAction(`/api/assets/${asset.id}/restore`, 'POST', onDone);
  return (
    <Dialog
      title={t('asset.restore_title')}
      titleId="rh"
      testId="restore-dialog"
      role="alertdialog"
      closable={false}
      onClose={onCancel}
      footer={
        <>
          <button type="button" className="btn pri" data-test="confirm" disabled={busy} aria-busy={busy || undefined} onClick={() => void run()}>
            <Icon name="ph-arrow-counter-clockwise" />
            <span>{t('action.restore')}</span>
          </button>
          <button type="button" className="btn sec" autoFocus data-test="cancel" onClick={onCancel}>
            <span>{t('action.cancel')}</span>
          </button>
        </>
      }
    >
      <div className="db">
        <Summary asset={asset} />
        <p>{t('asset.restore_body')}</p>
        {error && (
          <div className="ban e" role="alert" data-test="dialog-error">
            <Icon name="ph-warning-circle" />
            <p>{error}</p>
          </div>
        )}
      </div>
    </Dialog>
  );
}
