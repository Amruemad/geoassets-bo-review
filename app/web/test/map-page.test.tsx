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
const focused: number[] = [];
vi.mock('../src/map/AssetMap', () => ({
  AssetMap: forwardRef(function AssetMapMock(
    props: { assets: { id: number; name: string }[]; layers: Record<string, boolean>; selectedId: number | null; onSelect: (id: number | null) => void; onSelectGroup?: (ids: number[], at: { longitude: number; latitude: number }) => void; onBoundaries: (ok: boolean) => void; onBasemapFailed: () => void },
    ref,
  ) {
    useImperativeHandle(ref, () => ({ zoomIn() {}, zoomOut() {}, focus: (a: { latitude: number }) => void focused.push(a.latitude), reveal: () => Promise.resolve(), locate: () => Promise.resolve(null) }));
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
        <button type="button" data-test="mock-cluster" onClick={() => props.onSelectGroup?.(props.assets.map((a) => a.id), { longitude: 50.1, latitude: 26.3 })}>
          cluster
        </button>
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

let canEdit = true;
const DETAILS_1 = {
  id: 1,
  photos: [{ id: 9, url: '/api/photos/x.jpg' }],
  district: { name_ar: 'العليا', name_en: 'Al Olaya' },
  municipality: { name_ar: 'الدمام', name_en: 'Dammam' },
  registered_at: '2026-12-10T09:00:00Z',
  latitude: 26.4207,
  longitude: 50.0888,
  updated_by: { full_name: 'Noura Al-Otaibi' },
  updated_at: '2026-12-11T10:30:00Z',
};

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
    else if (path === '/api/boundaries/status') out = { json: { loaded: true } };
    else if (path.startsWith('/api/boundaries?layer=district')) out = { json: { boundaries: [{ id: 21, name_ar: 'العليا', name_en: 'Al Olaya' }] } };
    else if (path.startsWith('/api/boundaries?layer=municipality')) out = { json: { boundaries: [{ id: 31, name_ar: 'الدمام', name_en: 'Dammam' }] } };
    else if (path === '/api/assets/1') out = { json: { asset: { ...DETAILS_1, can_edit: canEdit } } };
    else if (path.startsWith('/api/assets/')) out = { json: { asset: { id: 2, photos: [], district: null, municipality: null, can_edit: canEdit, registered_at: '2026-12-10T09:00:00Z', latitude: 26.2794, longitude: 50.2083, updated_by: null, updated_at: null } } };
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
  canEdit = true;
  focused.length = 0;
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

const openPanel = async () => {
  fireEvent.click((await screen.findAllByTestId('filter-button'))[0]!);
  return screen.findByTestId('filter-panel');
};

describe('filter panel on the map (CR-01, CR-02)', () => {
  it('the filter button is a toggle button, not a link, with no chips outside the panel', async () => {
    stub(ADMIN);
    open();
    await waitFor(() => expect(map().getAttribute('data-assets')).toBe('3'));
    const button = screen.getAllByTestId('filter-button')[0]!;
    expect(button.tagName).toBe('BUTTON');
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByTestId('chips')).toBeNull();
    expect(screen.queryByTestId('filter-panel')).toBeNull();
  });

  it('opens the panel on the map (no navigation) and a second press closes it', async () => {
    stub(ADMIN);
    open();
    const button = (await screen.findAllByTestId('filter-button'))[0]!;
    fireEvent.click(button);
    const panel = await screen.findByTestId('filter-panel');
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByTestId('map-page')).toBeTruthy(); // still the map page
    expect(within(panel).getByTestId('chips')).toBeTruthy();
    fireEvent.click(button);
    expect(screen.queryByTestId('filter-panel')).toBeNull();
    expect(button.getAttribute('aria-expanded')).toBe('false');
  });

  it('Esc and the close button close it, and the focus goes back to the filter button', async () => {
    stub(ADMIN);
    open();
    const button = (await screen.findAllByTestId('filter-button'))[0]!;
    fireEvent.click(button);
    const panel = await screen.findByTestId('filter-panel');
    await waitFor(() => expect(document.activeElement).toBe(panel)); // the focus moves into the panel
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByTestId('filter-panel')).toBeNull();
    expect(document.activeElement).toBe(button);
    fireEvent.click(button);
    fireEvent.click(within(await screen.findByTestId('filter-panel')).getByTestId('filter-close'));
    expect(screen.queryByTestId('filter-panel')).toBeNull();
    expect(document.activeElement).toBe(button);
  });

  it('holds the three statuses as multi-select chips; a chip filters the map and the shared store, All clears', async () => {
    stub(ADMIN);
    open();
    await waitFor(() => expect(map().getAttribute('data-assets')).toBe('3'));
    const chips = within(await openPanel()).getByTestId('chips');
    const chip = (label: string) => within(chips).getByText(label).closest('button')!;
    expect(chip('All').getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(chip('Needs maintenance'));
    await waitFor(() => expect(mapCalls().at(-1)).toBe('/api/assets/map?status=maint'));
    fireEvent.click(chip('Out of service'));
    await waitFor(() => expect(mapCalls().at(-1)).toBe('/api/assets/map?status=maint%2Cout'));
    expect(getFilters().statuses).toEqual(['maint', 'out']);
    expect(chip('Needs maintenance').getAttribute('aria-pressed')).toBe('true');
    expect(chip('Out of service').getAttribute('aria-pressed')).toBe('true');
    expect(chip('All').getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(chip('Needs maintenance')); // a second press turns one off
    expect(getFilters().statuses).toEqual(['out']);
    fireEvent.click(chip('All'));
    await waitFor(() => expect(mapCalls().at(-1)).toBe('/api/assets/map'));
    expect(getFilters().statuses).toEqual([]);
  });

  it('shows what the list page already filtered, and the number of active filter groups on the button', async () => {
    setFilters({ statuses: ['out'], categories: [1] });
    stub(ADMIN);
    open();
    await waitFor(() => expect(mapCalls().at(-1)).toBe('/api/assets/map?category=1&status=out'));
    const button = screen.getAllByTestId('filter-button')[0]!;
    expect(button.textContent).toBe('2');
    const chips = within(await openPanel()).getByTestId('chips');
    expect(within(chips).getByText('Out of service').closest('button')!.getAttribute('aria-pressed')).toBe('true');
  });

  it('has the same fields as the list (category, district, municipality, dates) and no second status list', async () => {
    stub(ADMIN);
    open();
    const panel = await openPanel();
    expect(within(panel).getByTestId('category')).toBeTruthy();
    await waitFor(() => expect(within(panel).getByTestId('district').querySelectorAll('option').length).toBe(2));
    expect(within(panel).getByTestId('municipality').querySelectorAll('option').length).toBe(2);
    expect(within(panel).getByTestId('date-from')).toBeTruthy();
    expect(within(panel).queryByTestId('status')).toBeNull();
    fireEvent.click(within(within(panel).getByTestId('category')).getByLabelText('Guide signs'));
    await waitFor(() => expect(mapCalls().at(-1)).toBe('/api/assets/map?category=2'));
    fireEvent.change(within(panel).getByTestId('district'), { target: { value: '21' } });
    await waitFor(() => expect(mapCalls().at(-1)).toBe('/api/assets/map?category=2&district=21'));
  });

  it('shows the live count and Clear filters empties every filter', async () => {
    stub(ADMIN);
    open();
    await waitFor(() => expect(map().getAttribute('data-assets')).toBe('3'));
    const panel = await openPanel();
    expect(within(panel).getByTestId('filter-count').textContent).toBe('3 assets');
    setFilters({ statuses: ['maint'], categories: [1] });
    fireEvent.click(within(panel).getByTestId('filter-clear'));
    expect(getFilters()).toMatchObject({ statuses: [], categories: [], districts: [] });
    await waitFor(() => expect(mapCalls().at(-1)).toBe('/api/assets/map'));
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

describe('asset popup (CR-03)', () => {
  const popup = async (index = 0) => (await screen.findAllByTestId('popup'))[index]!;

  it('clicking an asset opens a popup with number, name, category, status, photo, place, date, coordinates and last edit', async () => {
    stub(ADMIN);
    open();
    fireEvent.click((await screen.findAllByTestId('mock-marker'))[0]!);
    const card = await popup();
    expect(card.textContent).toContain('Street light A');
    expect(card.textContent).toContain('GA-000001');
    expect(card.textContent).toContain('Street lights');
    expect(card.textContent).toContain('Good condition');
    await waitFor(() => expect(card.querySelector('img')?.getAttribute('src')).toBe('/api/photos/x.jpg'));
    await waitFor(() => expect(within(card).getByTestId('popup-district').textContent).toBe('Al Olaya'));
    expect(within(card).getByTestId('popup-municipality').textContent).toBe('Dammam');
    expect(within(card).getByTestId('popup-registered').textContent).toContain('10 December 2026'); // Gregorian
    expect(within(card).getByTestId('popup-registered').textContent).toContain('AH'); // and Hijri
    expect(within(card).getByTestId('popup-coordinates').textContent).toBe('26.420700, 50.088800');
    expect(within(card).getByTestId('popup-edited').textContent).toContain('Noura Al-Otaibi');
    expect(within(card).getByTestId('view-details').getAttribute('href')).toBe('/assets/1');
    expect(within(card).getByTestId('popup-photo').getAttribute('href')).toBe('/assets/1');
    expect(map().getAttribute('data-selected')).toBe('1');
  });

  it('shows the asset name as text, never as markup', async () => {
    stub(ADMIN, () => ({ json: { columns: COLUMNS, rows: [[1, 'GA-000001', '<img src=x onerror=alert(1)>', 1, 'good', 50.0888, 26.4207]], total: 1 } }));
    open();
    fireEvent.click((await screen.findAllByTestId('mock-marker'))[0]!);
    const card = await popup();
    expect(within(card).getByTestId('popup-name').textContent).toBe('<img src=x onerror=alert(1)>');
    expect(card.querySelector('img[src="x"]')).toBeNull();
  });

  it('an imported asset without a photo says "No photo", and an asset not edited yet shows a dash', async () => {
    stub(ADMIN);
    open();
    fireEvent.click((await screen.findAllByTestId('mock-marker'))[1]!);
    const card = await popup();
    expect(card.textContent).toContain('No photo');
    await waitFor(() => expect(within(card).getByTestId('popup-edited').textContent).toBe('—'));
    expect(within(card).getByTestId('popup-district').textContent).toBe('—'); // no district covers it
  });

  it('Edit is offered only when the server says this user may edit this asset (role and geofence)', async () => {
    stub(ADMIN);
    open();
    fireEvent.click((await screen.findAllByTestId('mock-marker'))[0]!);
    let card = await popup();
    await waitFor(() => expect(within(card).getByTestId('popup-edit').getAttribute('href')).toBe('/assets/1/edit'));
    cleanup();
    canEdit = false;
    stub(VIEWER);
    open();
    fireEvent.click((await screen.findAllByTestId('mock-marker'))[0]!);
    card = await popup();
    await waitFor(() => expect(within(card).getByTestId('popup-district').textContent).toBe('Al Olaya'));
    expect(within(card).queryByTestId('popup-edit')).toBeNull();
    expect(within(card).getByTestId('view-details')).toBeTruthy();
  });

  it('Zoom to moves the map to the asset; the close button and Esc close the popup', async () => {
    stub(ADMIN);
    open();
    fireEvent.click((await screen.findAllByTestId('mock-marker'))[0]!);
    const card = await popup();
    fireEvent.click(within(card).getByTestId('popup-zoom'));
    expect(focused).toEqual([26.4207]);
    fireEvent.click(within(card).getByTestId('popup-close'));
    expect(screen.queryAllByTestId('popup')).toHaveLength(0);
    fireEvent.click((await screen.findAllByTestId('mock-marker'))[0]!);
    await popup();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryAllByTestId('popup')).toHaveLength(0);
  });

  it('a click on a cluster lists all its assets; one opens its card, Back returns to the list, Esc closes (BO retest 1.1.0)', async () => {
    stub(ADMIN);
    open();
    fireEvent.click(await screen.findByTestId('mock-cluster'));
    const list = (await screen.findAllByTestId('popup-group'))[0]!;
    expect(within(list).getByTestId('popup-group-title').textContent).toBe('3 assets at this place');
    const rows = within(list).getAllByTestId('popup-group-row');
    expect(rows.map((r) => r.textContent)).toEqual([expect.stringContaining('Street light A'), expect.stringContaining('عمود ب'), expect.stringContaining('Sign 3')]);
    fireEvent.click(rows[2]!);
    const card = await popup();
    expect(card.textContent).toContain('Sign 3');
    expect(map().getAttribute('data-selected')).toBe('3');
    fireEvent.click(within(card).getByTestId('popup-back'));
    expect((await screen.findAllByTestId('popup-group')).length).toBeGreaterThan(0);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryAllByTestId('popup-group')).toHaveLength(0);
    // a single asset picked on the map has no Back
    fireEvent.click((await screen.findAllByTestId('mock-marker'))[0]!);
    expect(within(await popup()).queryByTestId('popup-back')).toBeNull();
  });

  it('Esc closes the filter panel first and keeps the popup', async () => {
    stub(ADMIN);
    open();
    fireEvent.click((await screen.findAllByTestId('mock-marker'))[0]!);
    await popup();
    await openPanel();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByTestId('filter-panel')).toBeNull();
    expect(screen.queryAllByTestId('popup').length).toBeGreaterThan(0);
  });

  it('the popup is shown both anchored on the map (desktop) and in the phone sheet, with the same fields', async () => {
    stub(ADMIN);
    open();
    fireEvent.click((await screen.findAllByTestId('mock-marker'))[0]!);
    const cards = await screen.findAllByTestId('popup');
    expect(cards).toHaveLength(2);
    await waitFor(() => expect(within(cards[1]!).getByTestId('popup-district').textContent).toBe('Al Olaya'));
    expect(within(screen.getByTestId('sheet')).getByTestId('popup-fields')).toBeTruthy();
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
