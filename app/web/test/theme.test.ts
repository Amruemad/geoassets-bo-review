// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { applyTheme, getThemePref, resolveTheme, setThemePref } from '../src/theme';

// D-075, D-082: System follows the device, Light and Dark override, saved on this device only.
// One device object for the whole file, like a real browser (the page watches it once).
const listeners = new Set<() => void>();
const mq = {
  matches: false,
  addEventListener: (_: string, fn: () => void) => listeners.add(fn),
  removeEventListener: (_: string, fn: () => void) => listeners.delete(fn),
};
window.matchMedia = (() => mq) as unknown as typeof window.matchMedia;

function stubDevice(dark: boolean) {
  mq.matches = dark;
  return {
    flip(next: boolean) {
      mq.matches = next;
      listeners.forEach((fn) => fn());
    },
  };
}

beforeEach(() => {
  window.localStorage.clear();
  document.documentElement.removeAttribute('data-theme');
});
afterEach(() => window.localStorage.clear());

describe('theme', () => {
  it('defaults to System', () => {
    stubDevice(false);
    expect(getThemePref()).toBe('system');
  });

  it('resolves System from the device and keeps explicit choices', () => {
    expect(resolveTheme('system', true)).toBe('dark');
    expect(resolveTheme('system', false)).toBe('light');
    expect(resolveTheme('light', true)).toBe('light');
    expect(resolveTheme('dark', false)).toBe('dark');
  });

  it('saves the choice in localStorage and sets data-theme', () => {
    stubDevice(false);
    setThemePref('dark');
    expect(window.localStorage.getItem('ga-theme')).toBe('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(getThemePref()).toBe('dark');
  });

  it('System follows the device after a change of the device setting', () => {
    const device = stubDevice(false);
    setThemePref('system');
    expect(document.documentElement.dataset.theme).toBe('light');
    device.flip(true);
    expect(document.documentElement.dataset.theme).toBe('dark');
  });

  it('ignores a stored value that is not a theme', () => {
    stubDevice(false);
    window.localStorage.setItem('ga-theme', 'purple');
    expect(getThemePref()).toBe('system');
    applyTheme();
    expect(document.documentElement.dataset.theme).toBe('light');
  });

  it('never sends the choice to the server (D-082, no API route)', () => {
    stubDevice(false);
    const calls: unknown[] = [];
    const real = globalThis.fetch;
    globalThis.fetch = ((...a: unknown[]) => (calls.push(a), Promise.reject(new Error('no network')))) as typeof fetch;
    setThemePref('light');
    globalThis.fetch = real;
    expect(calls).toHaveLength(0);
  });
});
