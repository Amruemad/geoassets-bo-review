import type { Role } from '@geoassets/shared';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { api, ApiError } from '../api';
import { Dialog } from '../components/Dialog';
import { Icon } from '../components/Icon';
import { useFormChrome } from '../components/Shell';
import { isValidPassword, validateUserForm, type FieldErrors, type UserForm as Form } from '../validation';
import { useT } from '../useT';
import { Banner, FieldError, Loading, serverFieldErrors } from './fields';
import { useUsers, type UserRow } from './Users';

type Field = 'full_name' | 'username' | 'password' | 'role';
const FIELDS: readonly Field[] = ['full_name', 'username', 'password', 'role'];
const ROLES: Role[] = ['admin', 'viewer'];

// Screen 10, form (US-004 to US-007). New user at /users/new, edit at /users/:id. Admin only.
export function UserFormPage() {
  const { id } = useParams();
  const { t } = useT();
  const [load, reload] = useUsers();
  useFormChrome('/users');

  if (load.state === 'loading') return <Loading label={t('loading')} />;
  if (load.state === 'error') {
    return (
      <div className="ban e" role="alert" data-test="state-error">
        <Icon name="ph-warning-circle" />
        <div>
          <p>{t('msg.load_failed')}</p>
          <button type="button" className="btn sec" style={{ marginBlockStart: 8 }} onClick={reload}>
            <span>{t('action.retry')}</span>
          </button>
        </div>
      </div>
    );
  }
  const user = id ? load.users.find((u) => String(u.id) === id) : undefined;
  if (id && !user) {
    return (
      <Banner kind="e" icon="ph-warning-circle" testId="state-error">
        <p>{t('msg.user_not_found')}</p>
      </Banner>
    );
  }
  return <UserFormBody user={user} others={load.users.filter((u) => u.id !== user?.id)} />;
}

function UserFormBody({ user, others }: { user: UserRow | undefined; others: UserRow[] }) {
  const { t, errorText } = useT();
  const navigate = useNavigate();
  const creating = !user;
  const [form, setForm] = useState<Form>({
    full_name: user?.full_name ?? '',
    username: user?.username ?? '',
    password: '',
    role: user?.role ?? null,
  });
  const [errors, setErrors] = useState<FieldErrors<Field>>({});
  const [failure, setFailure] = useState<ApiError | null>(null);
  const [busy, setBusy] = useState(false);
  const [dialog, setDialog] = useState<'none' | 'reset' | 'deactivate'>('none');

  // The last active admin keeps the role and stays active (US-005 AC3, US-007 AC4).
  const lastAdmin = !!user && user.role === 'admin' && user.active && !others.some((o) => o.role === 'admin' && o.active);

  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm((f) => ({ ...f, [key]: value }));

  async function send(path: string, method: 'POST' | 'PUT', body: unknown): Promise<boolean> {
    setBusy(true);
    setFailure(null);
    try {
      await api(path, { method, body });
      navigate('/users', { state: { saved: true } });
      return true;
    } catch (err) {
      const { fields, other } = serverFieldErrors(err, FIELDS);
      setErrors(fields);
      setFailure(other ?? null);
      setBusy(false);
      return false;
    }
  }

  async function save() {
    if (busy) return;
    const { errors: found } = validateUserForm(form, { creating });
    setErrors(found);
    setFailure(null);
    if (Object.keys(found).length > 0) return;
    if (creating) {
      await send('/api/users', 'POST', {
        full_name: form.full_name.trim(),
        username: form.username.trim().toLowerCase(),
        password: form.password,
        role: form.role,
      });
    } else {
      await send(`/api/users/${user.id}`, 'PUT', { role: form.role });
    }
  }

  const saveButtons = (
    <>
      <button type="button" className="btn pri" data-test="save" disabled={busy} onClick={() => void save()}>
        <span>{t(busy ? 'action.saving' : 'action.save')}</span>
      </button>
      <button type="button" className="btn" data-test="cancel" onClick={() => navigate('/users')}>
        <span>{t('action.cancel')}</span>
      </button>
    </>
  );

  return (
    <>
      <button type="button" className="btn back on-desk" onClick={() => navigate('/users')}>
        <Icon name="ph-arrow-left" flip />
        <span>{t('users')}</span>
      </button>
      <h1 className="ttl">{t(creating ? 'user.new' : 'user.edit')}</h1>

      <form
        className="form"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        {failure && (
          <Banner kind="e" icon="ph-warning-circle" testId="state-error">
            <p>{errorText(failure)}</p>
          </Banner>
        )}

        {creating ? (
          <section className="cd">
            <label className="fld">
              <span className="lb req">{t('user.full_name')}</span>
              <input
                className={`in${errors.full_name ? ' bad' : ''}`}
                dir="auto"
                data-test="full-name"
                value={form.full_name}
                aria-invalid={errors.full_name ? true : undefined}
                onChange={(e) => set('full_name', e.target.value)}
              />
              <FieldError issue={errors.full_name} t={t} />
            </label>
            <label className="fld">
              <span className="lb req">{t('user.username')}</span>
              <input
                className={`in${errors.username ? ' bad' : ''}`}
                dir="ltr"
                autoCapitalize="none"
                spellCheck={false}
                data-test="username"
                value={form.username}
                aria-invalid={errors.username ? true : undefined}
                onChange={(e) => set('username', e.target.value)}
              />
              {errors.username ? <FieldError issue={errors.username} t={t} /> : <span className="hint" style={{ display: 'block' }}>{t('msg.username_rule')}</span>}
            </label>
            <label className="fld" style={{ margin: 0 }}>
              <span className="lb req">{t('user.password')}</span>
              <input
                className={`in${errors.password ? ' bad' : ''}`}
                type="password"
                dir="ltr"
                autoComplete="new-password"
                data-test="password"
                value={form.password}
                aria-invalid={errors.password ? true : undefined}
                onChange={(e) => set('password', e.target.value)}
              />
              {errors.password ? <FieldError issue={errors.password} t={t} /> : <span className="hint" style={{ display: 'block' }}>{t('msg.password_rule')}</span>}
            </label>
          </section>
        ) : (
          <section className="cd">
            <dl className="ro-f">
              <div>
                <dt>{t('user.full_name')}</dt>
                <dd><bdi>{user.full_name}</bdi></dd>
              </div>
              <div>
                <dt>{t('user.username')}</dt>
                <dd><bdi dir="ltr">{user.username}</bdi></dd>
              </div>
              <div>
                <dt>{t('user.state')}</dt>
                <dd>
                  <span className={`act${user.active ? '' : ' off'}`}>
                    <Icon name={user.active ? 'ph-check-circle' : 'ph-x-circle'} />
                    <span>{t(user.active ? 'user.active' : 'user.deactivated')}</span>
                  </span>
                </dd>
              </div>
            </dl>
          </section>
        )}

        <section className="cd">
          <fieldset className="roles">
            <legend className="lb req" style={{ marginBlockEnd: 16 }}>{t('user.role')}</legend>
            {lastAdmin && (
              <div className="ban i" data-test="last-admin-note" role="note">
                <Icon name="ph-lock-key" />
                <p>{t('msg.last_admin')}</p>
              </div>
            )}
            {ROLES.map((r) => (
              <label className="ro" key={r} data-test="role-choice">
                <input
                  type="radio"
                  name="role"
                  value={r}
                  checked={form.role === r}
                  disabled={lastAdmin}
                  onChange={() => set('role', r)}
                />
                <span>
                  <b>{t(`role.${r}`)}</b>
                  <small>{t(`role.${r}_desc`)}</small>
                </span>
              </label>
            ))}
            <FieldError issue={errors.role} t={t} />
          </fieldset>
        </section>

        {!creating && (
          <section className="cd">
            <div className="acts">
              <button type="button" className="btn sec" data-test="reset-password" onClick={() => setDialog('reset')}>
                <Icon name="ph-lock-key" />
                <span>{t('action.reset_password')}</span>
              </button>
              {user.active && !lastAdmin && (
                <button type="button" className="btn dng" data-test="deactivate" onClick={() => setDialog('deactivate')}>
                  <Icon name="ph-x-circle" />
                  <span>{t('action.deactivate')}</span>
                </button>
              )}
              {!user.active && (
                <button type="button" className="btn sec" data-test="reactivate" disabled={busy} onClick={() => void send(`/api/users/${user.id}`, 'PUT', { active: true })}>
                  <Icon name="ph-check-circle" />
                  <span>{t('action.reactivate')}</span>
                </button>
              )}
            </div>
          </section>
        )}

        <div className="fa on-desk">{saveButtons}</div>
      </form>

      <div className="savebar on-phone">{saveButtons}</div>

      {dialog === 'reset' && user && <ResetDialog user={user} onClose={() => setDialog('none')} onDone={() => navigate('/users', { state: { saved: true } })} />}
      {dialog === 'deactivate' && user && (
        <Dialog
          title={t('user.deactivate_title')}
          titleId="dh"
          testId="deactivate-dialog"
          role="alertdialog"
          closable={false}
          onClose={() => setDialog('none')}
          footer={
            <>
              <button
                type="button"
                className="btn pri"
                data-test="confirm-deactivate"
                disabled={busy}
                onClick={() => void send(`/api/users/${user.id}`, 'PUT', { active: false }).then((ok) => !ok && setDialog('none'))}
              >
                <span>{t('action.deactivate')}</span>
              </button>
              <button type="button" className="btn" autoFocus onClick={() => setDialog('none')}>
                <span>{t('action.cancel')}</span>
              </button>
            </>
          }
        >
          <div className="db">
            <p><bdi>{user.full_name}</bdi> (<bdi dir="ltr">{user.username}</bdi>)</p>
            <p>{t('user.deactivate_body')}</p>
          </div>
        </Dialog>
      )}
    </>
  );
}

function ResetDialog({ user, onClose, onDone }: { user: UserRow; onClose: () => void; onDone: () => void }) {
  const { t, errorText } = useT();
  const [password, setPassword] = useState('');
  const [issue, setIssue] = useState<string | null>(null);
  const [failure, setFailure] = useState<ApiError | null>(null);
  const [busy, setBusy] = useState(false);

  async function confirm() {
    if (busy) return;
    if (!isValidPassword(password)) {
      setIssue('msg.password_rule');
      return;
    }
    setIssue(null);
    setBusy(true);
    try {
      await api(`/api/users/${user.id}/password`, { method: 'POST', body: { password } });
      onDone();
    } catch (err) {
      if (err instanceof ApiError && err.field === 'password') setIssue(err.code);
      else if (err instanceof ApiError) setFailure(err);
      setBusy(false);
    }
  }

  return (
    <Dialog
      as="form"
      title={t('action.reset_password')}
      titleId="rh"
      testId="reset-dialog"
      onClose={onClose}
      onSubmit={() => void confirm()}
      footer={
        <>
          <button type="button" className="btn pri" data-test="confirm-reset" disabled={busy} onClick={() => void confirm()}>
            <span>{t('action.save')}</span>
          </button>
          <button type="button" className="btn" data-test="cancel" onClick={onClose}>
            <span>{t('action.cancel')}</span>
          </button>
        </>
      }
    >
      <div className="db">
        <p><bdi>{user.full_name}</bdi> (<bdi dir="ltr">{user.username}</bdi>)</p>
        {failure && (
          <Banner kind="e" icon="ph-warning-circle" testId="state-error">
            <p>{errorText(failure)}</p>
          </Banner>
        )}
        <label className="fld">
          <span className="lb req">{t('user.new_password')}</span>
          <input
            className={`in${issue ? ' bad' : ''}`}
            type="password"
            dir="ltr"
            autoComplete="new-password"
            data-test="new-password"
            autoFocus
            value={password}
            aria-invalid={issue ? true : undefined}
            onChange={(e) => setPassword(e.target.value)}
          />
          {issue ? <FieldError issue={{ code: issue }} t={t} /> : <span className="hint" style={{ display: 'block' }}>{t('msg.password_rule')}</span>}
        </label>
        <p className="hint">{t('user.reset_hint')}</p>
      </div>
    </Dialog>
  );
}
