// @vitest-environment jsdom
import { cleanup, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ADMIN, DE, VIEWER, installApi, me, renderApp, useLang } from './helpers';

const ASSET = { id: 40, asset_no: 'GA-000040', name: 'Tree 01', category: { id: 2, name_ar: 'الأشجار', name_en: 'Trees' }, status: 'out', photos: [] };
const U = { id: 2, full_name: 'خالد الدوسري' };
const HISTORY = [
  { id: 5, at: '2026-12-10T08:00:00Z', action: 'restore', user: { id: 1, full_name: 'نورة العتيبي' }, changes: {}, nearby_confirmed: null },
  {
    id: 4, at: '2026-12-09T13:20:00Z', action: 'edit', user: U, nearby_confirmed: ['GA-000010'],
    changes: {
      name: { old: 'Tree 1', new: '<b>x</b>' },
      status: { old: 'good', new: 'out' },
      category_id: { old: { id: 2, name_ar: 'الأشجار', name_en: 'Trees' }, new: { id: 1, name_ar: 'أعمدة الإنارة', name_en: 'Street lights' } },
      latitude: { old: 26.420971, new: 26.4207 }, longitude: { old: 50.0888, new: 50.0888 },
      photos_added: ['x.jpg'], photos_removed: ['y.jpg'],
    },
  },
  {
    id: 1, at: '2026-12-07T05:40:00Z', action: 'create', user: U, nearby_confirmed: null,
    changes: {
      name: { old: null, new: 'Tree 1' }, category_id: { old: null, new: { id: 2, name_ar: 'الأشجار', name_en: 'Trees' } },
      status: { old: null, new: 'good' }, latitude: { old: null, new: 26.420971 }, longitude: { old: null, new: 50.0888 }, photos_added: ['a.jpg', 'b.jpg'],
    },
  },
  { id: 0, at: '2026-12-06T05:40:00Z', action: 'import', user: U, nearby_confirmed: null, changes: { name: { old: null, new: 'T' }, photos_added: [] } },
];
const api = (user: unknown, history: unknown = HISTORY) => ({
  ...me(user),
  'GET /api/assets/40': () => ({ json: { asset: ASSET } }),
  'GET /api/assets/40/history': () => ({ json: { history } }),
});

beforeEach(async () => {
  window.localStorage.clear();
  window.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
  await useLang('en');
});
afterEach(cleanup);

describe('change history (US-043, admin only)', () => {
  it('shows one entry per change, newest first, with who and when', async () => {
    installApi(api(ADMIN));
    renderApp('/assets/40/history');
    await waitFor(() => expect(screen.getAllByTestId('history-entry').length).toBe(4));
    const entries = screen.getAllByTestId('history-entry');
    expect(entries.map((e) => e.getAttribute('data-action'))).toEqual(['restore', 'edit', 'create', 'import']);
    expect(within(entries[1]!).getByText('Edited')).toBeTruthy();
    expect(entries[1]!.textContent).toContain('خالد الدوسري');
    expect(screen.getByText('Created by import')).toBeTruthy();
  });

  it('shows old and new value for each changed field, with a name containing HTML as literal text', async () => {
    installApi(api(ADMIN));
    renderApp('/assets/40/history');
    await waitFor(() => expect(screen.getAllByTestId('before-after').length).toBe(1));
    const edit = within(screen.getByTestId('before-after'));
    expect(edit.getByText('Tree 1')).toBeTruthy();
    expect(edit.getByText('<b>x</b>')).toBeTruthy();
    expect(screen.getByTestId('before-after').querySelector('b')).toBeNull();
    expect(edit.getByText('Good condition')).toBeTruthy();
    expect(edit.getByText('Out of service')).toBeTruthy();
    expect(edit.getByText('Street lights')).toBeTruthy();
    const text = screen.getByTestId('before-after').textContent ?? '';
    expect(text).toContain('26.420971, 50.088800');
    expect(text).toContain('26.420700, 50.088800');
    expect(edit.getByText('Photo added')).toBeTruthy();
    expect(edit.getByText('Photo removed')).toBeTruthy();
  });

  it('shows the nearby warning that the user confirmed (US-042 AC5)', async () => {
    installApi(api(ADMIN));
    renderApp('/assets/40/history');
    await waitFor(() => expect(screen.getByTestId('nearby-confirmed').textContent).toBe('Nearby warning confirmed: GA-000010'));
  });

  it('shows all initial values for a creation, and "No photo" for an import without photos', async () => {
    installApi(api(ADMIN));
    renderApp('/assets/40/history');
    await waitFor(() => expect(screen.getAllByTestId('history-entry').length).toBe(4));
    const created = within(screen.getAllByTestId('history-entry')[2]!);
    expect(created.getByText('2 photos')).toBeTruthy();
    expect(created.getByText('Good condition')).toBeTruthy();
    expect(within(screen.getAllByTestId('history-entry')[3]!).getByText('No photo')).toBeTruthy();
  });

  it('shows the error banner when the history cannot load', async () => {
    installApi({ ...api(ADMIN), 'GET /api/assets/40/history': () => ({ status: 500, json: { code: 'msg.server_error' } }) });
    renderApp('/assets/40/history');
    await waitFor(() => expect(screen.getByTestId('state-error')).toBeTruthy());
  });

  it('is not available to Data Entry or a Viewer: the no-permission page and no request', async () => {
    for (const user of [DE, VIEWER]) {
      const calls = installApi({ ...me(user) });
      renderApp('/assets/40/history');
      await waitFor(() => expect(screen.getByTestId('forbidden')).toBeTruthy());
      expect(calls.some((c) => c.path.includes('/history'))).toBe(false);
      cleanup();
    }
  });
});
