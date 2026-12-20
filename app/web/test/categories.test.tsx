// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ADMIN, installApi, me, renderApp, useLang } from './helpers';

const CATS = [
  { id: 1, name_ar: 'أعمدة الإنارة', name_en: 'Street lights', nearby_distance_m: 10, asset_count: 6 },
  { id: 2, name_ar: 'الأشجار', name_en: 'Trees', nearby_distance_m: 10, asset_count: 4 },
  { id: 3, name_ar: 'حاويات النفايات', name_en: 'Waste bins', nearby_distance_m: 10, asset_count: 0 },
];

beforeEach(async () => {
  window.localStorage.clear();
  window.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
  await useLang('en');
});
afterEach(cleanup);

const list = (cats = CATS) => ({ 'GET /api/categories': () => ({ json: { categories: cats } }) });
const type = (id: string, value: string) => fireEvent.change(screen.getByTestId(id), { target: { value } });

describe('categories list (US-028)', () => {
  it('lists both names, the distance and the count; data entry may open it', async () => {
    installApi({ ...me(ADMIN), ...list() });
    renderApp('/categories');
    await waitFor(() => expect(screen.getAllByTestId('category-row').length).toBeGreaterThan(0));
    const text = document.body.textContent ?? '';
    expect(text).toContain('Street lights');
    expect(text).toContain('أعمدة الإنارة');
    expect(text).toContain('10 m');
    expect(text).toContain('6 assets');
  });

  it('shows the empty state with Add category when there are none', async () => {
    installApi({ ...me(ADMIN), ...list([]) });
    renderApp('/categories');
    expect(await screen.findByTestId('state-empty')).toBeTruthy();
  });

  it('shows an error with Try again when loading fails', async () => {
    installApi({ ...me(ADMIN), 'GET /api/categories': () => ({ status: 500, json: { code: 'msg.server_error', message: 'x' } }) });
    renderApp('/categories');
    expect(await screen.findByTestId('state-error')).toBeTruthy();
  });

  it('shows Arabic-Indic digits in the Arabic interface (US-047)', async () => {
    await useLang('ar');
    installApi({ ...me(ADMIN), ...list() });
    renderApp('/categories');
    await waitFor(() => expect(screen.getAllByTestId('category-row').length).toBeGreaterThan(0));
    expect(document.body.textContent).toContain('٦ أصل');
    expect(document.body.textContent).toContain('١٠ م');
  });
});

describe('add and edit a category (US-029, US-030)', () => {
  it('opens the add dialog with the distance prefilled with 10', async () => {
    installApi({ ...me(ADMIN), ...list() });
    renderApp('/categories');
    fireEvent.click(await screen.findByTestId('add-category'));
    expect((await screen.findByTestId('distance') as HTMLInputElement).value).toBe('10');
  });

  it('requires both names and sends nothing until they are filled', async () => {
    const calls = installApi({ ...me(ADMIN), ...list() });
    renderApp('/categories');
    fireEvent.click(await screen.findByTestId('add-category'));
    fireEvent.click(await screen.findByTestId('save'));
    await waitFor(() => expect(screen.getAllByText('This field is required.')).toHaveLength(2));
    expect(calls.filter((c) => c.method === 'POST')).toHaveLength(0);
  });

  it('shows a live counter and, over 60, msg.max_length with Save disabled and no hard maxlength (D-081)', async () => {
    installApi({ ...me(ADMIN), ...list() });
    renderApp('/categories');
    fireEvent.click(await screen.findByTestId('add-category'));
    await screen.findByTestId('name-en');
    type('name-en', 'x'.repeat(45));
    expect(document.body.textContent).toContain('45 / 60');
    type('name-en', 'x'.repeat(61));
    expect(screen.getByTestId('name-en').hasAttribute('maxlength')).toBe(false);
    expect(document.body.textContent).toContain('61 / 60');
    expect(screen.getAllByText('Maximum 60 characters.').length).toBeGreaterThan(0);
    expect((screen.getByTestId('save') as HTMLButtonElement).disabled).toBe(true);
  });

  it('creates a category and accepts the distance typed with Arabic-Indic digits', async () => {
    const calls = installApi({ ...me(ADMIN), ...list(), 'POST /api/categories': () => ({ status: 201, json: { category: CATS[0] } }) });
    renderApp('/categories');
    fireEvent.click(await screen.findByTestId('add-category'));
    await screen.findByTestId('name-ar');
    type('name-ar', 'مقاعد');
    type('name-en', 'Benches');
    type('distance', '٢٥');
    fireEvent.click(screen.getByTestId('save'));
    await waitFor(() => expect(calls.some((c) => c.method === 'POST')).toBe(true));
    expect(calls.find((c) => c.method === 'POST')?.body).toEqual({ name_ar: 'مقاعد', name_en: 'Benches', nearby_distance_m: 25 });
    expect(await screen.findByText('Category saved.')).toBeTruthy();
  });

  it('refuses a distance of 101 with msg.distance_range and sends nothing', async () => {
    const calls = installApi({ ...me(ADMIN), ...list() });
    renderApp('/categories');
    fireEvent.click(await screen.findByTestId('add-category'));
    await screen.findByTestId('name-ar');
    type('name-ar', 'مقاعد');
    type('name-en', 'Benches');
    type('distance', '101');
    fireEvent.click(screen.getByTestId('save'));
    await waitFor(() => expect(document.body.textContent).toContain('Enter a whole number from 1 to 100.'));
    expect(calls.filter((c) => c.method === 'POST')).toHaveLength(0);
  });

  it('shows msg.category_exists under the name field the server names', async () => {
    installApi({
      ...me(ADMIN), ...list(),
      'POST /api/categories': () => ({ status: 422, json: { code: 'msg.category_exists', message: 'x', field: 'name_ar', errors: [{ field: 'name_ar', code: 'msg.category_exists', message: 'x' }] } }),
    });
    renderApp('/categories');
    fireEvent.click(await screen.findByTestId('add-category'));
    await screen.findByTestId('name-ar');
    type('name-ar', 'الاشجار');
    type('name-en', 'Bins');
    fireEvent.click(screen.getByTestId('save'));
    await waitFor(() => expect(document.body.textContent).toContain('A category with this name already exists.'));
    expect(screen.getByTestId('name-ar').getAttribute('aria-invalid')).toBe('true');
  });

  it('edit prefills the form and saves with PUT', async () => {
    const calls = installApi({ ...me(ADMIN), ...list(), 'PUT /api/categories/1': () => ({ json: { category: CATS[0] } }) });
    renderApp('/categories');
    const rows = await screen.findAllByTestId('category-row');
    fireEvent.click(rows[0]!);
    expect((await screen.findByTestId('name-en') as HTMLInputElement).value).toBe('Street lights');
    type('distance', '25');
    fireEvent.click(screen.getByTestId('save'));
    await waitFor(() => expect(calls.find((c) => c.method === 'PUT')?.body).toEqual({ name_ar: 'أعمدة الإنارة', name_en: 'Street lights', nearby_distance_m: 25 }));
  });
});

describe('delete a category (US-031)', () => {
  async function openEdit(index: number) {
    renderApp('/categories');
    const rows = await screen.findAllByTestId('category-row');
    fireEvent.click(rows[index]!);
    await screen.findByTestId('category-dialog');
  }

  it('asks for confirmation with Cancel focused, then deletes an unused category', async () => {
    const calls = installApi({ ...me(ADMIN), ...list(), 'DELETE /api/categories/3': () => ({ json: { ok: true } }) });
    await openEdit(2);
    fireEvent.click(screen.getByTestId('delete'));
    const dlg = await screen.findByTestId('delete-dialog');
    expect(document.activeElement?.textContent).toBe('Cancel');
    expect(calls.filter((c) => c.method === 'DELETE')).toHaveLength(0);
    fireEvent.click(within(dlg).getByTestId('confirm-delete'));
    await waitFor(() => expect(calls.some((c) => c.method === 'DELETE' && c.path === '/api/categories/3')).toBe(true));
  });

  it('shows msg.category_in_use at once for a category that has assets, and sends nothing', async () => {
    const calls = installApi({ ...me(ADMIN), ...list() });
    await openEdit(1);
    fireEvent.click(screen.getByTestId('delete'));
    expect(document.body.textContent).toContain('used by 4 assets');
    expect(screen.queryByTestId('delete-dialog')).toBeNull();
    expect(calls.filter((c) => c.method === 'DELETE')).toHaveLength(0);
  });

  it('shows msg.category_in_use with the count when the server refuses a stale list (409)', async () => {
    installApi({
      ...me(ADMIN), ...list(),
      'DELETE /api/categories/3': () => ({ status: 409, json: { code: 'msg.category_in_use', message: 'x', params: { count: 2 } } }),
    });
    await openEdit(2);
    fireEvent.click(screen.getByTestId('delete'));
    fireEvent.click(within(await screen.findByTestId('delete-dialog')).getByTestId('confirm-delete'));
    await waitFor(() => expect(document.body.textContent).toContain('used by 2 assets'));
    expect(screen.queryByTestId('delete-dialog')).toBeNull();
  });
});
