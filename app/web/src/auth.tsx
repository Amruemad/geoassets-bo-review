import type { Role } from '@geoassets/shared';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { api, setApiHandlers } from './api';
import i18n, { LANG_KEY, type Lang } from './i18n';
import { clearFilters } from './pages/assets/filterStore';

export interface User {
  id: number;
  username: string;
  full_name: string;
  role: Role;
  language: Lang;
  must_change_password?: boolean;
}

interface AuthValue {
  user: User | null;
  /** The first "who am I" call is still running. */
  loading: boolean;
  /** The user chose Log out (so the login screen does not say that a session ended). */
  loggedOut: boolean;
  /** A page was answered with 403: the shell shows the no-permission page in its place. */
  forbidden: boolean;
  setForbidden: (value: boolean) => void;
  login: (username: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
  /** Changes the current user's password and clears must_change_password. */
  changePassword: (currentPassword: string, newPassword: string) => Promise<User>;
  /** Changes the interface language and remembers it for this user (FR-052). */
  changeLanguage: (lang: Lang) => void;
}

const AuthContext = createContext<AuthValue | null>(null);

export function useAuth(): AuthValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth needs an AuthProvider');
  return value;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);
  const [loggedOut, setLoggedOut] = useState(false);

  useEffect(() => {
    setApiHandlers({ onUnauthorized: () => setUser(null), onForbidden: () => setForbidden(true) });
    let alive = true;
    api<{ user: User }>('/api/auth/me', { quiet401: true })
      .then((r) => alive && setUser(r.user))
      .catch(() => alive && setUser(null))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
      setApiHandlers({});
    };
  }, []);

  // Search and filters belong to the person who set them: whoever signs in next starts clean (US-020).
  // This also covers a session that ended on its own (a 401 sets the user to null).
  const hadUser = useRef(false);
  useEffect(() => {
    if (!user && hadUser.current) clearFilters();
    hadUser.current = user !== null;
  }, [user]);

  const changeLanguage = useCallback((lang: Lang) => {
    void i18n.changeLanguage(lang);
    if (user) {
      api('/api/auth/me/language', { method: 'PUT', body: { language: lang } }).catch(() => undefined);
    }
  }, [user]);

  const login = useCallback(async (username: string, password: string) => {
    const r = await api<{ user: User }>('/api/auth/login', {
      method: 'POST',
      body: { username: username.trim().toLowerCase(), password },
      quiet401: true,
    });
    // The device choice wins and is saved for the user; a new device takes the user's saved language.
    const stored = window.localStorage.getItem(LANG_KEY);
    if (stored === 'ar' || stored === 'en') {
      if (stored !== r.user.language) {
        api('/api/auth/me/language', { method: 'PUT', body: { language: stored } }).catch(() => undefined);
      }
    } else if (r.user.language !== i18n.language) {
      void i18n.changeLanguage(r.user.language);
    }
    setForbidden(false);
    setLoggedOut(false);
    setUser(r.user);
    return r.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api('/api/auth/logout', { method: 'POST' });
    } finally {
      setLoggedOut(true);
      setUser(null);
      setForbidden(false);
    }
  }, []);

  const changePassword = useCallback(async (currentPassword: string, newPassword: string) => {
    const r = await api<{ user: User }>('/api/auth/change-password', {
      method: 'POST',
      body: { current_password: currentPassword, new_password: newPassword },
    });
    setForbidden(false);
    setUser(r.user);
    return r.user;
  }, []);

  const value = useMemo(
    () => ({ user, loading, loggedOut, forbidden, setForbidden, login, logout, changePassword, changeLanguage }),
    [user, loading, loggedOut, forbidden, login, logout, changePassword, changeLanguage],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
