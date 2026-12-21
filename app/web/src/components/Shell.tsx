import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactElement } from 'react';
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../auth';
import { canAccess, canAddAsset, knownRoute, navFor } from '../permissions';
import { useT } from '../useT';
import { ChangePassword } from '../pages/ChangePassword';
import { Forbidden } from './Forbidden';
import { Icon, Mark } from './Icon';
import { LangSwitch, ThemeSwitch } from './Switches';

// A page that is a form (design 10): the phone header shows Back and the tab bar steps aside for the Save bar.
interface FormChrome {
  backTo: string;
}
const ChromeContext = createContext<(chrome: FormChrome | null) => void>(() => undefined);

export function useFormChrome(backTo: string): void {
  const set = useContext(ChromeContext);
  useEffect(() => {
    set({ backTo });
    return () => set(null);
  }, [set, backTo]);
}

function AccountMenu({ onClose }: { onClose: () => void }) {
  const { t } = useT();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    const onDown = (e: MouseEvent) => {
      const target = e.target as Element;
      if (!box.current?.contains(target) && !target.closest('[data-acct]')) onClose();
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onDown);
    };
  }, [onClose]);

  if (!user) return null;
  return (
    <div className="acc" ref={box} role="dialog" aria-labelledby="acch" data-test="account-menu">
      <div className="who">
        <span className="av">
          <Icon name="ph-user" />
        </span>
        <div>
          <b id="acch">
            <bdi>{user.full_name}</bdi>
          </b>
          <small>
            <bdi dir="ltr">{user.username}</bdi> <span>{t(`role.${user.role}`)}</span>
          </small>
        </div>
      </div>
      <div className="fl">
        <span className="lbl">{t('theme.label')}</span>
        <ThemeSwitch />
      </div>
      <div className="fl">
        <span className="lbl">{t('lang.switch')}</span>
        <LangSwitch />
      </div>
      <button
        type="button"
        className="btn sec bk"
        data-test="logout"
        onClick={() => {
          void logout().then(() => navigate('/login', { replace: true }));
        }}
      >
        <Icon name="ph-sign-out" flip />
        <span>{t('action.logout')}</span>
      </button>
    </div>
  );
}

// The shell of every signed-in page (design 02): glass header and tab bar on a phone, Forest glass bar on desktop.
// The page scrolls under the glass. Sections the role may not use are not in the menu at all (US-003 AC6).
export function Shell() {
  const { t } = useT();
  const { user, forbidden, setForbidden } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [account, setAccount] = useState(false);
  const [more, setMore] = useState(false);
  const [chrome, setChrome] = useState<FormChrome | null>(null);
  const closeAccount = useCallback(() => setAccount(false), []);

  useEffect(() => {
    setForbidden(false);
    setMore(false);
    setAccount(false);
  }, [pathname, setForbidden]);

  if (!user) return null;
  if (user.must_change_password) return <ChangePassword />;
  const items = navFor(user.role);
  const tabs = items.filter((i) => !i.more);
  const moreItems = items.filter((i) => i.more);
  const inMore = moreItems.some((i) => pathname === i.path || pathname.startsWith(`${i.path}/`));
  const blocked = forbidden || (knownRoute(pathname) && !canAccess(user.role, pathname));

  const accountButton = (
    <button
      type="button"
      className="btn ic"
      data-acct
      data-test="account"
      aria-label={t('nav.account')}
      aria-haspopup="dialog"
      aria-expanded={account}
      onClick={() => setAccount((v) => !v)}
    >
      <Icon name="ph-user" />
    </button>
  );

  return (
    <ChromeContext.Provider value={setChrome}>
      <div className={`app${chrome ? ' frm' : ''}`}>
        <nav className="tnav on-desk on-dark" aria-label={t('nav.main')} data-test="nav-desktop">
          <span className="brand">
            <Mark />
            <span>{t('app.name')}</span>
          </span>
          {items.map((i) => (
            <NavLink key={i.path} to={i.path} className="n" data-test="menu-item">
              {t(i.labelKey)}
            </NavLink>
          ))}
          <span className="sp" />
          {canAddAsset(user.role) && (
            <Link className="btn pri inv" to="/assets/new" data-test="add-asset">
              <Icon name="ph-plus" />
              <span>{t('action.add_asset')}</span>
            </Link>
          )}
          <LangSwitch />
          {accountButton}
        </nav>

        <header className={`hdr on-phone${chrome ? ' pu' : ''}`}>
          {chrome ? (
            <button type="button" className="btn ic" aria-label={t('action.back')} onClick={() => navigate(chrome.backTo)}>
              <Icon name="ph-arrow-left" flip />
            </button>
          ) : (
            <Mark label={t('app.name')} />
          )}
          <span className="sp" />
          <LangSwitch />
          {accountButton}
        </header>

        {account && <AccountMenu onClose={closeAccount} />}

        <div className="pg">
          <main className="main">{blocked ? <Forbidden /> : <Outlet />}</main>
        </div>

        {!chrome && (
          <nav className="bnav on-phone" aria-label={t('nav.main')} data-test="nav-phone">
            {tabs.map((i) => (
              <NavLink key={i.path} to={i.path}>
                <Icon name={i.icon} />
                <span>{t(i.labelKey)}</span>
              </NavLink>
            ))}
            {moreItems.length > 0 && (
              <a
                href="#more"
                aria-current={inMore || more ? 'page' : undefined}
                aria-haspopup="dialog"
                aria-expanded={more}
                data-test="more"
                onClick={(e) => {
                  e.preventDefault();
                  setMore((v) => !v);
                }}
              >
                <Icon name="ph-list" />
                <span>{t('nav.more')}</span>
              </a>
            )}
          </nav>
        )}

        {more && !chrome && (
          <MoreMenu items={moreItems} onClose={() => setMore(false)} />
        )}
      </div>
    </ChromeContext.Provider>
  );
}

function MoreMenu({ items, onClose }: { items: ReturnType<typeof navFor>; onClose: () => void }) {
  const { t } = useT();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <section className="more gl2 on-phone" role="dialog" aria-labelledby="mh" data-test="more-menu">
      <div className="mh">
        <h2 id="mh">{t('nav.more')}</h2>
        <button type="button" className="btn ic" aria-label={t('action.close')} onClick={onClose}>
          <Icon name="ph-x" />
        </button>
      </div>
      <ul className="mlist">
        {items.map((i) => (
          <li key={i.path}>
            <Link className="mrow" to={i.path} data-test="menu-item">
              <span className="cb">
                <Icon name={i.icon} />
              </span>
              <span className="g">{t(i.labelKey)}</span>
              <Icon name="ph-caret-right" flip />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

// Guards the whole signed-in area. A visitor with no session goes to login and, after login, back to the
// page they asked for (US-001 AC5).
export function RequireAuth(): ReactElement {
  const { user, loading, loggedOut } = useAuth();
  const location = useLocation();
  const { t } = useT();
  if (loading) return <div className="boot" role="status" aria-busy="true" data-test="state-loading" aria-label={t('loading')} />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search, ended: !loggedOut }} />;
  return <Shell />;
}
