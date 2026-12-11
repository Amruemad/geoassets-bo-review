// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ADMIN, installApi, loggedOut, renderApp, useLang } from './helpers';

beforeEach(async () => {
  window.localStorage.clear();
  window.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
  await useLang('en');
});
afterEach(cleanup);

function type(testId: string, value: string) {
  fireEvent.change(screen.getByTestId(testId), { target: { value } });
}

describe('login (US-001, US-008)', () => {
  it('a visitor to /login sees the form without the session-ended message', async () => {
    installApi(loggedOut);
    renderApp('/login');
    expect(await screen.findByTestId('login-form')).toBeTruthy();
    expect(screen.queryByTestId('session-ended')).toBeNull();
  });

  it('a wrong login shows the one message that never says which field was wrong (US-001 AC3)', async () => {
    installApi({ ...loggedOut, 'POST /api/auth/login': () => ({ status: 401, json: { code: 'msg.login_failed', message: 'x' } }) });
    renderApp('/login');
    await screen.findByTestId('login-form');
    type('username', 'de1');
    type('password', 'wrong');
    fireEvent.click(screen.getByTestId('login-submit'));
    expect((await screen.findByTestId('login-error')).textContent).toBe('Incorrect username or password.');
    expect(screen.queryByTestId('locked-message')).toBeNull();
  });

  it('a locked username shows the locked message (429)', async () => {
    installApi({ ...loggedOut, 'POST /api/auth/login': () => ({ status: 429, json: { code: 'msg.account_locked', message: 'x' } }) });
    renderApp('/login');
    await screen.findByTestId('login-form');
    type('username', 'de1');
    type('password', 'x');
    fireEvent.click(screen.getByTestId('login-submit'));
    expect((await screen.findByTestId('locked-message')).textContent).toBe('Too many failed attempts. Try again in 15 minutes.');
  });

  it('while the request is open the button is busy and a second tap sends nothing', async () => {
    let release: (v: { json: unknown }) => void = () => {};
    const calls = installApi({
      ...loggedOut,
      'POST /api/auth/login': () => new Promise((r) => (release = r)),
    });
    renderApp('/login');
    await screen.findByTestId('login-form');
    type('username', 'admin1');
    type('password', 'Passw0rd1');
    fireEvent.click(screen.getByTestId('login-submit'));
    const busy = await screen.findByTestId('state-loading');
    expect(busy.getAttribute('aria-busy')).toBe('true');
    fireEvent.click(busy);
    expect(calls.filter((c) => c.path === '/api/auth/login')).toHaveLength(1);
    release({ json: { user: ADMIN } });
    await waitFor(() => expect(screen.queryByTestId('login-form')).toBeNull());
  });

  it('a good login sends the lower-case, trimmed username and lands on the map', async () => {
    const calls = installApi({ ...loggedOut, 'POST /api/auth/login': () => ({ json: { user: { ...ADMIN, language: 'en' } } }) });
    renderApp('/login');
    await screen.findByTestId('login-form');
    type('username', '  Admin1 ');
    type('password', 'Passw0rd1');
    fireEvent.click(screen.getByTestId('login-submit'));
    await waitFor(() => expect(screen.queryByTestId('login-form')).toBeNull());
    expect(calls.find((c) => c.path === '/api/auth/login')?.body).toEqual({ username: 'admin1', password: 'Passw0rd1' });
    expect(screen.getAllByTestId('menu-item').length).toBeGreaterThan(0);
  });

  it('after a redirect from a deep link, login returns the user to that page (US-001 AC5)', async () => {
    installApi({
      ...loggedOut,
      'POST /api/auth/login': () => ({ json: { user: ADMIN } }),
      'GET /api/users': () => ({ json: { users: [] } }),
    });
    renderApp('/users');
    await screen.findByTestId('login-form');
    type('username', 'admin1');
    type('password', 'Passw0rd1');
    fireEvent.click(screen.getByTestId('login-submit'));
    expect(await screen.findByTestId('add-user')).toBeTruthy();
  });

  it('the show-password button toggles the field type and its label', async () => {
    installApi(loggedOut);
    renderApp('/login');
    await screen.findByTestId('login-form');
    const field = screen.getByTestId('password') as HTMLInputElement;
    const toggle = screen.getByTestId('show-password');
    expect(field.type).toBe('password');
    expect(toggle.getAttribute('aria-label')).toBe('Show password');
    fireEvent.click(toggle);
    expect(field.type).toBe('text');
    expect(toggle.getAttribute('aria-label')).toBe('Hide password');
  });

  it('shows the language and theme switches before login (FR-052)', async () => {
    installApi(loggedOut);
    renderApp('/login');
    await screen.findByTestId('login-form');
    expect(screen.getByTestId('language-switch')).toBeTruthy();
    expect(screen.getByTestId('theme-switch')).toBeTruthy();
  });
});
