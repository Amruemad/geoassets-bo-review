// D-075, D-082: System follows the device, Light and Dark override. The choice is saved on this device only
// (localStorage); it is never sent to the server.
export type ThemePref = 'system' | 'light' | 'dark';
export type Theme = 'light' | 'dark';

const STORAGE_KEY = 'ga-theme';
const PREFS: readonly ThemePref[] = ['system', 'light', 'dark'];

export function resolveTheme(pref: ThemePref, deviceIsDark: boolean): Theme {
  if (pref === 'system') return deviceIsDark ? 'dark' : 'light';
  return pref;
}

export function getThemePref(): ThemePref {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return PREFS.includes(value as ThemePref) ? (value as ThemePref) : 'system';
  } catch {
    return 'system';
  }
}

function deviceQuery(): MediaQueryList | null {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-color-scheme: dark)')
    : null;
}

export function applyTheme(): void {
  const pref = getThemePref();
  const root = document.documentElement;
  root.dataset.theme = resolveTheme(pref, deviceQuery()?.matches === true);
  root.dataset.pref = pref;
}

const listeners = new Set<() => void>();
let watching = false;

// System keeps following the device while the page is open.
function watchDevice(): void {
  if (watching) return;
  const mq = deviceQuery();
  if (!mq) return;
  watching = true;
  mq.addEventListener('change', () => {
    if (getThemePref() === 'system') {
      applyTheme();
      listeners.forEach((fn) => fn());
    }
  });
}

export function setThemePref(pref: ThemePref): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, pref);
  } catch {
    // private mode: the choice then lasts only until the page closes
  }
  watchDevice();
  applyTheme();
  listeners.forEach((fn) => fn());
}

export function initTheme(): void {
  watchDevice();
  applyTheme();
}

export function subscribeTheme(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
