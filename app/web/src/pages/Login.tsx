import { useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { ApiError } from '../api';
import { useAuth } from '../auth';
import { Icon, Mark } from '../components/Icon';
import { LangSwitch, ThemeSwitch } from '../components/Switches';
import { useT } from '../useT';
import hero from '../assets/login-hero.webp';
import hero1200 from '../assets/login-hero-1200.webp';
import './login.css';

type Failure = 'failed' | 'locked' | 'server' | null;

interface LoginState {
  from?: string;
  ended?: boolean;
}

export function Login() {
  const { t, lang } = useT();
  const { user, login } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const state = (location.state ?? {}) as LoginState;
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<Failure>(null);

  if (user && !busy) return <Navigate to={state.from ?? '/map'} replace />;

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setFailure(null);
    try {
      await login(username, password);
      navigate(state.from && state.from !== '/login' ? state.from : '/map', { replace: true });
    } catch (err) {
      const status = err instanceof ApiError ? err.status : 0;
      setFailure(status === 429 ? 'locked' : status === 401 ? 'failed' : 'server');
      setBusy(false);
    }
  }

  const other = lang === 'ar' ? 'en' : 'ar';
  return (
    <div className="lgn-app">
      <main className="lgn">
        <div className="lgn-form">
          <div className="card">
            <div className="top">
              <LangSwitch />
            </div>
            <div className="brand">
              <Mark className="mk" />
              <div>
                <h1>{t('app.name')}</h1>
                <span lang={other}>{t('app.name_other')}</span>
              </div>
            </div>

            {state.ended && !failure && (
              <div className="ban inf" role="status" data-test="session-ended">
                <Icon name="ph-lock-key" />
                <p>{t('msg.session_ended')}</p>
              </div>
            )}
            {failure === 'failed' && (
              <div className="ban e" role="alert" data-test="state-error">
                <Icon name="ph-warning-circle" />
                <p data-test="login-error">{t('msg.login_failed')}</p>
              </div>
            )}
            {failure === 'locked' && (
              <div className="ban e" role="alert" data-test="state-error">
                <Icon name="ph-lock-key" />
                <p data-test="locked-message">{t('msg.account_locked')}</p>
              </div>
            )}
            {failure === 'server' && (
              <div className="ban e" role="alert" data-test="state-error">
                <Icon name="ph-warning-circle" />
                <p data-test="login-error">{t('msg.server_error')}</p>
              </div>
            )}

            <form onSubmit={submit} data-test="login-form">
              <label className="fld">
                <span className="lb">{t('user.username')}</span>
                <input
                  className="in"
                  dir="ltr"
                  data-test="username"
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                />
              </label>
              <label className="fld">
                <span className="lb">{t('user.password')}</span>
                <span className="pw" dir="ltr">
                  <input
                    className="in"
                    type={show ? 'text' : 'password'}
                    dir="ltr"
                    data-test="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    className="btn ic"
                    data-test="show-password"
                    aria-label={t(show ? 'login.hide_password' : 'login.show_password')}
                    onClick={() => setShow((v) => !v)}
                  >
                    <Icon name={show ? 'ph-eye-slash' : 'ph-eye'} />
                  </button>
                </span>
              </label>
              {busy ? (
                <button type="button" className="btn pri bk go" aria-busy="true" data-test="state-loading">
                  <span>{t('login.busy')}</span>
                </button>
              ) : (
                <button type="submit" className="btn pri bk go" data-test="login-submit">
                  <span>{t('action.login')}</span>
                </button>
              )}
              <p className="hint">{t('login.help')}</p>
            </form>

            <div className="theme">
              <span className="lb">{t('theme.label')}</span>
              <ThemeSwitch />
            </div>
          </div>
        </div>

        <aside className="lgn-hero" data-test="login-hero">
          <img src={hero} srcSet={`${hero1200} 1200w, ${hero} 2400w`} sizes="(min-width: 1024px) 58vw, 100vw" alt="" decoding="async" />
          <div className="lgn-copy">
            <span className="lgn-brand">
              <Mark />
              <span>{t('app.name')}</span>
            </span>
            <p className="lgn-tag" data-test="login-tagline">
              {t('login.tagline')}
            </p>
          </div>
          <p className="lgn-credit" data-test="login-credit">
            {t('login.credit')}
          </p>
        </aside>
      </main>
    </div>
  );
}
