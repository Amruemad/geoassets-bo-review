// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { forwardRef, useEffect, useImperativeHandle } from 'react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/App';
import { AuthProvider } from '../src/auth';
import i18n from '../src/i18n';
import { clearFilters, getFilters, setFilters } from '../src/pages/assets/filterStore';
import { ADMIN, DE, VIEWER } from './helpers';

// The map is a canvas that jsdom cannot draw. The mock shows what the page hands to it (assets, layer switches, the
// selected asset) and lets a test click an asset the way a click on the map does. Everything else is the real page.
let boundariesAvailable = true;
let basemapFails = false;
vi.mock('../src/map/AssetMap', () => ({
  AssetMap: forwardRef(function AssetMapMock(
    props: { assets: { id: number; name: string }[]; layers: Record<string, boolean>; selectedId: number | null; onSelect: (id: number | null) => void; onBoundaries: (ok: boolean) => void; onBasemapFailed: () => void },
    ref,
  ) {
    useImperativeHandle(ref, () => ({ zoomIn() {}, zoomOut() {}, focus() {}, locate: () => Promise.resolve(null) }));
    useEffect(() => props.onBoundaries(boundariesAvailable), []);
    useEffect(() => {
      if (basemapFails) props.onBasemapFailed();
    }, []);
    return (
      <div data-test="map" data-assets={props.assets.length} data-layers={Object.keys(props.layers).filter((k) => props.layers[k]).join(',')} data-selected={props.selectedId ?? ''}>
        {props.assets.map((a) => (
          <button key={a.id} type="button" data-test="mock-marker" onClick={() => props.onSelect(a.id)}>
            {a.name}
          </button>
        ))}
      </div>
    );
  }),
}));

const COLUMNS = ['id', 'asset_no', 'name', 'category_id', 'status', 'longitude', 'latitude'];
const ROWS = [
  [1, 'GA-000001', 'Street light A', 1, 'good', 50.0888, 26.4207],
  [2, 'GA-000002', 'عمود ب', 1, 'maint', 50.2083, 26.2794],
  [3, 'GA-000003', 'Sign 3', 2, 'out', 50.145, 26.307],
];
const CATS = [
  { id: 1, name_ar: 'أعمدة الإنارة', name_en: 'Street lights', nearby_distance_m: 10, asset_count: 2 },
  { id: 2, name_ar: 'اللوحات', name_en: 'Guide signs', nearby_distance_m: 10, asset_count: 1 },
];

interface Seen {
  path: string;
}
let seen: Seen[] = [];
function stub(user: unknown, map: (path: string) => { status?: number; json?: unknown } = () => ({ json: { columns: COLUMNS, rows: ROWS, total: 3 } })) {
  seen = [];
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const path = String(input);
    seen.push({ path });
    const method = (init?.method ?? 'GET').toUpperCase();
    let out: { status?: number; json?: unknown };
    if (method === 'GET' && path === '/api/auth/me') out = { json: { user } };
    else if (path === '/api/categories') out = { json: { categories: CATS } };
    else if (path.startsWith('/api/assets/map')) out = map(path);
    else if (path === '/api/assets/1') out = { json: { asset: { id: 1, photos: [{ id: 9, url: '/api/photos/x.jpg' }] } } };
    else if (path.startsWith('/api/assets/')) out = { json: { asset: { id: 2, photos: [] } } };
    else out = { status: 404, json: { code: 'msg.route_not_found' } };
    const status = out.status ?? 200;
    return { ok: status < 300, status, json: async () => out.json ?? {} } as Response;
  }) as typeof fetch;
}
const mapCalls = () => seen.filter((s) => s.path.startsWith('/api/assets/map')).map((s) => s.path);

function open() {
  return render(
    <MemoryRouter initialEntries={['/map']}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>,
  );
}

beforeEach(async () => {
  window.localStorage.clear();
  window.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
  boundariesAvailable = true;
  basemapFails = false;
  clearFilters();
  await i18n.changeLanguage('en');
});
afterEach(cleanup);

const map = () => screen.getByTestId('map');

describe('map page, assets and clusters (US-024)', () => {
  it('loads every matching asset in one request and hands them to the map', async () => {
    stub(ADMIN);
    open();
    await waitFor(() => expect(map().getAttribute('data-assets')).toBe('3'));
    expect(mapCalls()).toEqual(['/api/assets/map']);
  });

  it('shows the result count and a message with Clear filters when nothing matches (US-026)', async () => {
    stub(ADMIN, () => ({ json: { columns: COLUMNS, rows: [], total: 0 } }));
    open();
    const empty = (await screen.findAllByTestId('state-empty'))[0]!;
    expect(empty.textContent).toContain('No assets found.');
    setFilters({ statuses: ['out'] });
    fireEvent.click(within(empty).getByText('Clear filters'));
    expect(getFilters().statuses).toEqual([]);
  });

  it('shows a load error with Try again, and the page stays usable', async () => {
    let fail = true;
    stub(ADMIN, () => (fail ? { status: 500, json: { code: 'msg.server_error' } } : { json: { columns: COLUMNS, rows: ROWS, total: 3 } }));
    open();
    const err = (await screen.findAllByTestId('state-error'))[0]!;
    fail = false;
    fireEvent.click(within(err).getByText('Try again'));
    await waitFor(() => expect(map().getAttribute('data-assets')).toBe('3'));
  });
});

describe('search and status chips share the filters with the asset list (US-020 AC4, US-026)', () => {
  it('a status chip filters the map and the shared store; All clears it', async () => {
    stub(ADMIN);
    open();
    await waitFor(() => expect(map().getAttribute('data-assets')).toBe('3'));
    const chips = screen.getAllByTestId('chips')[0]!;
    fireEvent.click(within(chips).getByText('Needs maintenance'));
    await waitFor(() => expect(mapCalls().at(-1)).toBe('/api/assets/map?status=maint'));
    expect(getFilters().statuses).toEqual(['maint']);
    expect(within(chips).getByText('Needs maintenance').closest('button')!.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(within(chips).getByText('All'));
    await waitFor(() => expect(mapCalls().at(-1)).toBe('/api/assets/map'));
  });

  it('shows what the list page already filtered', async () => {
    setFilters({ statuses: ['out'] });
    stub(ADMIN);
    open();
    await waitFor(() => expect(mapCalls()).toContain('/api/assets/map?status=out'));
    const chips = screen.getAllByTestId('chips')[0]!;
    expect(within(chips).getByText('Out of service').closest('button')!.getAttribute('aria-pressed')).toBe('true');
  });

  it('search text goes to the store with digits as typed and to the server with Western digits (D-025)', async () => {
    stub(ADMIN);
    open();
    await waitFor(() => expect(map().getAttribute('data-assets')).toBe('3'));
    const box = within(screen.getAllByTestId('search')[0]!).getByRole('searchbox');
    fireEvent.change(box, { target: { value: 'GA-٠٠٠٠٠٢' } });
    await waitFor(() => expect(mapCalls().at(-1)).toBe('/api/assets/map?q=GA-000002'), { timeout: 2000 });
    expect(getFilters().q).toBe('GA-٠٠٠٠٠٢');
  });
});

describe('asset card (US-025)', () => {
  it('clicking an asset opens its card with number, name, category, status, photo and View details', async () => {
    stub(ADMIN);
    open();
    fireEvent.click((await screen.findAllByTestId('mock-marker'))[0]!);
    const card = (await screen.findAllByTestId('popup'))[0]!;
    expect(card.textContent).toContain('Street light A');
    expect(card.textContent).toContain('GA-000001');
    expect(card.textContent).toContain('Street lights');
    expect(card.textContent).toContain('Good condition');
    await waitFor(() => expect(card.querySelector('img')?.getAttribute('src')).toBe('/api/photos/x.jpg'));
    expect(within(card).getByTestId('view-details').getAttribute('href')).toBe('/assets/1');
    expect(map().getAttribute('data-selected')).toBe('1');
  });

  it('an imported asset without a photo says "No photo"', async () => {
    stub(ADMIN);
    open();
    fireEvent.click((await screen.findAllByTestId('mock-marker'))[1]!);
    const card = (await screen.findAllByTestId('popup'))[0]!;
    expect(card.textContent).toContain('No photo');
  });
});

describe('boundary layers (US-027)', () => {
  const openPanel = async () => {
    fireEvent.click(await screen.findByTestId('layers-button'));
    return screen.findByTestId('layers-panel');
  };

  it('has four switches, all off at start, in the order province, municipality, sub-municipality, district', async () => {
    stub(ADMIN);
    open();
    const panel = await openPanel();
    const switches = within(panel).getAllByRole('switch') as HTMLInputElement[];
    expect(switches.map((s) => s.getAttribute('data-test'))).toEqual(['layer-province', 'layer-municipality', 'layer-submunicipality', 'layer-district']);
    expect(switches.every((s) => !s.checked)).toBe(true);
    expect(map().getAttribute('data-layers')).toBe('');
  });

  it('a switch turns exactly its layer on', async () => {
    stub(ADMIN);
    open();
    const panel = await openPanel();
    fireEvent.click(within(panel).getByTestId('layer-district'));
    expect(map().getAttribute('data-layers')).toBe('district');
    fireEvent.click(within(panel).getByTestId('layer-province'));
    expect(map().getAttribute('data-layers')).toBe('province,district');
  });

  it('when the service cannot be reached it says so and keeps the switches enabled, so a switch can try again (DEF-002)', async () => {
    boundariesAvailable = false;
    stub(ADMIN);
    open();
    const panel = await openPanel();
    expect(panel.textContent).toContain('District and municipality boundaries are not available.');
    expect((within(panel).getByTestId('layer-district') as HTMLInputElement).disabled).toBe(false);
  });
});

describe('base map failure (DEF-001)', () => {
  it('shows a short notice and the map page stays usable', async () => {
    basemapFails = true;
    stub(ADMIN);
    open();
    const toast = await screen.findByTestId('toast');
    expect(toast.textContent).toContain('The satellite base map could not be loaded');
    expect(await screen.findByTestId('map')).toBeTruthy();
  });
});

describe('legend (D-077)', () => {
  it('opens as a small card with the three status shapes and closes with Esc', async () => {
    stub(ADMIN);
    open();
    fireEvent.click(await screen.findByTestId('legend-button'));
    const card = await screen.findByTestId('legend-card');
    expect(card.textContent).toContain('Good condition');
    expect(card.textContent).toContain('Needs maintenance');
    expect(card.textContent).toContain('Out of service');
    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByTestId('legend-card')).toBeNull());
  });
});

describe('roles (role-permissions)', () => {
  it.each([
    ['admin', ADMIN, true],
    ['data entry', DE, true],
    ['viewer', VIEWER, false],
  ])('%s: the Add asset button in the phone sheet is shown only to those who may add', async (_n, user, shown) => {
    stub(user);
    open();
    await waitFor(() => expect(map().getAttribute('data-assets')).toBe('3'));
    const sheet = screen.getByTestId('sheet');
    expect(within(sheet).queryByTestId('add-asset') !== null).toBe(shown);
  });
});
