// @vitest-environment jsdom
import { cleanup, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ADMIN, VIEWER, installApi, me, renderApp, useLang } from './helpers';

const DATA = {
  total: 10,
  by_status: { good: 6, maint: 3, out: 1 },
  categories: [
    { id: 1, name_ar: 'أعمدة الإنارة', name_en: 'Street lights', count: 6 },
    { id: 2, name_ar: 'الأشجار', name_en: 'Trees', count: 4 },
    { id: 3, name_ar: 'حاويات', name_en: 'Bins', count: 0 },
  ],
};

beforeEach(async () => {
  window.localStorage.clear();
  window.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
  await useLang('en');
});
afterEach(cleanup);

const dash = (data: Record<string, unknown> = DATA) => ({
  'GET /api/dashboard': () => ({ json: data }),
});

describe('dashboard (US-032, V2-T7)', () => {
  it('shows total KPI, status donut, and category bars only (no monthly, recent, map, or 30-day panels)', async () => {
    installApi({ ...me(ADMIN), ...dash() });
    renderApp('/dashboard');
    await waitFor(() => expect(screen.getByTestId('kpi-total')).toBeTruthy());
    expect(screen.getByTestId('kpi-total').textContent).toContain('10');
    expect(screen.getByTestId('chart-status')).toBeTruthy();
    expect(screen.getByTestId('chart-category')).toBeTruthy();
    expect(screen.queryByTestId('kpi-added')).toBeNull();
    expect(screen.queryByTestId('panel-monthly')).toBeNull();
    expect(screen.queryByTestId('panel-recent')).toBeNull();
    expect(screen.queryByTestId('panel-map')).toBeNull();
  });

  it('is accessible to Viewer as well as Admin', async () => {
    installApi({ ...me(VIEWER), ...dash() });
    renderApp('/dashboard');
    await waitFor(() => expect(screen.getByTestId('kpi-total')).toBeTruthy());
    expect(screen.queryByTestId('forbidden')).toBeNull();
    expect(screen.getByTestId('chart-category').textContent).toContain('Street lights');
  });

  it('shows Arabic-Indic digits and Arabic category names in Arabic', async () => {
    await useLang('ar');
    installApi({ ...me(VIEWER), ...dash() });
    renderApp('/dashboard');
    await waitFor(() => expect(screen.getByTestId('kpi-total')).toBeTruthy());
    expect(screen.getByTestId('kpi-total').textContent).toContain('١٠');
    expect(screen.getByTestId('chart-category').textContent).toContain('أعمدة الإنارة');
  });

  it('links each status slice and category bar to the filtered asset list', async () => {
    installApi({ ...me(ADMIN), ...dash() });
    renderApp('/dashboard');
    const donut = within(await screen.findByTestId('chart-status'));
    expect(donut.getAllByTestId('drill-status').map((a) => a.getAttribute('href'))).toEqual([
      '/assets#status=good',
      '/assets#status=maint',
      '/assets#status=out',
    ]);
    const cat = within(screen.getByTestId('chart-category'));
    expect(cat.getAllByTestId('drill-category').map((a) => a.getAttribute('href'))).toEqual([
      '/assets#category=1',
      '/assets#category=2',
      '/assets#category=3',
    ]);
  });

  it('shows the empty banner when total is 0 and error banner on failure', async () => {
    installApi({ ...me(ADMIN), ...dash({ total: 0, by_status: { good: 0, maint: 0, out: 0 }, categories: [] }) });
    renderApp('/dashboard');
    expect(await screen.findByTestId('state-empty')).toBeTruthy();

    cleanup();
    installApi({ ...me(ADMIN), 'GET /api/dashboard': () => ({ status: 500, json: { code: 'msg.server_error' } }) });
    renderApp('/dashboard');
    expect(await screen.findByTestId('error')).toBeTruthy();
  });
});
