// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { forwardRef, useImperativeHandle } from 'react';
import { MemoryRouter, useLocation } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/App';
import { AuthProvider } from '../src/auth';
import { ADMIN, DE, VIEWER } from './helpers';
import i18n from '../src/i18n';

// The map is a canvas that jsdom cannot draw: the picker is replaced by two buttons that do what the real one does
// (the user puts the pin on a point; the page asks it to move). Everything else is the real page.
vi.mock('../src/map/PickerMap', () => ({
  PickerMap: forwardRef(function PickerMapMock(props: { onPick: (lat: number, lng: number) => void; districts?: { id: number }[] }, ref) {
    useImperativeHandle(ref, () => ({ zoomIn() {}, zoomOut() {}, setCenter() {} }));
    return (
      <div data-test="picker-map" data-districts={(props.districts ?? []).map((d) => d.id).join(',')}>
        <button type="button" data-test="mock-pick" onClick={() => props.onPick(26.4207, 50.0888)}>pick</button>
      </div>
    );
  }),
}));

interface Req {
  method: string;
  path: string;
  form?: FormData;
}
type Reply = { status?: number; json?: unknown };
let calls: Req[] = [];

function stubApi(user: unknown, routes: Record<string, (r: Req) => Reply>) {
  calls = [];
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const method = (init?.method ?? 'GET').toUpperCase();
    const path = String(input);
    const req: Req = { method, path, form: init?.body instanceof FormData ? init.body : undefined };
    calls.push(req);
    const base = { 'GET /api/auth/me': () => ({ json: { user } }), 'GET /api/categories': () => ({ json: { categories: CATS } }) };
    const h = ({ ...base, ...routes } as Record<string, (r: Req) => Reply>)[`${method} ${path.split('?')[0]}`];
    const out = h ? h(req) : { status: 404, json: { code: 'msg.route_not_found' } };
    const status = out.status ?? 200;
    return { ok: status < 300, status, json: async () => out.json ?? {} } as Response;
  }) as typeof fetch;
}

const CATS = [
  { id: 1, name_ar: 'أعمدة الإنارة', name_en: 'Street lights', nearby_distance_m: 10, asset_count: 6 },
  { id: 2, name_ar: 'الأشجار', name_en: 'Trees', nearby_distance_m: 10, asset_count: 4 },
];
const ASSET = {
  id: 10, asset_no: 'GA-000010', name: 'Street light A', category: { id: 1, name_ar: 'أعمدة الإنارة', name_en: 'Street lights' }, status: 'good',
  latitude: 26.4207, longitude: 50.0888, notes: 'old', registered_at: '2026-12-01T07:15:00Z', created_by: { id: 2, full_name: 'خالد الدوسري' }, updated_by: null,
  updated_at: null, version: 3, photos: [{ id: 7, position: 1, width: 10, height: 10, url: '/api/photos/a.jpg' }], deleted: false, can_edit: true,
};

function Where() {
  return <i data-test="where">{useLocation().pathname}</i>;
}
function open(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <App />
        <Where />
      </AuthProvider>
    </MemoryRouter>,
  );
}
const jpeg = (name = 'a.jpg', size = 10) => new File([new Uint8Array(size)], name, { type: 'image/jpeg' });
const type = (id: string, value: string) => fireEvent.change(screen.getByTestId(id), { target: { value } });
async function ready() {
  await waitFor(() => expect(screen.getByTestId('asset-form')).toBeTruthy());
  await waitFor(() => expect((screen.getByTestId('category') as HTMLSelectElement).options.length).toBeGreaterThan(1));
}
async function fillValid() {
  type('name', 'Street light B');
  type('category', '1');
  fireEvent.click(within(screen.getByTestId('status')).getByLabelText(/Good condition/));
  fireEvent.click(screen.getByTestId('mock-pick'));
  fireEvent.change(screen.getByTestId('photo-input'), { target: { files: [jpeg()] } });
}

// The desktop layout puts the picker beside the form; the phone layout opens it full screen.
function setViewport(kind: 'desktop' | 'phone') {
  window.matchMedia = ((q: string) => ({ matches: kind === 'desktop' && q.includes('min-width: 1024px'), addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
}

beforeEach(async () => {
  window.localStorage.clear();
  setViewport('desktop');
  URL.createObjectURL = () => 'blob:x';
  URL.revokeObjectURL = () => undefined;
  await i18n.changeLanguage('en');
});
afterEach(cleanup);

describe('add asset (US-009 to US-013)', () => {
  it('saves with every field in one multipart request and opens the new asset', async () => {
    stubApi(DE, { 'POST /api/assets': () => ({ status: 201, json: { asset: { id: 55 } } }) });
    open('/assets/new');
    await ready();
    await fillValid();
    fireEvent.click(screen.getByTestId('save'));
    await waitFor(() => expect(screen.getByTestId('where').textContent).toBe('/assets/55'));
    const post = calls.find((c) => c.method === 'POST')!;
    expect(post.form!.get('name')).toBe('Street light B');
    expect(post.form!.get('category_id')).toBe('1');
    expect(post.form!.get('status')).toBe('good');
    expect(post.form!.get('latitude')).toBe('26.420700');
    expect(post.form!.get('longitude')).toBe('50.088800');
    expect(post.form!.getAll('photos')).toHaveLength(1);
    expect(post.form!.has('confirm_nearby')).toBe(false);
  });

  it('does not send an empty form: each missing field gets its message (no status is preselected)', async () => {
    stubApi(DE, {});
    open('/assets/new');
    await ready();
    expect((screen.getAllByRole('radio') as HTMLInputElement[]).some((r) => r.checked)).toBe(false);
    fireEvent.click(screen.getByTestId('save'));
    await waitFor(() => expect(screen.getByTestId('summary')).toBeTruthy());
    expect(calls.some((c) => c.method === 'POST')).toBe(false);
    expect(screen.getByTestId('location').textContent).toContain('Set the asset location.');
    expect(screen.getByTestId('photos').textContent).toContain('Add at least one photo.');
  });

  it('a Viewer who types the address gets the no-permission page, not the form (US-003)', async () => {
    stubApi(VIEWER, {});
    open('/assets/new');
    await waitFor(() => expect(screen.getByTestId('forbidden')).toBeTruthy());
    expect(screen.queryByTestId('asset-form')).toBeNull();
  });

  it('accepts typed coordinates in Arabic-Indic digits and refuses numbers out of range', async () => {
    stubApi(DE, { 'POST /api/assets': () => ({ status: 201, json: { asset: { id: 1 } } }) });
    open('/assets/new');
    await ready();
    type('latitude', '٢٦٫٤٢٠٧');
    type('longitude', '٥٠٫٠٨٨٨');
    expect(screen.queryByText(/valid latitude|Latitude must be/)).toBeNull();
    type('latitude', '95');
    expect(screen.getByTestId('location').textContent).toContain('Latitude must be a number from -90 to 90.');
    type('latitude', '٢٦٫٤٢٠٧');
    type('name', 'N');
    type('category', '1');
    fireEvent.click(within(screen.getByTestId('status')).getByLabelText(/Good condition/));
    fireEvent.change(screen.getByTestId('photo-input'), { target: { files: [jpeg()] } });
    fireEvent.click(screen.getByTestId('save'));
    await waitFor(() => expect(calls.some((c) => c.method === 'POST')).toBe(true));
    expect(calls.find((c) => c.method === 'POST')!.form!.get('latitude')).toBe('26.420700');
  });

  it('shows a live counter, no hard maxlength, and blocks Save over 150 characters (D-081)', async () => {
    stubApi(DE, {});
    open('/assets/new');
    await ready();
    const name = screen.getByTestId('name') as HTMLInputElement;
    expect(name.getAttribute('maxlength')).toBeNull();
    type('name', 'x'.repeat(151));
    expect(screen.getByTestId('name-counter').textContent).toBe('151 / 150');
    expect(screen.getByTestId('save').hasAttribute('disabled')).toBe(true);
    expect(screen.getByTestId('asset-form').textContent).toContain('Maximum 150 characters.');
  });

  it('takes at most three photos, JPG or PNG up to 10 MB, and a photo can be removed (US-012)', async () => {
    stubApi(DE, {});
    open('/assets/new');
    await ready();
    const input = screen.getByTestId('photo-input');
    fireEvent.change(input, { target: { files: [jpeg('a.jpg'), jpeg('b.jpg'), jpeg('c.jpg')] } });
    expect(screen.getAllByTestId('photo-slot')).toHaveLength(3);
    expect(screen.queryByTestId('photo-add')).toBeNull();
    fireEvent.click(screen.getAllByTestId('photo-remove')[0]!);
    expect(screen.getAllByTestId('photo-slot')).toHaveLength(2);
    expect(screen.getByTestId('photo-add')).toBeTruthy();
    fireEvent.change(input, { target: { files: [new File(['x'], 'a.gif', { type: 'image/gif' })] } });
    expect(screen.getByTestId('photos').textContent).toContain('JPG or PNG');
    fireEvent.change(input, { target: { files: [jpeg('big.jpg', 10 * 1024 * 1024 + 1)] } });
    expect(screen.getByTestId('photos').textContent).toContain('larger than 10 MB');
  });
});

describe('location picker on a phone (D-079)', () => {
  it('opens full screen from Set location on map, takes the pin position, and Use this location closes it', async () => {
    setViewport('phone');
    stubApi(DE, {});
    open('/assets/new');
    await ready();
    expect(screen.queryByTestId('picker')).toBeNull();
    fireEvent.click(screen.getByTestId('set-on-map'));
    const picker = await screen.findByTestId('picker');
    expect((within(picker).getByTestId('use-this-location') as HTMLButtonElement).disabled).toBe(true); // nothing set yet
    fireEvent.click(within(picker).getByTestId('mock-pick'));
    expect((within(picker).getByTestId('picker-latitude') as HTMLInputElement).value).toBe('26.420700');
    fireEvent.click(within(picker).getByTestId('use-this-location'));
    expect(screen.queryByTestId('picker')).toBeNull();
    expect((screen.getByTestId('latitude') as HTMLInputElement).value).toBe('26.420700');
  });
  it('the close button puts back what was there before the picker opened', async () => {
    setViewport('phone');
    stubApi(DE, {});
    open('/assets/new');
    await ready();
    fireEvent.click(screen.getByTestId('set-on-map'));
    fireEvent.click(within(await screen.findByTestId('picker')).getByTestId('mock-pick'));
    fireEvent.click(screen.getByTestId('picker-close'));
    expect((screen.getByTestId('latitude') as HTMLInputElement).value).toBe('');
  });
});

describe('nearby warning (US-013, BR-026 step 5)', () => {
  const NEARBY = { code: 'msg.nearby_warning', nearby: [{ id: 5, asset_no: 'GA-000005', name: 'Light 5', distance_m: 4 }, { id: 6, asset_no: 'GA-000006', name: 'Light 6', distance_m: 9 }] };

  it('lists the nearby assets, puts Save anyway first and focuses Cancel; Save anyway resends with confirm_nearby', async () => {
    let n = 0;
    stubApi(DE, { 'POST /api/assets': () => (++n === 1 ? { status: 409, json: NEARBY } : { status: 201, json: { asset: { id: 9 } } }) });
    open('/assets/new');
    await ready();
    await fillValid();
    fireEvent.click(screen.getByTestId('save'));
    const dlg = await screen.findByTestId('nearby-dialog');
    expect(within(dlg).getAllByRole('listitem')).toHaveLength(2);
    expect(dlg.textContent).toContain('GA-000005');
    const buttons = within(dlg).getAllByRole('button');
    expect(buttons[0]!.getAttribute('data-test')).toBe('save-anyway');
    expect(document.activeElement).toBe(within(dlg).getByTestId('cancel-nearby'));
    fireEvent.click(within(dlg).getByTestId('save-anyway'));
    await waitFor(() => expect(screen.getByTestId('where').textContent).toBe('/assets/9'));
    const posts = calls.filter((c) => c.method === 'POST');
    expect(posts).toHaveLength(2);
    expect(posts[0]!.form!.has('confirm_nearby')).toBe(false);
    expect(posts[1]!.form!.get('confirm_nearby')).toBe('true');
  });

  it('Cancel closes the dialog and keeps every entry; nothing more is sent', async () => {
    stubApi(DE, { 'POST /api/assets': () => ({ status: 409, json: NEARBY }) });
    open('/assets/new');
    await ready();
    await fillValid();
    fireEvent.click(screen.getByTestId('save'));
    fireEvent.click(await screen.findByTestId('cancel-nearby'));
    expect(screen.queryByTestId('nearby-dialog')).toBeNull();
    expect((screen.getByTestId('name') as HTMLInputElement).value).toBe('Street light B');
    expect(calls.filter((c) => c.method === 'POST')).toHaveLength(1);
  });
});

describe('refusals from the server (US-011, US-036, BR-026)', () => {
  const submit = async (reply: Reply) => {
    stubApi(DE, { 'POST /api/assets': () => reply });
    open('/assets/new');
    await ready();
    await fillValid();
    fireEvent.click(screen.getByTestId('save'));
  };
  it('outside the Eastern Province: a banner in the location card', async () => {
    await submit({ status: 422, json: { code: 'msg.outside_province', field: 'location' } });
    await waitFor(() => expect(screen.getByTestId('outside').textContent).toContain('outside the Eastern Province'));
  });
  it('geofence: a block that names the allowed districts, not a warning', async () => {
    await submit({ status: 403, json: { code: 'msg.geofence_blocked', params: { districts: 'Al Olaya' } } });
    await waitFor(() => expect(screen.getByTestId('geofence').textContent).toContain('Al Olaya'));
    expect(screen.queryByTestId('nearby-dialog')).toBeNull();
  });
  it('US-041: the map of a geofenced Data Entry user gets their districts to outline; others get none', async () => {
    stubApi({ ...DE, geofence_on: true, districts: [{ id: 1, name_ar: 'العليا', name_en: 'Al Olaya', code: '230', muni_code: '10513' }] }, {});
    open('/assets/new');
    await ready();
    await waitFor(() => expect(screen.getAllByTestId('picker-map')[0]!.getAttribute('data-districts')).toBe('1'));
    cleanup();
    stubApi(DE, {});
    open('/assets/new');
    await ready();
    await waitFor(() => expect(screen.getAllByTestId('picker-map')[0]!.getAttribute('data-districts')).toBe(''));
  });

  it('geofence: names the districts from the signed-in user (/me), in the language of the page', async () => {
    const geofenced = { ...DE, geofence_on: true, districts: [{ id: 1, name_ar: 'العليا', name_en: 'Al Olaya' }, { id: 2, name_ar: 'الملز', name_en: null }] };
    stubApi(geofenced, { 'POST /api/assets': () => ({ status: 403, json: { code: 'msg.geofence_blocked', params: { districts: 'stale server text' } } }) });
    open('/assets/new');
    await ready();
    await fillValid();
    fireEvent.click(screen.getByTestId('save'));
    await waitFor(() => expect(screen.getByTestId('geofence').textContent).toContain('Al Olaya, الملز'));
    expect(screen.getByTestId('geofence').textContent).not.toContain('stale server text');
  });
  it('boundaries unavailable for a geofenced user', async () => {
    await submit({ status: 503, json: { code: 'msg.boundaries_unavailable' } });
    await waitFor(() => expect(screen.getByTestId('nobound')).toBeTruthy());
  });
  it('a failed save keeps the entries and says so', async () => {
    await submit({ status: 500, json: { code: 'msg.server_error' } });
    await waitFor(() => expect(screen.getByTestId('save-failed')).toBeTruthy());
    expect((screen.getByTestId('name') as HTMLInputElement).value).toBe('Street light B');
  });
});

describe('edit asset (US-014, BR-025)', () => {
  const edit = (extra: Record<string, (r: Req) => Reply> = {}) =>
    stubApi(ADMIN, { 'GET /api/assets/10': () => ({ json: { asset: ASSET } }), ...extra });

  it('fills the form, shows the number as read-only, and sends the version and the photos to keep', async () => {
    edit({ 'PUT /api/assets/10': () => ({ json: { asset: { id: 10 } } }) });
    open('/assets/10/edit');
    await waitFor(() => expect((screen.getByTestId('name') as HTMLInputElement).value).toBe('Street light A'));
    expect(screen.getByTestId('readonly').textContent).toContain('GA-000010');
    expect((screen.getByTestId('category') as HTMLSelectElement).value).toBe('1');
    type('name', 'Street light A2');
    fireEvent.click(screen.getByTestId('save'));
    await waitFor(() => expect(screen.getByTestId('where').textContent).toBe('/assets/10'));
    const put = calls.find((c) => c.method === 'PUT')!;
    expect(put.form!.get('version')).toBe('3');
    expect(put.form!.get('keep_photos')).toBe('7');
    expect(put.form!.get('name')).toBe('Street light A2');
  });

  it('an edit conflict shows the banner with Reload, which loads the current asset again', async () => {
    let gets = 0;
    edit({
      'GET /api/assets/10': () => ({ json: { asset: { ...ASSET, name: ++gets > 1 ? 'Changed by someone' : ASSET.name } } }),
      'PUT /api/assets/10': () => ({ status: 409, json: { code: 'msg.edit_conflict' } }),
    });
    open('/assets/10/edit');
    await waitFor(() => expect((screen.getByTestId('name') as HTMLInputElement).value).toBe('Street light A'));
    fireEvent.click(screen.getByTestId('save'));
    const banner = await screen.findByTestId('conflict');
    fireEvent.click(within(banner).getByTestId('reload'));
    await waitFor(() => expect((screen.getByTestId('name') as HTMLInputElement).value).toBe('Changed by someone'));
    expect(screen.queryByTestId('conflict')).toBeNull();
  });

  it('an asset the user may not edit (outside their districts) opens no form', async () => {
    edit({ 'GET /api/assets/10': () => ({ json: { asset: { ...ASSET, can_edit: false } } }) });
    open('/assets/10/edit');
    await waitFor(() => expect(screen.getByTestId('forbidden')).toBeTruthy());
    expect(screen.queryByTestId('asset-form')).toBeNull();
  });
});

describe('discard (US-009)', () => {
  it('asks before throwing away entries; Keep editing is focused and Discard leaves', async () => {
    stubApi(DE, {});
    open('/assets/new');
    await ready();
    fireEvent.click(screen.getByTestId('cancel'));
    expect(screen.queryByTestId('discard-dialog')).toBeNull(); // nothing typed yet: leaves at once
    await waitFor(() => expect(screen.getByTestId('where').textContent).not.toBe('/assets/new'));
  });
  it('with entries, Cancel opens the dialog', async () => {
    stubApi(DE, {});
    open('/assets/new');
    await ready();
    type('name', 'abc');
    fireEvent.click(screen.getByTestId('cancel'));
    const dlg = await screen.findByTestId('discard-dialog');
    expect(document.activeElement).toBe(within(dlg).getByTestId('keep-editing'));
    fireEvent.click(within(dlg).getByTestId('keep-editing'));
    expect(screen.queryByTestId('discard-dialog')).toBeNull();
    fireEvent.click(screen.getByTestId('cancel'));
    fireEvent.click(within(await screen.findByTestId('discard-dialog')).getByTestId('discard'));
    await waitFor(() => expect(screen.getByTestId('where').textContent).not.toBe('/assets/new'));
  });
});
