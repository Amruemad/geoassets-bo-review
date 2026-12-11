// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ADMIN, installApi, me, renderApp, useLang } from './helpers';

const U = (over: Record<string, unknown>) => ({
  id: 10, username: 'de2', full_name: 'فهد الغامدي', role: 'data_entry', active: true, geofence_on: false, language: 'ar', districts: [], ...over,
});
const DISTRICTS = [
  { id: 101, layer: 'district', code: 'a', muni_code: 'm', name_ar: 'العليا', name_en: 'Al Olaya', parent_code: 'x' },
  { id: 102, layer: 'district', code: 'b', muni_code: 'm', name_ar: 'الملز', name_en: 'Al Malaz', parent_code: 'x' },
  { id: 103, layer: 'district', code: 'c', muni_code: 'm', name_ar: 'حي الاختبار', name_en: 'حي الاختبار', parent_code: 'x' },
];

const base = (users: unknown[]) => ({
  ...me(ADMIN),
  'GET /api/users': () => ({ json: { users } }),
  'GET /api/boundaries': () => ({ json: { boundaries: DISTRICTS } }),
  'GET /api/boundaries/status': () => ({ json: { loaded: true, counts: { district: 3 }, loaded_at: null } }),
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

  it('shows the geofencing summary for a Data Entry user', async () => {
    installApi(base([U({ geofence_on: true, districts: [{ id: 101, name_ar: 'العليا', name_en: 'Al Olaya' }, { id: 102, name_ar: 'الملز', name_en: 'Al Malaz' }] })]));
    renderApp('/users');
    await waitFor(() => expect(document.body.textContent).toContain('Geofencing on: 2 districts'));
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

  it('shows the geofencing section only for a Data Entry role (D-030)', async () => {
    await openNew();
    expect(screen.queryByTestId('geofence')).toBeNull();
    pick('Viewer');
    expect(screen.queryByTestId('geofence')).toBeNull();
    pick('Data Entry');
    expect(screen.getByTestId('geofence')).toBeTruthy();
    pick('System Administrator');
    expect(screen.queryByTestId('geofence')).toBeNull();
  });

  it('starts with geofencing off, and the district picker appears only when the switch is on', async () => {
    await openNew();
    pick('Data Entry');
    expect((screen.getByTestId('geofence-switch') as HTMLInputElement).checked).toBe(false);
    expect(screen.queryByTestId('district-picker')).toBeNull();
    fireEvent.click(screen.getByTestId('geofence-switch'));
    expect(screen.getByTestId('district-picker')).toBeTruthy();
  });

  it('refuses geofencing on with no district: msg.select_district, nothing sent (US-037, D-049)', async () => {
    const calls = await openNew();
    type('full-name', 'Sara K');
    type('username', 'sara.k');
    type('password', 'Start2026');
    pick('Data Entry');
    fireEvent.click(screen.getByTestId('geofence-switch'));
    fireEvent.click(screen.getAllByTestId('save')[0]!);
    await waitFor(() => expect(document.body.textContent).toContain('Select at least one district.'));
    expect(calls.filter((c) => c.method === 'POST')).toHaveLength(0);
  });

  it('creates a geofenced Data Entry user with the chosen districts, as ids', async () => {
    const calls = await openNew();
    type('full-name', 'Sara K');
    type('username', 'Sara.K');
    type('password', 'Start2026');
    pick('Data Entry');
    fireEvent.click(screen.getByTestId('geofence-switch'));
    const picker = screen.getByTestId('district-picker');
    await waitFor(() => expect(within(picker).getByLabelText('Al Olaya')).toBeTruthy());
    fireEvent.click(within(picker).getByLabelText('Al Olaya'));
    fireEvent.click(within(picker).getByLabelText('Al Malaz'));
    expect(screen.getAllByTestId('district-chip')).toHaveLength(2);
    fireEvent.click(screen.getAllByTestId('save')[0]!);
    await waitFor(() => expect(calls.some((c) => c.method === 'POST' && c.path === '/api/users')).toBe(true));
    expect(calls.find((c) => c.method === 'POST')?.body).toEqual({
      full_name: 'Sara K', username: 'sara.k', password: 'Start2026', role: 'data_entry', geofence_on: true, districts: [101, 102],
    });
  });

  it('a Viewer is created without geofencing fields set to on', async () => {
    const calls = await openNew();
    type('full-name', 'Sami');
    type('username', 'sami');
    type('password', 'Start2026');
    pick('Viewer');
    fireEvent.click(screen.getAllByTestId('save')[0]!);
    await waitFor(() => expect(calls.some((c) => c.method === 'POST')).toBe(true));
    expect(calls.find((c) => c.method === 'POST')?.body).toMatchObject({ role: 'viewer', geofence_on: false, districts: [] });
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

describe('district picker with a repeated name', () => {
  it('shows the municipality under a district name that exists in more than one municipality', async () => {
    const twins = [
      { id: 201, layer: 'district', code: 'x1', muni_code: '10501', name_ar: 'الروضة', name_en: 'Al Rawdah', parent_code: 'p' },
      { id: 202, layer: 'district', code: 'x2', muni_code: '10506', name_ar: 'الروضة', name_en: 'Al Rawdah', parent_code: 'p' },
      { id: 203, layer: 'district', code: 'x3', muni_code: '10501', name_ar: 'العليا', name_en: 'Al Olaya', parent_code: 'p' },
    ];
    const munis = [
      { id: 1, layer: 'municipality', code: '10501', name_ar: 'بلدية الدمام', name_en: 'Dammam Municipality' },
      { id: 2, layer: 'municipality', code: '10506', name_ar: 'بلدية الخبر', name_en: 'Al Khobar Municipality' },
    ];
    installApi({
      ...base([]),
      'GET /api/boundaries': (r) => ({ json: { boundaries: r.path.includes('municipality') ? munis : twins } }),
    });
    renderApp('/users/new');
    await screen.findByTestId('full-name');
    pick('Data Entry');
    fireEvent.click(screen.getByTestId('geofence-switch'));
    const picker = await screen.findByTestId('district-picker');
    await waitFor(() => expect(within(picker).getByText('Dammam Municipality')).toBeTruthy());
    expect(within(picker).getByText('Al Khobar Municipality')).toBeTruthy();
    // a name that is not repeated carries no municipality line
    expect(within(picker).getAllByText(/Municipality/)).toHaveLength(2);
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

  it('saves a changed role and turns geofencing off and clears districts when leaving Data Entry (D-049)', async () => {
    const calls = installApi({
      ...base([U({ id: 10, role: 'data_entry', geofence_on: true, districts: [{ id: 101, name_ar: 'العليا', name_en: 'Al Olaya' }] }), U({ id: 1, role: 'admin', username: 'admin1' })]),
      'PUT /api/users/10': () => ({ json: { user: U({ id: 10, role: 'viewer' }) } }),
    });
    renderApp('/users/10');
    await screen.findByTestId('geofence');
    pick('Viewer');
    fireEvent.click(screen.getAllByTestId('save')[0]!);
    await waitFor(() => expect(calls.some((c) => c.method === 'PUT' && c.path === '/api/users/10')).toBe(true));
    expect(calls.find((c) => c.method === 'PUT')?.body).toEqual({ role: 'viewer', geofence_on: false, districts: [] });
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

  it('boundaries not loaded: the switch and the picker are disabled and the warning explains why', async () => {
    installApi({ ...base([U({ id: 10, geofence_on: true, districts: [{ id: 101, name_ar: 'العليا', name_en: 'Al Olaya' }] })]), 'GET /api/boundaries': () => ({ json: { boundaries: [] } }), 'GET /api/boundaries/status': () => ({ json: { loaded: false, counts: { district: 0 }, loaded_at: null } }) });
    renderApp('/users/10');
    const warn = await screen.findByTestId('state-error');
    expect(warn.textContent).toContain('boundaries are not available');
    expect((screen.getByTestId('geofence-switch') as HTMLInputElement).disabled).toBe(true);
  });
});
