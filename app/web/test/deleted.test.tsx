// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ADMIN, DE, VIEWER, installApi, me, renderApp, useLang, type Recorded } from './helpers';

const ROW = (over: Record<string, unknown>) => ({
  id: 10, asset_no: 'GA-000010', name: 'Street light A', status: 'good', category: { id: 1, name_ar: 'أعمدة الإنارة', name_en: 'Street lights' },
  deleted_at: '2026-12-10T06:30:00Z', deleted_by: { id: 1, full_name: 'نورة العتيبي' }, ...over,
});
const list = (assets: unknown[]) => ({ json: { assets, total: assets.length, page: 1, page_size: 25 } });

beforeEach(async () => {
  window.localStorage.clear();
  window.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
  await useLang('en');
});
afterEach(cleanup);

describe('deleted assets (US-044, US-045, admin only)', () => {
  it('lists deleted assets with who deleted them and when', async () => {
    installApi({ ...me(ADMIN), 'GET /api/assets/deleted': () => list([ROW({}), ROW({ id: 11, asset_no: 'GA-000011', name: '<b>x</b>', status: 'out' })]) });
    renderApp('/deleted');
    await waitFor(() => expect(screen.getAllByTestId('deleted-row').length).toBeGreaterThan(0));
    expect(document.body.textContent).toContain('<b>x</b>');
    expect(document.body.textContent).toMatch(/Deleted by نورة العتيبي on/);
    expect(screen.getByTestId('result-count').textContent).toBe('2 assets');
  });

  it('searches by number with Western digits', async () => {
    const calls = installApi({ ...me(ADMIN), 'GET /api/assets/deleted': () => list([ROW({})]) });
    renderApp('/deleted');
    await waitFor(() => expect(screen.getAllByTestId('deleted-row').length).toBeGreaterThan(0));
    fireEvent.change(within(screen.getByTestId('search')).getByRole('searchbox'), { target: { value: 'GA-000010' } });
    await waitFor(() => expect(calls.some((c) => c.path.includes('q=GA-000010'))).toBe(true));
  });

  it('shows the empty message when nothing is deleted', async () => {
    installApi({ ...me(ADMIN), 'GET /api/assets/deleted': () => list([]) });
    renderApp('/deleted');
    await waitFor(() => expect(screen.getByTestId('state-empty').textContent).toBe('No deleted assets.'));
  });

  it('shows the error banner when loading fails', async () => {
    installApi({ ...me(ADMIN), 'GET /api/assets/deleted': () => ({ status: 500, json: { code: 'msg.server_error' } }) });
    renderApp('/deleted');
    await waitFor(() => expect(screen.getByTestId('state-error')).toBeTruthy());
  });

  it('restores through a confirmation: Cancel is focused, Confirm posts, the row goes and a toast shows', async () => {
    let rows = [ROW({})];
    const calls = installApi({
      ...me(ADMIN),
      'GET /api/assets/deleted': () => list(rows),
      'POST /api/assets/10/restore': () => {
        rows = [];
        return { json: { asset: {} } };
      },
    });
    renderApp('/deleted');
    await waitFor(() => expect(screen.getAllByTestId('restore').length).toBeGreaterThan(0));
    fireEvent.click(screen.getAllByTestId('restore')[0]!);
    const dlg = within(screen.getByTestId('restore-dialog'));
    expect(document.activeElement).toBe(dlg.getByTestId('cancel'));
    expect(dlg.getByTestId('dialog-asset').textContent).toBe('GA-000010 · Street light A');
    fireEvent.click(dlg.getByTestId('confirm'));
    await waitFor(() => expect(screen.getByTestId('toast').textContent).toBe('Asset restored.'));
    await waitFor(() => expect(screen.getByTestId('state-empty')).toBeTruthy());
    expect(calls.some((c: Recorded) => c.method === 'POST' && c.path === '/api/assets/10/restore')).toBe(true);
  });

  it('is not available to Data Entry or a Viewer: no menu item, the no-permission page, no request', async () => {
    for (const user of [DE, VIEWER]) {
      const calls = installApi({ ...me(user) });
      renderApp('/deleted');
      await waitFor(() => expect(screen.getByTestId('forbidden')).toBeTruthy());
      expect(calls.some((c) => c.path.startsWith('/api/assets/deleted'))).toBe(false);
      expect(screen.queryAllByTestId('menu-item').some((e) => e.getAttribute('href') === '/deleted')).toBe(false);
      cleanup();
    }
  });
});
