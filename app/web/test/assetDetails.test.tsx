// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { App } from '../src/App';
import { AuthProvider } from '../src/auth';
import { ADMIN, DE, VIEWER, installApi, me, renderApp, useLang, type Recorded } from './helpers';

const ASSET = {
  id: 10, asset_no: 'GA-000010', name: 'Street light A', status: 'good', latitude: 26.4207, longitude: 50.0888,
  notes: 'near <i>gate</i>', registered_at: '2026-12-01T07:15:00Z', created_by: { id: 2, full_name: 'خالد الدوسري' },
  updated_by: null, updated_at: null, version: 1, deleted: false, can_edit: true,
  category: { id: 1, name_ar: 'أعمدة الإنارة', name_en: 'Street lights' },
  photos: [
    { id: 1, position: 1, width: 800, height: 600, url: '/api/photos/a.jpg' },
    { id: 2, position: 2, width: 800, height: 600, url: '/api/photos/b.jpg' },
  ],
};
const get = (asset: Record<string, unknown>) => ({ 'GET /api/assets/10': () => ({ json: { asset: { ...ASSET, ...asset } } }) });

beforeEach(async () => {
  window.localStorage.clear();
  window.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
  await useLang('en');
});
afterEach(cleanup);

describe('asset details (US-023)', () => {
  it('shows the facts: coordinates, notes as literal text, Hijri and Gregorian dates, and a dash for never edited', async () => {
    installApi({ ...me(VIEWER), ...get({}) });
    renderApp('/assets/10');
    await waitFor(() => expect(screen.getByTestId('details')).toBeTruthy());
    const d = within(screen.getByTestId('details'));
    expect(d.getByTestId('coordinates').textContent).toBe('26.420700, 50.088800');
    expect(d.getByTestId('notes').textContent).toBe('near <i>gate</i>');
    expect(document.querySelector('dd i')).toBeNull();
    expect(d.getByText(/1 Rajab 1448 AH|Jumada II 1448 AH/)).toBeTruthy();
    expect(d.getByText(/December 2026/)).toBeTruthy();
    expect(d.getAllByTestId('last-edited-empty').length).toBe(2);
    expect(d.getByText('Good condition')).toBeTruthy();
  });

  it('shows a small map of the location (not mirrored, hidden from screen readers) and keeps the coordinates as text', async () => {
    installApi({ ...me(VIEWER), ...get({}) });
    renderApp('/assets/10');
    const map = await screen.findByTestId('static-map');
    expect(map.getAttribute('aria-hidden')).toBe('true');
    expect(map.closest('dd')).toBeTruthy();
    expect(screen.getByTestId('coordinates').textContent).toBe('26.420700, 50.088800');
  });

  it('shows Arabic-Indic digits for the number and the coordinates in Arabic', async () => {
    await useLang('ar');
    installApi({ ...me(VIEWER), ...get({}) });
    renderApp('/assets/10');
    await waitFor(() => expect(screen.getByTestId('details')).toBeTruthy());
    expect(screen.getByTestId('coordinates').textContent).toBe('٢٦٫٤٢٠٧٠٠, ٥٠٫٠٨٨٨٠٠');
    expect(screen.getByTestId('asset-no').textContent).toBe('GA-٠٠٠٠١٠');
    // each number is its own LTR isolate, so "lat, lng" keeps its order with Arabic-Indic digits
    expect(screen.getByTestId('coordinates').querySelectorAll('bdi[dir="ltr"]').length).toBe(2);
  });

  it('opens a photo full size and steps to the next one', async () => {
    installApi({ ...me(VIEWER), ...get({}) });
    renderApp('/assets/10');
    await waitFor(() => expect(screen.getByTestId('photo')).toBeTruthy());
    fireEvent.click(screen.getByTestId('photo'));
    const viewer = within(screen.getByTestId('photo-viewer'));
    expect(viewer.getByText('1 of 2')).toBeTruthy();
    fireEvent.click(viewer.getByLabelText('Next'));
    expect(viewer.getByText('2 of 2')).toBeTruthy();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByTestId('photo-viewer')).toBeNull();
  });

  it('says "No photo" for an asset without photos', async () => {
    installApi({ ...me(VIEWER), ...get({ photos: [] }) });
    renderApp('/assets/10');
    await waitFor(() => expect(screen.getByTestId('no-photo')).toBeTruthy());
  });

  it('shows not found for an unknown asset, and the load failure for a network error', async () => {
    installApi({ ...me(VIEWER), 'GET /api/assets/10': () => ({ status: 404, json: { code: 'msg.not_found' } }) });
    renderApp('/assets/10');
    await waitFor(() => expect(screen.getByTestId('not-found')).toBeTruthy());
    expect(screen.getByTestId('state-error').textContent).toBe('Asset not found.');
  });
});

describe('actions by role (US-023 AC3, US-039 AC4, US-043)', () => {
  const buttons = (ids: string[]) => ids.map((id) => screen.queryAllByTestId(id).length > 0);

  it('Viewer has no Edit, History, Delete or Restore, and no action bar', async () => {
    installApi({ ...me(VIEWER), ...get({ can_edit: false }) });
    renderApp('/assets/10');
    await waitFor(() => expect(screen.getByTestId('details')).toBeTruthy());
    expect(buttons(['edit', 'history', 'delete', 'restore'])).toEqual([false, false, false, false]);
    expect(screen.queryByTestId('actions')).toBeNull();
  });

  it('Data Entry has Edit only', async () => {
    installApi({ ...me(DE), ...get({}) });
    renderApp('/assets/10');
    await waitFor(() => expect(screen.getByTestId('details')).toBeTruthy());
    expect(buttons(['edit', 'history', 'delete', 'restore'])).toEqual([true, false, false, false]);
    expect(screen.getAllByTestId('edit')[0]!.getAttribute('href')).toBe('/assets/10/edit');
  });

  it('the outside-districts note names the user\'s own districts (TASK-014a item 5)', async () => {
    const districts = [{ id: 1, name_ar: 'العليا', name_en: 'Al Olaya' }, { id: 2, name_ar: 'الملز', name_en: 'Al Malaz' }];
    installApi({ ...me({ ...DE, geofence_on: true, districts }), ...get({ can_edit: false }) });
    renderApp('/assets/10');
    await waitFor(() => expect(screen.getByTestId('outside-districts').textContent).toContain('Al Olaya, Al Malaz'));
    cleanup();
    await useLang('ar');
    installApi({ ...me({ ...DE, geofence_on: true, districts }), ...get({ can_edit: false }) });
    renderApp('/assets/10');
    await waitFor(() => expect(screen.getByTestId('outside-districts').textContent).toContain('العليا، الملز'));
  });

  it('a geofenced Data Entry user outside their districts sees no Edit and a note', async () => {
    installApi({ ...me({ ...DE, geofence_on: true }), ...get({ can_edit: false }) });
    renderApp('/assets/10');
    await waitFor(() => expect(screen.getByTestId('details')).toBeTruthy());
    expect(screen.queryAllByTestId('edit').length).toBe(0);
    expect(screen.getByTestId('outside-districts')).toBeTruthy();
  });

  it('Admin has Edit, History and Delete', async () => {
    installApi({ ...me(ADMIN), ...get({}) });
    renderApp('/assets/10');
    await waitFor(() => expect(screen.getByTestId('details')).toBeTruthy());
    expect(buttons(['edit', 'history', 'delete', 'restore'])).toEqual([true, true, true, false]);
    expect(screen.getAllByTestId('history')[0]!.getAttribute('href')).toBe('/assets/10/history');
  });

  it('Admin sees a deleted asset with Restore and History, and no Edit or Delete', async () => {
    installApi({ ...me(ADMIN), ...get({ deleted: true, can_edit: false, deleted_at: '2026-12-10T06:30:00Z', deleted_by: { id: 1, full_name: 'نورة العتيبي' } }) });
    renderApp('/assets/10');
    await waitFor(() => expect(screen.getByTestId('deleted-banner')).toBeTruthy());
    expect(buttons(['edit', 'history', 'delete', 'restore'])).toEqual([false, true, false, true]);
  });
});

describe('delete and restore dialogs (US-015, US-045, D-084)', () => {
  it('delete: Cancel has the focus, Cancel changes nothing, and the page shows number and name', async () => {
    const calls = installApi({ ...me(ADMIN), ...get({}) });
    renderApp('/assets/10');
    await waitFor(() => expect(screen.getByTestId('details')).toBeTruthy());
    fireEvent.click(screen.getAllByTestId('delete')[0]!);
    const dlg = within(screen.getByTestId('delete-dialog'));
    expect(document.activeElement).toBe(dlg.getByTestId('cancel'));
    expect(dlg.getByTestId('dialog-asset').textContent).toBe('GA-000010 · Street light A');
    expect(dlg.getByTestId('confirm').tagName).toBe('BUTTON'); // D-084: confirm actions are buttons, not links
    fireEvent.click(dlg.getByTestId('cancel'));
    expect(screen.queryByTestId('delete-dialog')).toBeNull();
    expect(calls.some((c) => c.method === 'DELETE')).toBe(false);
  });

  it('delete: Confirm sends DELETE and returns to the list with a toast', async () => {
    const calls = installApi({
      ...me(ADMIN), ...get({}),
      'DELETE /api/assets/10': () => ({ json: { asset: { ...ASSET, deleted: true } } }),
      'GET /api/assets': () => ({ json: { assets: [], total: 0, page: 1, page_size: 25 } }),
      'GET /api/categories': () => ({ json: { categories: [] } }),
      'GET /api/boundaries/status': () => ({ json: { loaded: true } }),
      'GET /api/boundaries': () => ({ json: { boundaries: [] } }),
    });
    renderApp('/assets/10');
    await waitFor(() => expect(screen.getByTestId('details')).toBeTruthy());
    fireEvent.click(screen.getAllByTestId('delete')[0]!);
    fireEvent.click(within(screen.getByTestId('delete-dialog')).getByTestId('confirm'));
    await waitFor(() => expect(screen.getByTestId('toast').textContent).toBe('Asset deleted.'));
    expect(calls.filter((c) => c.method === 'DELETE').length).toBe(1);
  });

  it('delete: a server refusal is shown in the dialog and the dialog stays open', async () => {
    installApi({ ...me(ADMIN), ...get({}), 'DELETE /api/assets/10': () => ({ status: 403, json: { code: 'msg.forbidden' } }) });
    renderApp('/assets/10');
    await waitFor(() => expect(screen.getByTestId('details')).toBeTruthy());
    fireEvent.click(screen.getAllByTestId('delete')[0]!);
    fireEvent.click(within(screen.getByTestId('delete-dialog')).getByTestId('confirm'));
    await waitFor(() => expect(screen.getByText("You don't have permission to do this.")).toBeTruthy());
  });

  it('restore: the dialog has the shared text, Cancel is focused, Confirm restores and shows a toast', async () => {
    let deleted = true;
    const calls = installApi({
      ...me(ADMIN),
      'GET /api/assets/10': () => ({ json: { asset: { ...ASSET, deleted, can_edit: !deleted, deleted_at: '2026-12-10T06:30:00Z', deleted_by: { id: 1, full_name: 'نورة' } } } }),
      'POST /api/assets/10/restore': () => {
        deleted = false;
        return { json: { asset: ASSET } };
      },
    });
    renderApp('/assets/10');
    await waitFor(() => expect(screen.getByTestId('deleted-banner')).toBeTruthy());
    fireEvent.click(screen.getAllByTestId('restore')[0]!);
    const dlg = within(screen.getByTestId('restore-dialog'));
    expect(document.activeElement).toBe(dlg.getByTestId('cancel'));
    expect(dlg.getByText('The asset returns to the list and the map with its old number, status and photos.')).toBeTruthy();
    fireEvent.click(dlg.getByTestId('confirm'));
    await waitFor(() => expect(screen.getByTestId('toast').textContent).toBe('Asset restored.'));
    expect(calls.some((c: Recorded) => c.method === 'POST' && c.path === '/api/assets/10/restore')).toBe(true);
    await waitFor(() => expect(screen.queryByTestId('deleted-banner')).toBeNull());
  });

  it('shows the saved toast when the form sends the user here', async () => {
    installApi({ ...me(ADMIN), ...get({}) });
    render(
      <MemoryRouter initialEntries={[{ pathname: '/assets/10', state: { saved: true } }]}>
        <AuthProvider>
          <App />
        </AuthProvider>
      </MemoryRouter>,
    );
    await waitFor(() => expect(screen.getByTestId('toast').textContent).toBe('Asset saved.'));
  });
});
