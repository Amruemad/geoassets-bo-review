// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ADMIN, installApi, me, renderApp, useLang } from './helpers';

const U = (over: Record<string, unknown>) => ({
  id: 10, username: 'sami', full_name: 'فهد الغامدي', role: 'viewer', active: true, language: 'ar', ...over,
});
const base = (users: unknown[]) => ({
  ...me(ADMIN),
  'GET /api/users': () => ({ json: { users } }),
});

beforeEach(async () => {
  window.localStorage.clear();
  window.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
  await useLang('en');
});
afterEach(cleanup);

const type = (id: string, value: string) => fireEvent.change(screen.getByTestId(id), { target: { value } });
const pick = (role: string) => fireEvent.click(screen.getByRole('radio', { name: new RegExp(role) }));

describe('users list (US-004)', () => {
  it('shows one row per user, with a name that contains HTML as literal text (US-004 AC7)', async () => {
    installApi(base([U({ id: 1, username: 'admin1', full_name: 'نورة', role: 'admin' }), U({ id: 11, username: 'sara.k', full_name: '<b>Sara</b>', active: false })]));
    renderApp('/users');
    await waitFor(() => expect(screen.getAllByTestId('user-row').length).toBeGreaterThan(0));
    const text = document.body.textContent ?? '';
    expect(text).toContain('<b>Sara</b>');
    expect(document.querySelector('b b, bdi b')).toBeNull();
    expect(text).toContain('Deactivated');
  });

  it('lists only the two roles and no geofencing column', async () => {
    installApi(base([U({ id: 1, username: 'admin1', role: 'admin' }), U({ id: 11, username: 'sara.k' })]));
    renderApp('/users');
    await waitFor(() => expect(screen.getAllByTestId('user-row').length).toBeGreaterThan(0));
    const text = document.body.textContent ?? '';
    expect(text).toContain('System Administrator');
    expect(text).toContain('Viewer');
    expect(text).not.toMatch(/Data Entry|Geofenc/);
  });

  it('shows the loading state, then an error with Try again when the list fails', async () => {
    installApi({ ...base([]), 'GET /api/users': () => ({ status: 500, json: { code: 'msg.server_error', message: 'x' } }) });
    renderApp('/users');
    expect(await screen.findByTestId('state-error')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeTruthy();
  });
});

describe('create user (US-004, US-037)', () => {
  async function openNew() {
    const calls = installApi({ ...base([U({ id: 1, role: 'admin', username: 'admin1' })]), 'POST /api/users': (r) => ({ status: 201, json: { user: U({ id: 20, ...(r.body as object) }) } }) });
    renderApp('/users/new');
    await screen.findByTestId('full-name');
    return calls;
  }

  it('does not send anything while required fields are empty, and shows the errors', async () => {
    const calls = await openNew();
    fireEvent.click(screen.getAllByTestId('save')[0]!);
    await waitFor(() => expect(document.body.textContent).toContain('This field is required.'));
    expect(calls.filter((c) => c.method === 'POST')).toHaveLength(0);
  });

  it('offers System Administrator and Viewer only, with no geofencing section', async () => {
    await openNew();
    expect(screen.getAllByRole('radio').map((r) => (r as HTMLInputElement).value)).toEqual(['admin', 'viewer']);
    expect(screen.queryByTestId('geofence')).toBeNull();
    expect(screen.queryByTestId('geofence-switch')).toBeNull();
    expect(document.body.textContent).not.toMatch(/Data Entry|district/i);
  });

  it('creates an administrator with exactly username, name, role and password', async () => {
    const calls = await openNew();
    type('full-name', 'Sara K');
    type('username', 'Sara.K');
    type('password', 'Start2026');
    pick('System Administrator');
    fireEvent.click(screen.getAllByTestId('save')[0]!);
    await waitFor(() => expect(calls.some((c) => c.method === 'POST' && c.path === '/api/users')).toBe(true));
    expect(calls.find((c) => c.method === 'POST')?.body).toEqual({ full_name: 'Sara K', username: 'sara.k', password: 'Start2026', role: 'admin' });
  });

  it('creates a Viewer with exactly username, name, role and password', async () => {
    const calls = await openNew();
    type('full-name', 'Sami');
    type('username', 'sami');
    type('password', 'Start2026');
    pick('Viewer');
    fireEvent.click(screen.getAllByTestId('save')[0]!);
    await waitFor(() => expect(calls.some((c) => c.method === 'POST')).toBe(true));
    expect(calls.find((c) => c.method === 'POST')?.body).toEqual({ full_name: 'Sami', username: 'sami', password: 'Start2026', role: 'viewer' });
  });

  it('shows the server field error under the field when the username is taken (422)', async () => {
    installApi({
      ...base([]),
      'POST /api/users': () => ({ status: 422, json: { code: 'msg.username_taken', message: 'x', field: 'username', errors: [{ field: 'username', code: 'msg.username_taken', message: 'x' }] } }),
    });
    renderApp('/users/new');
    await screen.findByTestId('full-name');
    type('full-name', 'Sara K');
    type('username', 'taken');
    type('password', 'Start2026');
    pick('Viewer');
    fireEvent.click(screen.getAllByTestId('save')[0]!);
    await waitFor(() => expect(document.body.textContent).toContain('This username is already used.'));
    expect(screen.getByTestId('username').getAttribute('aria-invalid')).toBe('true');
  });
});

describe('edit user (US-005, US-006, US-007)', () => {
  it('last active admin: the roles are disabled with the reason and Deactivate is not offered (US-005 AC3)', async () => {
    installApi({ ...base([U({ id: 1, username: 'admin1', role: 'admin', full_name: 'نورة' })]), 'GET /api/users/1': () => ({ json: {} }) });
    renderApp('/users/1');
    expect(await screen.findByTestId('last-admin-note')).toBeTruthy();
    for (const radio of screen.getAllByRole('radio')) expect((radio as HTMLInputElement).disabled).toBe(true);
    expect(screen.queryByTestId('deactivate')).toBeNull();
    expect(screen.getByTestId('reset-password')).toBeTruthy();
  });

  it('a second admin lets the first change role', async () => {
    installApi(base([U({ id: 1, username: 'admin1', role: 'admin', full_name: 'نورة' }), U({ id: 2, username: 'admin2', role: 'admin', full_name: 'علي' })]));
    renderApp('/users/1');
    await screen.findByTestId('reset-password');
    expect(screen.queryByTestId('last-admin-note')).toBeNull();
    expect(screen.getByTestId('deactivate')).toBeTruthy();
  });

  it('saves a changed role and sends the role only', async () => {
    const calls = installApi({
      ...base([U({ id: 10, role: 'admin' }), U({ id: 1, role: 'admin', username: 'admin1' })]),
      'PUT /api/users/10': () => ({ json: { user: U({ id: 10, role: 'viewer' }) } }),
    });
    renderApp('/users/10');
    await screen.findByTestId('reset-password');
    pick('Viewer');
    fireEvent.click(screen.getAllByTestId('save')[0]!);
    await waitFor(() => expect(calls.some((c) => c.method === 'PUT' && c.path === '/api/users/10')).toBe(true));
    expect(calls.find((c) => c.method === 'PUT')?.body).toEqual({ role: 'viewer' });
  });

  it('reset password: the dialog sends the new password to the server', async () => {
    const calls = installApi({ ...base([U({ id: 10 }), U({ id: 1, role: 'admin', username: 'admin1' })]), 'POST /api/users/10/password': () => ({ json: { ok: true } }) });
    renderApp('/users/10');
    fireEvent.click(await screen.findByTestId('reset-password'));
    const dlg = await screen.findByTestId('reset-dialog');
    fireEvent.change(within(dlg).getByTestId('new-password'), { target: { value: 'Newpass2026' } });
    fireEvent.click(within(dlg).getByTestId('confirm-reset'));
    await waitFor(() => expect(calls.find((c) => c.path === '/api/users/10/password')?.body).toEqual({ password: 'Newpass2026' }));
  });

  it('reset password with a weak password shows msg.password_rule and sends nothing', async () => {
    const calls = installApi({ ...base([U({ id: 10 }), U({ id: 1, role: 'admin', username: 'admin1' })]) });
    renderApp('/users/10');
    fireEvent.click(await screen.findByTestId('reset-password'));
    const dlg = await screen.findByTestId('reset-dialog');
    fireEvent.change(within(dlg).getByTestId('new-password'), { target: { value: 'short' } });
    fireEvent.click(within(dlg).getByTestId('confirm-reset'));
    await waitFor(() => expect(within(dlg).getByTestId('new-password').getAttribute('aria-invalid')).toBe('true'));
    expect(calls.filter((c) => c.method === 'POST')).toHaveLength(0);
  });

  it('deactivate: asks first, focuses Cancel, and then sends active:false', async () => {
    const calls = installApi({ ...base([U({ id: 10 }), U({ id: 1, role: 'admin', username: 'admin1' })]), 'PUT /api/users/10': () => ({ json: { user: U({ id: 10, active: false }) } }) });
    renderApp('/users/10');
    fireEvent.click(await screen.findByTestId('deactivate'));
    const dlg = await screen.findByTestId('deactivate-dialog');
    expect(document.activeElement?.textContent).toBe('Cancel');
    expect(calls.filter((c) => c.method === 'PUT')).toHaveLength(0);
    fireEvent.click(within(dlg).getByTestId('confirm-deactivate'));
    await waitFor(() => expect(calls.find((c) => c.method === 'PUT')?.body).toMatchObject({ active: false }));
  });

  it('a deactivated user can be reactivated', async () => {
    const calls = installApi({ ...base([U({ id: 10, active: false }), U({ id: 1, role: 'admin', username: 'admin1' })]), 'PUT /api/users/10': () => ({ json: { user: U({ id: 10 }) } }) });
    renderApp('/users/10');
    fireEvent.click(await screen.findByTestId('reactivate'));
    await waitFor(() => expect(calls.find((c) => c.method === 'PUT')?.body).toMatchObject({ active: true }));
  });
});
