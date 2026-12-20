// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { clearFilters, getFilters } from '../src/pages/assets/filterStore';
import { ADMIN, VIEWER, installApi, me, renderApp, useLang, type Recorded } from './helpers';

const CATS = [
  { id: 1, name_ar: 'أعمدة الإنارة', name_en: 'Street lights', nearby_distance_m: 10, asset_count: 3 },
  { id: 2, name_ar: 'الأشجار', name_en: 'Trees', nearby_distance_m: 10, asset_count: 1 },
];
const A = (over: Record<string, unknown>) => ({
  id: 1, asset_no: 'GA-000001', name: 'Light Pole 12', category: CATS[0], status: 'good',
  registered_at: '2026-12-09T06:10:00Z', latitude: 26.4, longitude: 50.1, has_photo: true, ...over,
});
const page = (assets: unknown[], total = assets.length) => ({ json: { assets, total, page: 1, page_size: 25 } });

const base = (user: unknown, listHandler?: (r: Recorded) => unknown) => ({
  ...me(user),
  'GET /api/assets': (r: Recorded) => (listHandler ? listHandler(r) : page([A({}), A({ id: 2, asset_no: 'GA-000002', name: '<b>x</b>', status: 'out', has_photo: false })])) as never,
  'GET /api/categories': () => ({ json: { categories: CATS } }),
  'GET /api/boundaries/status': () => ({ json: { loaded: true, counts: {}, loaded_at: null } }),
  'GET /api/boundaries': () => ({ json: { boundaries: [{ id: 7, layer: 'district', name_ar: 'العليا', name_en: 'Al Olaya' }] } }),
});

beforeEach(async () => {
  window.localStorage.clear();
  window.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
  clearFilters();
  await useLang('en');
});
afterEach(cleanup);

const listCalls = (calls: Recorded[]) => calls.filter((c) => c.path.startsWith('/api/assets?')).map((c) => c.path);

describe('asset list (US-018)', () => {
  it('shows a row per asset with the total, and shows a name with HTML as literal text', async () => {
    installApi(base(VIEWER));
    renderApp('/assets');
    await waitFor(() => expect(screen.getAllByTestId('asset-row').length).toBeGreaterThan(0));
    expect(screen.getByTestId('result-count').textContent).toBe('2 assets');
    expect(document.body.textContent).toContain('<b>x</b>');
    expect(document.querySelector('bdi b')).toBeNull();
    expect(screen.getAllByText('No photo').length).toBeGreaterThan(0); // AC5: an asset without a photo says so
  });

  it('shows the number and the count with Arabic-Indic digits in Arabic and a status shape with its label', async () => {
    await useLang('ar');
    installApi(base(VIEWER));
    renderApp('/assets');
    await waitFor(() => expect(screen.getAllByTestId('asset-row').length).toBeGreaterThan(0));
    expect(screen.getByTestId('result-count').textContent).toBe('٢ أصل');
    expect(document.body.textContent).toContain('GA-٠٠٠٠٠١');
    expect(screen.getAllByText('بحالة جيدة').length).toBeGreaterThan(0);
  });

  it('shows 25 per page with Previous disabled on page 1 and asks for page 2 on Next', async () => {
    const calls = installApi(base(ADMIN, () => ({ json: { assets: Array.from({ length: 25 }, (_, i) => A({ id: i + 1, asset_no: `GA-${String(i + 1).padStart(6, '0')}` })), total: 60, page: 1, page_size: 25 } })));
    renderApp('/assets');
    await waitFor(() => expect(screen.getByTestId('pager-next')).toBeTruthy());
    expect((screen.getByTestId('pager-prev') as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByTestId('pager-range').textContent).toBe('1–25 of 60');
    fireEvent.click(screen.getByTestId('pager-next'));
    await waitFor(() => expect(listCalls(calls).some((p) => p.includes('page=2'))).toBe(true));
  });

  it('has Add asset for an Admin but not for a Viewer', async () => {
    installApi(base(VIEWER));
    renderApp('/assets');
    await waitFor(() => expect(screen.getAllByTestId('asset-row').length).toBeGreaterThan(0));
    expect(screen.queryAllByTestId('add-asset').length).toBe(0);
    cleanup();
    installApi(base(ADMIN));
    renderApp('/assets');
    await waitFor(() => expect(screen.getAllByTestId('add-asset').length).toBeGreaterThan(0));
  });
});

describe('states (D-084 hooks)', () => {
  it('shows the loading state while the list loads', async () => {
    installApi({ ...base(ADMIN), 'GET /api/assets': () => new Promise(() => undefined) as never });
    renderApp('/assets');
    await waitFor(() => expect(screen.getAllByTestId('state-loading').length).toBeGreaterThan(0));
    expect(screen.getByTestId('result-count').textContent).toBe('Loading');
  });

  it('shows the error banner and loads again on Try again', async () => {
    let fail = true;
    const calls = installApi(base(ADMIN, () => (fail ? { status: 500, json: { code: 'msg.server_error' } } : page([A({})]))));
    renderApp('/assets');
    await waitFor(() => expect(screen.getByTestId('state-error')).toBeTruthy());
    fail = false;
    fireEvent.click(screen.getByText('Try again'));
    await waitFor(() => expect(screen.getAllByTestId('asset-row').length).toBeGreaterThan(0));
    expect(listCalls(calls).length).toBe(2);
  });

  it('says there are no assets yet, with Add asset and no import link for a writer', async () => {
    installApi(base(ADMIN, () => page([])));
    renderApp('/assets');
    await waitFor(() => expect(screen.getByTestId('state-empty')).toBeTruthy());
    expect(screen.getAllByText('Add asset').length).toBeGreaterThan(0);
    expect(screen.queryByText('Import from CSV')).toBeNull();
  });

  it('offers only the message to a Viewer when there are no assets', async () => {
    installApi(base(VIEWER, () => page([])));
    renderApp('/assets');
    await waitFor(() => expect(screen.getByTestId('state-empty')).toBeTruthy());
    expect(screen.queryByText('Import from CSV')).toBeNull();
  });

  it('shows no results with Clear filters when a filter is on', async () => {
    installApi(base(ADMIN, (r) => (r.path.includes('status=out') ? page([]) : page([A({})]))));
    renderApp('/assets');
    await waitFor(() => expect(screen.getAllByTestId('asset-row').length).toBeGreaterThan(0));
    fireEvent.click(within(screen.getByTestId('chips')).getByText('Out of service'));
    await waitFor(() => expect(screen.getByTestId('state-empty')).toBeTruthy());
    fireEvent.click(within(screen.getByTestId('empty')).getByText('Clear filters'));
    await waitFor(() => expect(screen.getAllByTestId('asset-row').length).toBeGreaterThan(0));
    expect(getFilters().statuses).toEqual([]);
  });

  it('disables district and municipality with a warning when boundaries are unavailable', async () => {
    installApi({ ...base(ADMIN), 'GET /api/boundaries/status': () => ({ json: { loaded: false, counts: {}, loaded_at: null } }) });
    renderApp('/assets');
    await waitFor(() => expect(within(screen.getByTestId('filter-panel')).getByTestId('boundaries-unavailable')).toBeTruthy());
    const panel = within(screen.getByTestId('filter-panel'));
    expect((panel.getByTestId('district') as HTMLSelectElement).disabled).toBe(true);
    expect((panel.getByTestId('municipality') as HTMLSelectElement).disabled).toBe(true);
  });
});

describe('search and filters (US-019 to US-022)', () => {
  it('sends a search typed with Arabic-Indic digits as Western digits (D-025)', async () => {
    const calls = installApi(base(ADMIN));
    renderApp('/assets');
    await waitFor(() => expect(screen.getAllByTestId('asset-row').length).toBeGreaterThan(0));
    fireEvent.change(within(screen.getByTestId('search')).getByRole('searchbox'), { target: { value: 'GA-٠٠٠١٢٣' } });
    await waitFor(() => expect(listCalls(calls).some((p) => p.includes('q=GA-000123'))).toBe(true));
  });

  it('chips take several statuses (as the map panel, TASK-029); a second press removes one; All clears them', async () => {
    const calls = installApi(base(ADMIN));
    renderApp('/assets');
    await waitFor(() => expect(screen.getAllByTestId('asset-row').length).toBeGreaterThan(0));
    const chips = within(screen.getByTestId('chips'));
    fireEvent.click(chips.getByText('Needs maintenance'));
    await waitFor(() => expect(listCalls(calls).some((p) => p.includes('status=maint'))).toBe(true));
    expect(chips.getByText('Needs maintenance').closest('button')!.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(chips.getByText('Out of service'));
    expect(getFilters().statuses).toEqual(['maint', 'out']);
    await waitFor(() => expect(listCalls(calls).some((p) => p.includes('status=maint%2Cout') || p.includes('status=maint,out'))).toBe(true));
    expect(chips.getByText('Needs maintenance').closest('button')!.getAttribute('aria-pressed')).toBe('true');
    expect(chips.getByText('All').closest('button')!.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(chips.getByText('Needs maintenance'));
    expect(getFilters().statuses).toEqual(['out']);
    fireEvent.click(chips.getByText('All'));
    expect(getFilters().statuses).toEqual([]);
  });

  it('keeps the chips and the panel in step: two statuses picked in the panel press those two chips', async () => {
    installApi(base(ADMIN));
    renderApp('/assets');
    await waitFor(() => expect(screen.getAllByTestId('asset-row').length).toBeGreaterThan(0));
    const panel = within(screen.getByTestId('filter-panel'));
    const status = within(panel.getByTestId('status'));
    fireEvent.click(status.getByLabelText('Good condition'));
    fireEvent.click(status.getByLabelText('Out of service'));
    expect(getFilters().statuses).toEqual(['good', 'out']);
    const chips = within(screen.getByTestId('chips'));
    for (const [name, on] of [['All', 'false'], ['Good condition', 'true'], ['Needs maintenance', 'false'], ['Out of service', 'true']] as const) {
      expect(chips.getByText(name).closest('button')!.getAttribute('aria-pressed')).toBe(on);
    }
    expect(screen.getAllByTestId('tag').length).toBe(2);
  });

  it('combines category, district and date range in the request, with the Hijri date under each date', async () => {
    const calls = installApi(base(ADMIN));
    renderApp('/assets');
    await waitFor(() => expect(screen.getAllByTestId('asset-row').length).toBeGreaterThan(0));
    const panel = within(screen.getByTestId('filter-panel'));
    fireEvent.click(panel.getByLabelText('Trees'));
    await waitFor(() => expect(panel.getByTestId('district').querySelectorAll('option').length).toBe(2));
    fireEvent.change(panel.getByTestId('district'), { target: { value: '7' } });
    fireEvent.change(panel.getByTestId('date-from'), { target: { value: '01/12/2026' } });
    fireEvent.change(panel.getByTestId('date-to'), { target: { value: '10/12/2026' } });
    await waitFor(() => expect(listCalls(calls).some((p) => p.includes('category=2') && p.includes('district=7') && p.includes('from=2026-12-01') && p.includes('to=2026-12-10'))).toBe(true));
    expect(panel.getByTestId('date-from').parentElement!.textContent).toMatch(/Jumada I+ 1448/);
  });

  it('refuses a start date after the end date: shows the message and sends nothing', async () => {
    const calls = installApi(base(ADMIN));
    renderApp('/assets');
    await waitFor(() => expect(screen.getAllByTestId('asset-row').length).toBeGreaterThan(0));
    const panel = within(screen.getByTestId('filter-panel'));
    fireEvent.change(panel.getByTestId('date-to'), { target: { value: '05/12/2026' } });
    fireEvent.change(panel.getByTestId('date-from'), { target: { value: '10/12/2026' } });
    expect(panel.getByTestId('date-range-error').textContent).toBe("The start date can't be after the end date.");
    expect(listCalls(calls).some((p) => p.includes('from=2026-12-10'))).toBe(false);
  });

  it('opens the phone filter sheet with a badge count, and Clear filters resets everything', async () => {
    installApi(base(ADMIN));
    renderApp('/assets');
    await waitFor(() => expect(screen.getAllByTestId('asset-row').length).toBeGreaterThan(0));
    fireEvent.click(within(screen.getByTestId('chips')).getByText('Good condition'));
    expect(within(screen.getByTestId('filter-button')).getByText('1')).toBeTruthy();
    fireEvent.click(screen.getByTestId('filter-button'));
    const sheet = within(screen.getByTestId('filter-sheet'));
    expect(sheet.getByTestId('apply-filters').textContent).toMatch(/^Show \d+ results$/);
    fireEvent.click(sheet.getByTestId('clear-filters'));
    expect(getFilters().statuses).toEqual([]);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByTestId('filter-sheet')).toBeNull();
  });

  it('reads the dashboard drill-down hashes on load (D-080)', async () => {
    const calls = installApi(base(ADMIN));
    renderApp('/assets#status=maint&category=2');
    await waitFor(() => expect(listCalls(calls).some((p) => p.includes('status=maint') && p.includes('category=2'))).toBe(true));
    expect(within(screen.getByTestId('chips')).getByText('Needs maintenance').closest('button')!.getAttribute('aria-pressed')).toBe('true');
  });

  it('keeps the filters when the user leaves the page and comes back (US-020 AC4)', async () => {
    installApi(base(ADMIN));
    renderApp('/assets');
    await waitFor(() => expect(screen.getAllByTestId('asset-row').length).toBeGreaterThan(0));
    fireEvent.click(within(screen.getByTestId('chips')).getByText('Out of service'));
    cleanup();
    installApi(base(ADMIN));
    renderApp('/assets');
    await waitFor(() => expect(screen.getAllByTestId('asset-row').length).toBeGreaterThan(0));
    expect(within(screen.getByTestId('chips')).getByText('Out of service').closest('button')!.getAttribute('aria-pressed')).toBe('true');
  });
});
