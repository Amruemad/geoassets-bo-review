// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ADMIN, installApi, me, renderApp, useLang } from './helpers';

beforeEach(async () => {
  window.localStorage.clear();
  document.documentElement.removeAttribute('data-theme');
  window.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
  await useLang('en');
});
afterEach(cleanup);

async function openAccount() {
  renderApp('/map');
  const buttons = await screen.findAllByTestId('account');
  fireEvent.click(buttons[0]!);
  return screen.findByTestId('account-menu');
}

describe('account menu (US-002, US-052)', () => {
  it('shows name, username and role, a theme switch, the language switch and Log out', async () => {
    installApi(me(ADMIN));
    const menu = await openAccount();
    expect(menu.textContent).toContain('admin1');
    expect(menu.textContent).toContain('System Administrator');
    expect(screen.getByTestId('theme-switch')).toBeTruthy();
    expect(screen.getByTestId('logout')).toBeTruthy();
  });

  it('the theme switch applies and remembers the choice, and marks the selected option with a check (D-082)', async () => {
    installApi(me(ADMIN));
    await openAccount();
    const sw = screen.getByTestId('theme-switch');
    const dark = Array.from(sw.querySelectorAll('button')).find((b) => b.textContent?.includes('Dark'))!;
    fireEvent.click(dark);
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(window.localStorage.getItem('ga-theme')).toBe('dark');
    expect(dark.getAttribute('aria-pressed')).toBe('true');
    expect(dark.querySelector('.ck')).toBeTruthy();
  });

  it('the theme labels in Arabic are تلقائي, فاتح and داكن (D-082)', async () => {
    await useLang('ar');
    installApi(me(ADMIN));
    await openAccount();
    const text = screen.getByTestId('theme-switch').textContent;
    expect(text).toContain('تلقائي');
    expect(text).toContain('فاتح');
    expect(text).toContain('داكن');
  });

  it('switching language flips the document direction and is remembered; it also tells the server', async () => {
    const calls = installApi({ ...me(ADMIN), 'PUT /api/auth/me/language': () => ({ json: { user: ADMIN } }) });
    await openAccount();
    const group = screen.getAllByTestId('language-switch')[0]!;
    const arabic = Array.from(group.querySelectorAll('button')).find((b) => b.getAttribute('lang') === 'ar')!;
    fireEvent.click(arabic);
    expect(document.documentElement.dir).toBe('rtl');
    expect(document.documentElement.lang).toBe('ar');
    expect(window.localStorage.getItem('ga-lang')).toBe('ar');
    await waitFor(() => expect(calls.some((c) => c.method === 'PUT' && c.path === '/api/auth/me/language' && (c.body as { language: string }).language === 'ar')).toBe(true));
  });

  it('Log out calls the server and goes to the login screen', async () => {
    const calls = installApi({ ...me(ADMIN), 'POST /api/auth/logout': () => ({ json: { ok: true } }) });
    await openAccount();
    fireEvent.click(screen.getByTestId('logout'));
    expect(await screen.findByTestId('login-form')).toBeTruthy();
    expect(calls.some((c) => c.method === 'POST' && c.path === '/api/auth/logout')).toBe(true);
  });

  it('Escape closes the menu', async () => {
    installApi(me(ADMIN));
    await openAccount();
    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByTestId('account-menu')).toBeNull());
  });
});
