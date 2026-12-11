// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ADMIN, DE, VIEWER, installApi, me, renderApp, useLang } from './helpers';

const DATA = {
  total: 10,
  by_status: { good: 5, maint: 3, out: 2 },
  categories: [
    { id: 1, name_ar: 'أعمدة الإنارة', name_en: 'Street lights', count: 6 },
    { id: 2, name_ar: 'الأشجار', name_en: 'Trees', count: 4 },
    { id: 3, name_ar: 'اللوحات الإرشادية', name_en: 'Guide signs', count: 0 },
  ],
};
const dash = (json: unknown = DATA, status = 200) => ({ 'GET /api/dashboard': () => ({ status, json }) });

beforeEach(async () => {
  window.localStorage.clear();
  window.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
  await useLang('en');
});
afterEach(cleanup);

// US-032, D-080
describe('dashboard (US-032)', () => {
  it('shows the total and the three statuses, each a link into the asset list (drill-down)', async () => {
    installApi({ ...me(ADMIN), ...dash() });
    renderApp('/dashboard');
    const total = await screen.findByTestId('kpi-total');
    expect(total.textContent).toContain('10');
    expect(total.getAttribute('href')).toBe('/assets#status=all');
    for (const [id, n, code] of [['kpi-good', '5', 'good'], ['kpi-maint', '3', 'maint'], ['kpi-out', '2', 'out']] as const) {
      const k = screen.getByTestId(id);
      expect(k.textContent).toContain(n);
      expect(k.getAttribute('href')).toBe(`/assets#status=${code}`);
    }
    expect(screen.getByTestId('kpi-good').textContent).toContain('Good condition');
    expect(screen.getByTestId('kpi-good').querySelector('svg.sy')).toBeTruthy(); // the status shape, not colour alone
  });

  it('shows the status share as percentages next to shape, label and count', async () => {
    installApi({ ...me(ADMIN), ...dash() });
    renderApp('/dashboard');
    const chart = await screen.findByTestId('chart-status');
    expect(within(chart).getByText('50%')).toBeTruthy();
    expect(within(chart).getByText('30%')).toBeTruthy();
    expect(within(chart).getByText('20%')).toBeTruthy();
    expect(chart.querySelectorAll('.db-sgm').length).toBe(3);
  });

  it('lists every category, including 0, as a link carrying the category id', async () => {
    installApi({ ...me(ADMIN), ...dash() });
    renderApp('/dashboard');
    const rows = await screen.findAllByTestId('drill-category');
    expect(rows.map((r) => r.getAttribute('href'))).toEqual(['/assets#category=1', '/assets#category=2', '/assets#category=3']);
    expect(rows[0]!.textContent).toContain('Street lights');
    expect(rows[2]!.textContent).toContain('Guide signs');
    expect(rows[2]!.textContent).toContain('0');
    // the bar is the category's share of the total
    expect((rows[0]!.querySelector('.db-fl') as HTMLElement).style.inlineSize).toBe('60%');
    expect((rows[2]!.querySelector('.db-fl') as HTMLElement).style.inlineSize).toBe('0%');
  });

  it('uses the category name of the language in use', async () => {
    await useLang('ar');
    installApi({ ...me(ADMIN), ...dash() });
    renderApp('/dashboard');
    const rows = await screen.findAllByTestId('drill-category');
    expect(rows[0]!.textContent).toContain('أعمدة الإنارة');
  });

  it('shows Arabic-Indic digits in Arabic', async () => {
    await useLang('ar');
    installApi({ ...me(ADMIN), ...dash() });
    renderApp('/dashboard');
    const total = await screen.findByTestId('kpi-total');
    expect(total.textContent).toContain('١٠');
    expect(total.textContent).not.toMatch(/[0-9]/);
    expect(screen.getByTestId('chart-status').textContent).toContain('٥٠٪');
  });

  it('the zero state shows all zeros and a note, and no error', async () => {
    const zero = { total: 0, by_status: { good: 0, maint: 0, out: 0 }, categories: DATA.categories.map((c) => ({ ...c, count: 0 })) };
    installApi({ ...me(ADMIN), ...dash(zero) });
    renderApp('/dashboard');
    expect(await screen.findByTestId('state-empty')).toBeTruthy();
    expect(screen.queryByTestId('state-error')).toBeNull();
    expect(screen.getByTestId('kpi-total').textContent).toContain('0');
    expect(screen.getAllByTestId('drill-category')).toHaveLength(3);
    expect(screen.getByTestId('chart-status').textContent).toContain('0%');
    expect(screen.getByTestId('chart-status').querySelectorAll('.db-sgm').length).toBe(0);
  });

  it('shows a loading state, then an error with Try again that loads again', async () => {
    let n = 0;
    installApi({ ...me(ADMIN), 'GET /api/dashboard': () => (n++ === 0 ? { status: 500, json: { code: 'msg.server_error' } } : { json: DATA }) });
    renderApp('/dashboard');
    expect(await screen.findByTestId('state-error')).toBeTruthy();
    expect(screen.queryByTestId('kpi-total')).toBeNull();
    fireEvent.click(screen.getByText('Try again'));
    await waitFor(() => expect(screen.getByTestId('kpi-total')).toBeTruthy());
    expect(screen.queryByTestId('state-error')).toBeNull();
  });

  it('shows a skeleton while it loads', async () => {
    installApi({ ...me(ADMIN), 'GET /api/dashboard': () => new Promise(() => undefined) });
    renderApp('/dashboard');
    expect(await screen.findByTestId('state-loading')).toBeTruthy();
  });

  it.each([['Data Entry', DE], ['Viewer', VIEWER]])('%s gets the no-permission page and no request to the dashboard', async (_n, user) => {
    const calls = installApi({ ...me(user), ...dash() });
    renderApp('/dashboard');
    expect(await screen.findByTestId('forbidden')).toBeTruthy();
    expect(calls.some((c) => c.path === '/api/dashboard')).toBe(false);
  });
});
