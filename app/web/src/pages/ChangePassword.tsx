import { useState, type FormEvent } from 'react';
import { ApiError } from '../api';
import { useAuth } from '../auth';
import { useT } from '../useT';
import { isValidPassword } from '../validation';
import { Banner, FieldError } from './fields';

// Forced password-change gate shown whenever user.must_change_password is true (e.g., after reset-admin recovery).
export function ChangePassword() {
  const { t, errorText } = useT();
  const { changePassword, logout } = useAuth();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [fieldErr, setFieldErr] = useState<{ current?: string; next?: string; confirm?: string }>({});
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    const errs: { current?: string; next?: string; confirm?: string } = {};
    if (!current) errs.current = 'msg.required';
    if (!isValidPassword(next)) errs.next = 'msg.password_rule';
    if (next !== confirm) errs.confirm = 'auth.passwords_mismatch';
    setFieldErr(errs);
    setError(null);
    if (Object.keys(errs).length > 0) return;

    setBusy(true);
    try {
      await changePassword(current, next);
    } catch (err) {
      if (err instanceof ApiError) setError(errorText(err));
      else setError(t('msg.server_error'));
      setBusy(false);
    }
  }

  return (
    <main className="main" style={{ maxWidth: 480, marginInline: 'auto', paddingBlock: 32 }}>
      <section className="card" data-test="change-password-gate" aria-labelledby="cp-title">
        <h1 id="cp-title" className="ttl">{t('auth.change_password_title')}</h1>
        <p className="hint" style={{ marginBlockEnd: 16 }}>{t('auth.change_password_body')}</p>
        {error && (
          <Banner kind="e" icon="ph-warning-circle" testId="state-error">
            <p>{error}</p>
          </Banner>
        )}
        <form onSubmit={(e) => void submit(e)} noValidate style={{ display: 'grid', gap: 16, marginBlockStart: 12 }}>
          <label className="fld">
            <span className="lb req">{t('auth.current_password')}</span>
            <input
              type="password"
              className="in"
              autoComplete="current-password"
              value={current}
              data-test="current-password"
              onChange={(e) => setCurrent(e.target.value)}
            />
            {fieldErr.current && <FieldError issue={{ code: fieldErr.current }} t={t} testId="field-error" />}
          </label>
          <label className="fld">
            <span className="lb req">{t('auth.new_password')}</span>
            <input
              type="password"
              className="in"
              autoComplete="new-password"
              value={next}
              data-test="new-password"
              onChange={(e) => setNext(e.target.value)}
            />
            {fieldErr.next && <FieldError issue={{ code: fieldErr.next }} t={t} testId="field-error" />}
          </label>
          <label className="fld">
            <span className="lb req">{t('auth.confirm_password')}</span>
            <input
              type="password"
              className="in"
              autoComplete="new-password"
              value={confirm}
              data-test="confirm-password"
              onChange={(e) => setConfirm(e.target.value)}
            />
            {fieldErr.confirm && <FieldError issue={{ code: fieldErr.confirm }} t={t} testId="field-error" />}
          </label>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <button type="submit" className="btn pri" disabled={busy} data-test="submit-password">
              <span>{t('action.save')}</span>
            </button>
            <button type="button" className="btn sec" data-test="logout" onClick={() => void logout()}>
              <span>{t('action.logout')}</span>
            </button>
          </div>
        </form>
      </section>
    </main>
  );
}
