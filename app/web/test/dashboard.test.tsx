// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { forwardRef } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ADMIN, VIEWER, installApi, me, renderApp, useLang } from './helpers';

// The map panel is the real map page's component; jsdom cannot draw it, so the mock shows what the dashboard hands to it.
vi.mock('../src/map/AssetMap', () => ({
  AssetMap: forwardRef(function AssetMapMock(props: { assets: unknown[]; fit?: boolean; layers: Record<string, boolean> }) {
    return <div data-test="map" data-assets={props.assets.length} data-fit={props.fit ? 'yes' : 'no'} data-layers={Object.values(props.layers).filter(Boolean).length} />;
  }),
}));

const MONTHS = ['2025-12', '2026-01', '2026-02', '2026-03', '2026-04', '2026-05', '2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12'].slice(1);
const DATA = {
  total: 10,
  by_status: { good: 5, maint: 3, out: 2 },
  categories: [
    { id: 1, name_ar: 'أعمدة الإنارة', name_en: 'Street lights', count: 6 },
    { id: 2, name_ar: 'الأشجار', name_en: 'Trees', count: 4 },
    { id: 3, name_ar: 'اللوحات الإرشادية', name_en: 'Guide signs', count: 0 },
  ],
  by_municipality: [
    { id: 31, name_ar: 'الدمام', name_en: 'Dammam', count: 7 },
    { id: 32, name_ar: 'الخبر', name_en: 'Khobar', count: 3 },
  ],
  monthly: MONTHS.map((m, i) => ({ month: m, count: i === 11 ? 4 : i === 10 ? 2 : 0 })),
  added_30d: 6,
  recent: [
    { id: 11, asset_no: 'GA-000011', name: 'Pole <b>11</b>', category: { id: 1, name_ar: 'أعمدة الإنارة', name_en: 'Street lights' }, status: 'good', registered_at: '2026-12-10T09:00:00Z' },
    { id: 10, asset_no: 'GA-000010', name: 'Tree 10', category: { id: 2, name_ar: 'الأشجار', name_en: 'Trees' }, status: 'out', registered_at: '2026-12-09T09:00:00Z' },
  ],
};
const MAP = { columns: ['id', 'asset_no', 'name', 'category_id', 'status', 'longitude', 'latitude'], rows: [[1, 'GA-000001', 'A', 1, 'good', 50.1, 26.4], [2, 'GA-000002', 'B', 1, 'maint', 50.2, 26.3]], total: 2 };
const dash = (json: unknown = DATA, status = 200) => ({ 'GET /api/dashboard': () => ({ status, json }), 'GET /api/assets/map': () => ({ json: MAP }) });

beforeEach(async () => {
  window.localStorage.clear();
  window.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
  await useLang('en');
});
afterEach(cleanup);

const bar = (el: Element) => el.querySelector('svg .f') as SVGRectElement;

// US-032, D-080, CR-05 (D-091, D-092)
describe('dashboard KPI tiles (US-032)', () => {
  it('shows the total and the three statuses with their share, each a link into the asset list (drill-down)', async () => {
    installApi({ ...me(ADMIN), ...dash() });
    renderApp('/dashboard');
    const total = await screen.findByTestId('kpi-total');
    expect(total.textContent).toContain('10');
    expect(total.getAttribute('href')).toBe('/assets#status=all');
    for (const [id, n, pct, code] of [['kpi-good', '5', '50%', 'good'], ['kpi-maint', '3', '30%', 'maint'], ['kpi-out', '2', '20%', 'out']] as const) {
      const k = screen.getByTestId(id);
      expect(k.textContent).toContain(n);
      expect(k.textContent).toContain(pct);
      expect(k.getAttribute('href')).toBe(`/assets#status=${code}`);
    }
    expect(screen.getByTestId('kpi-good').textContent).toContain('Good condition');
    expect(screen.getByTestId('kpi-good').querySelector('svg.sy')).toBeTruthy(); // the status shape, not colour alone
  });

  it('shows how many assets were added in the last 30 days, linking to the list from that day', async () => {
    installApi({ ...me(ADMIN), ...dash() });
    renderApp('/dashboard');
    const added = await screen.findByTestId('kpi-added');
    expect(added.textContent).toContain('+6');
    expect(added.textContent).toContain('Added in the last 30 days');
    expect(added.getAttribute('href')).toMatch(/^\/assets#from=\d{4}-\d{2}-\d{2}$/);
  });
});

describe('status donut (CR-05)', () => {
  it('is one image with the figures in its label, and a legend of links with shape, label, share and count', async () => {
    installApi({ ...me(ADMIN), ...dash() });
    renderApp('/dashboard');
    const chart = await screen.findByTestId('chart-status');
    const svg = within(chart).getByTestId('donut-svg');
    expect(svg.getAttribute('role')).toBe('img');
    expect(svg.getAttribute('aria-label')).toBe('Assets by status: Good condition 5 (50%), Needs maintenance 3 (30%), Out of service 2 (20%)');
    const items = within(chart).getAllByTestId('drill-status');
    expect(items.map((i) => i.getAttribute('href'))).toEqual(['/assets#status=good', '/assets#status=maint', '/assets#status=out']);
    expect(items[0]!.textContent).toContain('50%');
    expect(items[1]!.textContent).toContain('3');
    expect(items[2]!.querySelector('svg.sy')).toBeTruthy();
    expect(within(chart).getAllByTestId('donut-slice')).toHaveLength(3);
  });

  it('shows the total in the middle, and the value of a status while its legend row is focused or hovered', async () => {
    installApi({ ...me(ADMIN), ...dash() });
    renderApp('/dashboard');
    const chart = await screen.findByTestId('chart-status');
    const middle = () => chart.querySelector('.dn-c')!.textContent;
    expect(middle()).toBe('10Total');
    const [good, maint] = within(chart).getAllByTestId('drill-status');
    fireEvent.focus(good!);
    expect(middle()).toBe('5Good condition · 50%');
    fireEvent.blur(good!);
    fireEvent.mouseEnter(maint!);
    expect(middle()).toBe('3Needs maintenance · 30%');
    fireEvent.mouseLeave(maint!);
    expect(middle()).toBe('10Total');
  });

  it('a slice is a link as well: clicking it opens the list with that status', async () => {
    installApi({ ...me(ADMIN), ...dash() });
    renderApp('/dashboard');
    const chart = await screen.findByTestId('chart-status');
    expect(within(chart).getAllByTestId('donut-slice').map((s) => s.getAttribute('href'))).toEqual(['/assets#status=good', '/assets#status=maint', '/assets#status=out']);
  });

  it('draws only the statuses that have assets', async () => {
    installApi({ ...me(ADMIN), ...dash({ ...DATA, by_status: { good: 10, maint: 0, out: 0 } }) });
    renderApp('/dashboard');
    const chart = await screen.findByTestId('chart-status');
    expect(within(chart).getAllByTestId('donut-slice')).toHaveLength(1);
    expect(within(chart).getAllByTestId('drill-status')).toHaveLength(3); // the legend still lists all three
  });
});

describe('bar charts (CR-05)', () => {
  it('lists every category, including 0, as a link carrying the category id, with a bar relative to the largest', async () => {
    installApi({ ...me(ADMIN), ...dash() });
    renderApp('/dashboard');
    const rows = await screen.findAllByTestId('drill-category');
    expect(rows.map((r) => r.getAttribute('href'))).toEqual(['/assets#category=1', '/assets#category=2', '/assets#category=3']);
    expect(rows[0]!.textContent).toContain('Street lights');
    expect(rows[2]!.textContent).toContain('Guide signs');
    expect(rows[2]!.textContent).toContain('0');
    expect(bar(rows[0]!).getAttribute('width')).toBe('100');
    expect(Number(bar(rows[1]!).getAttribute('width'))).toBeCloseTo(66.67, 1);
    expect(bar(rows[2]!).getAttribute('width')).toBe('0');
  });

  it('bars grow from the start side: the left in English, the right in Arabic', async () => {
    installApi({ ...me(ADMIN), ...dash() });
    renderApp('/dashboard');
    const en = await screen.findAllByTestId('drill-category');
    expect(bar(en[1]!).getAttribute('x')).toBe('0');
    cleanup();
    await useLang('ar');
    installApi({ ...me(ADMIN), ...dash() });
    renderApp('/dashboard');
    const ar = await screen.findAllByTestId('drill-category');
    expect(Number(bar(ar[1]!).getAttribute('x'))).toBeCloseTo(33.33, 1);
    expect(bar(ar[0]!).getAttribute('x')).toBe('0'); // the full bar fills the whole width
  });

  it('shows the top municipalities as links carrying the municipality id', async () => {
    installApi({ ...me(ADMIN), ...dash() });
    renderApp('/dashboard');
    const rows = await screen.findAllByTestId('drill-municipality');
    expect(rows.map((r) => r.getAttribute('href'))).toEqual(['/assets#municipality=31', '/assets#municipality=32']);
    expect(rows[0]!.textContent).toContain('Dammam');
    expect(rows[0]!.textContent).toContain('7');
    expect(screen.getByTestId('chart-municipality').textContent).toContain('Top 10 municipalities');
  });

  it('says so when no asset falls inside a municipality', async () => {
    installApi({ ...me(ADMIN), ...dash({ ...DATA, by_municipality: [] }) });
    renderApp('/dashboard');
    expect((await screen.findByTestId('chart-municipality')).textContent).toContain('No assets fall inside a municipality boundary yet.');
    expect(screen.queryAllByTestId('drill-municipality')).toHaveLength(0);
  });

  it('uses the name of the language in use', async () => {
    await useLang('ar');
    installApi({ ...me(ADMIN), ...dash() });
    renderApp('/dashboard');
    const rows = await screen.findAllByTestId('drill-category');
    expect(rows[0]!.textContent).toContain('أعمدة الإنارة');
    expect((await screen.findAllByTestId('drill-municipality'))[0]!.textContent).toContain('الدمام');
  });
});

describe('registrations per month (CR-05)', () => {
  it('draws 12 columns with a label that carries every figure, and the month names', async () => {
    installApi({ ...me(ADMIN), ...dash() });
    renderApp('/dashboard');
    const chart = await screen.findByTestId('chart-monthly');
    expect(chart.querySelectorAll('[data-test=month-bar]')).toHaveLength(12);
    // every month opens the list filtered to that month (D-092 (4), Q-076)
    const links = [...chart.querySelectorAll('[data-test=month-link]')];
    expect(links).toHaveLength(12);
    expect(links[0]!.getAttribute('href')).toBe('/assets#from=2026-01-01&to=2026-01-31');
    expect(links[1]!.getAttribute('href')).toBe('/assets#from=2026-02-01&to=2026-02-28');
    expect(chart.querySelectorAll('[data-test=month-col]')).toHaveLength(12);
    const label = chart.querySelector('[role=img]')!.getAttribute('aria-label')!;
    expect(label).toContain('Registrations per month: January 2026 0');
    expect(label).toContain('November 2026 2, December 2026 4');
    expect(chart.querySelector('.cc-m')!.textContent).toContain('Dec');
    expect(chart.querySelector('.cc-m')!.textContent).toContain('2026'); // the year on the first column
  });

  it('in Arabic: Arabic-Indic digits, the Hijri month under the Gregorian one, and the oldest month on the right', async () => {
    await useLang('ar');
    installApi({ ...me(ADMIN), ...dash() });
    renderApp('/dashboard');
    const chart = await screen.findByTestId('chart-monthly');
    expect(chart.querySelector('.cc-m')!.textContent).toContain('ديسمبر');
    expect(chart.querySelector('.cc-m')!.textContent).toContain('رجب'); // 15 December 2026 is in Rajab 1448
    expect(chart.querySelector('.cc-v')!.textContent).toBe('٢٤');
    const bars = [...chart.querySelectorAll('[data-test=month-bar]')] as SVGRectElement[];
    expect(Number(bars[11]!.getAttribute('x'))).toBeLessThan(Number(bars[0]!.getAttribute('x')));
  });
});

describe('recent assets and the map panel (CR-05)', () => {
  it('lists the recent assets as links to their details, with the name as text', async () => {
    installApi({ ...me(ADMIN), ...dash() });
    renderApp('/dashboard');
    const rows = await screen.findAllByTestId('recent-asset');
    expect(rows.map((r) => r.getAttribute('href'))).toEqual(['/assets/11', '/assets/10']);
    expect(rows[0]!.textContent).toContain('Pole <b>11</b>');
    expect(rows[0]!.querySelector('b b')).toBeNull();
    expect(rows[0]!.textContent).toContain('GA-000011');
    expect(rows[0]!.textContent).toContain('10 December 2026');
    expect(rows[0]!.querySelector('svg.sy')).toBeTruthy();
    expect(rows[0]!.querySelector('time')!.getAttribute('title')).toContain('AH'); // the Hijri date in the tooltip
    // the Hijri date is visible text, not only a tooltip (TASK-026 finding 11)
    expect(screen.getAllByTestId('recent-hijri')[0]!.textContent).toMatch(/AH|هـ/);
  });

  it('shows every asset on a read-only map that fits them all, and the map is a link to the map page', async () => {
    installApi({ ...me(ADMIN), ...dash() });
    renderApp('/dashboard');
    const panel = await screen.findByTestId('panel-map');
    const map = await within(panel).findByTestId('map');
    await waitFor(() => expect(map.getAttribute('data-assets')).toBe('2'));
    expect(map.getAttribute('data-fit')).toBe('yes');
    expect(map.getAttribute('data-layers')).toBe('0'); // no boundary layers on the dashboard
    expect(within(panel).getByTestId('dash-map-link').getAttribute('href')).toBe('/map');
    expect(within(panel).getByTestId('dash-map-open').getAttribute('href')).toBe('/map');
  });
});

describe('dashboard states', () => {
  it('shows Arabic-Indic digits in Arabic', async () => {
    await useLang('ar');
    installApi({ ...me(ADMIN), ...dash() });
    renderApp('/dashboard');
    const total = await screen.findByTestId('kpi-total');
    expect(total.textContent).toContain('١٠');
    expect(total.textContent).not.toMatch(/[0-9]/);
    for (const id of ['kpi-good', 'kpi-added', 'chart-status', 'chart-category', 'chart-municipality']) {
      expect(screen.getByTestId(id).textContent, id).not.toMatch(/[0-9]/);
    }
    const recent = screen.getAllByTestId('recent-asset')[0]!; // the name is as the user typed it; the number and the date follow the interface
    expect(recent.querySelector('small')!.textContent).toBe('GA-٠٠٠٠١١');
    expect(recent.querySelector('time')!.textContent).not.toMatch(/[0-9]/);
    expect(screen.getByTestId('kpi-good').textContent).toContain('٥٠٪');
    expect(screen.getByTestId('kpi-added').textContent).toContain('+٦');
  });

  it('the zero state shows all zeros and a note, and no error', async () => {
    const zero = { ...DATA, total: 0, by_status: { good: 0, maint: 0, out: 0 }, categories: DATA.categories.map((c) => ({ ...c, count: 0 })), by_municipality: [], monthly: DATA.monthly.map((m) => ({ ...m, count: 0 })), added_30d: 0, recent: [] };
    installApi({ ...me(ADMIN), ...dash(zero) });
    renderApp('/dashboard');
    expect(await screen.findByTestId('state-empty')).toBeTruthy();
    expect(screen.queryByTestId('state-error')).toBeNull();
    expect(screen.getByTestId('kpi-total').textContent).toContain('0');
    expect(screen.getByTestId('kpi-good').textContent).toContain('0%');
    expect(screen.getAllByTestId('drill-category')).toHaveLength(3);
    expect(screen.getByTestId('chart-status').querySelector('.dn-c')!.textContent).toBe('0Total');
    expect(within(screen.getByTestId('chart-status')).queryAllByTestId('donut-slice')).toHaveLength(0);
    expect(screen.getByTestId('panel-recent').textContent).toContain('No assets registered yet.');
  });

  it('shows a loading state, then an error with Try again that loads again', async () => {
    let n = 0;
    installApi({ ...me(ADMIN), 'GET /api/dashboard': () => (n++ === 0 ? { status: 500, json: { code: 'msg.server_error' } } : { json: DATA }), 'GET /api/assets/map': () => ({ json: MAP }) });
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

  it.each([['Viewer', VIEWER]])('%s gets the no-permission page (until the dashboard task opens it) and no request to the dashboard', async (_n, user) => {
    const calls = installApi({ ...me(user), ...dash() });
    renderApp('/dashboard');
    expect(await screen.findByTestId('forbidden')).toBeTruthy();
    expect(calls.some((c) => c.path === '/api/dashboard')).toBe(false);
  });
});

// CR-07 (D-096): one or more municipalities for the whole dashboard.
describe('dashboard municipality filter (CR-07)', () => {
  const MUNIS = { 'GET /api/boundaries': () => ({ json: { boundaries: [{ id: 7, name_ar: 'بلدية الخبر', name_en: 'Khobar Municipality' }, { id: 8, name_ar: 'بلدية الدمام', name_en: 'Dammam Municipality' }] } }) };
  it('adds municipalities one by one; every figure, the map and every link follow them; a tag removes one, Clear removes all', async () => {
    const calls = installApi({ ...me(ADMIN), ...dash(), ...MUNIS });
    renderApp('/dashboard');
    const sel = (await screen.findByTestId('dash-municipality')) as HTMLSelectElement;
    await screen.findByText('Khobar Municipality');
    expect([...sel.options].map((o) => o.textContent)).toEqual(['All', 'Khobar Municipality', 'Dammam Municipality']);
    fireEvent.change(sel, { target: { value: '7' } });
    await waitFor(() => expect(calls.some((c) => c.path === '/api/dashboard?municipality=7')).toBe(true));
    await waitFor(() => expect([...sel.options].map((o) => o.textContent)).toEqual(['Add a municipality', 'Dammam Municipality']));
    fireEvent.change(sel, { target: { value: '8' } });
    await waitFor(() => expect(calls.some((c) => c.path === '/api/dashboard?municipality=7,8')).toBe(true));
    expect(calls.some((c) => c.path === '/api/assets/map?municipality=7,8')).toBe(true);
    await waitFor(() => expect(screen.getByTestId('kpi-total').getAttribute('href')).toBe('/assets#status=all&municipality=7,8'));
    expect(screen.getByTestId('kpi-good').getAttribute('href')).toBe('/assets#status=good&municipality=7,8');
    expect(screen.getAllByTestId('drill-category')[0]!.getAttribute('href')).toMatch(/^\/assets#category=\d+&municipality=7,8$/);
    expect(screen.getAllByTestId('month-link')[0]!.getAttribute('href')).toMatch(/^\/assets#from=\d{4}-\d{2}-01&to=\d{4}-\d{2}-\d{2}&municipality=7,8$/);
    const tags = screen.getAllByTestId('dash-municipality-tag');
    expect(tags.map((x) => x.textContent)).toEqual(['Khobar Municipality', 'Dammam Municipality']);
    fireEvent.click(within(tags[0]!).getByRole('button', { name: 'Remove filter: Khobar Municipality' }));
    await waitFor(() => expect(screen.getByTestId('kpi-total').getAttribute('href')).toBe('/assets#status=all&municipality=8'));
    fireEvent.click(screen.getByTestId('dash-municipality-clear'));
    await waitFor(() => expect(screen.getByTestId('kpi-total').getAttribute('href')).toBe('/assets#status=all'));
    expect(screen.queryByTestId('dash-municipality-tags')).toBeNull();
  });

  it('opens already limited when the address carries the municipalities', async () => {
    const calls = installApi({ ...me(ADMIN), ...dash(), ...MUNIS });
    renderApp('/dashboard?municipality=8,7');
    await screen.findByText('Dammam Municipality');
    expect(screen.getAllByTestId('dash-municipality-tag').map((x) => x.textContent)).toEqual(['Dammam Municipality', 'Khobar Municipality']);
    expect(calls.some((c) => c.path === '/api/dashboard?municipality=8,7')).toBe(true);
  });
});
