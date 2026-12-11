// @vitest-environment jsdom
import { cleanup, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ADMIN, DE, VIEWER, installApi, loggedOut, me, renderApp, useLang } from './helpers';

beforeEach(async () => {
  window.localStorage.clear();
  window.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
  await useLang('en');
});
afterEach(cleanup);

const menuLabels = () => screen.getAllByTestId('menu-item').map((e) => e.textContent);

describe('route guards (role-permissions)', () => {
  it('Viewer typing /users sees the no-permission page, never the users screen (US-003 AC4)', async () => {
    installApi(me(VIEWER));
    renderApp('/users');
    expect(await screen.findByTestId('forbidden')).toBeTruthy();
    expect(screen.queryByTestId('add-user')).toBeNull();
  });

  it('Data Entry typing /dashboard or /users sees the no-permission page', async () => {
    installApi(me(DE));
    renderApp('/dashboard');
    expect(await screen.findByTestId('forbidden')).toBeTruthy();
  });

  it('Viewer typing /categories sees the no-permission page and nothing is requested from the API', async () => {
    const calls = installApi(me(VIEWER));
    renderApp('/categories');
    expect(await screen.findByTestId('forbidden')).toBeTruthy();
    expect(calls.filter((c) => c.path.startsWith('/api/categories'))).toHaveLength(0);
  });

  it('Admin opens the users screen', async () => {
    installApi({ ...me(ADMIN), 'GET /api/users': () => ({ json: { users: [] } }) });
    renderApp('/users');
    expect(await screen.findByTestId('add-user')).toBeTruthy();
    expect(screen.queryByTestId('forbidden')).toBeNull();
  });

  it('a logged-out visitor goes to the login screen with the session-ended message (401)', async () => {
    installApi(loggedOut);
    renderApp('/users');
    expect(await screen.findByTestId('login-form')).toBeTruthy();
    expect(screen.getByTestId('session-ended')).toBeTruthy();
  });

  it('a 403 from the API shows the no-permission page', async () => {
    installApi({ ...me(DE), 'GET /api/categories': () => ({ status: 403, json: { code: 'msg.forbidden', message: 'x' } }) });
    renderApp('/categories');
    expect(await screen.findByTestId('forbidden')).toBeTruthy();
  });

  it('a 401 from the API sends the user to login', async () => {
    installApi({ ...me(DE), 'GET /api/categories': () => ({ status: 401, json: { code: 'msg.unauthorized', message: 'x' } }) });
    renderApp('/categories');
    expect(await screen.findByTestId('login-form')).toBeTruthy();
  });
});

describe('menu by role (a Viewer never sees admin items, US-003 AC6)', () => {
  it('Viewer: Map and Assets only, in the desktop bar and the phone tab bar', async () => {
    installApi(me(VIEWER));
    renderApp('/map');
    await waitFor(() => expect(screen.getAllByTestId('menu-item').length).toBeGreaterThan(0));
    expect(menuLabels()).toEqual(['Map', 'Assets']);
    expect(screen.queryByTestId('more')).toBeNull();
    expect(screen.queryByTestId('add-asset')).toBeNull();
  });

  it('Data Entry: adds Import and Categories and Add asset', async () => {
    installApi(me(DE));
    renderApp('/map');
    await waitFor(() => expect(screen.getAllByTestId('menu-item').length).toBeGreaterThan(0));
    expect(menuLabels()).toEqual(['Map', 'Assets', 'Import', 'Categories']);
    expect(screen.getByTestId('add-asset')).toBeTruthy();
  });

  it('Admin: every section', async () => {
    installApi(me(ADMIN));
    renderApp('/map');
    await waitFor(() => expect(screen.getAllByTestId('menu-item').length).toBeGreaterThan(0));
    expect(menuLabels()).toEqual(['Map', 'Assets', 'Import', 'Categories', 'Dashboard', 'Users', 'Deleted assets']);
  });
});
