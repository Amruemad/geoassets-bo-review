// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import en from '../src/i18n/en.json';
import { clearFilters, EMPTY_FILTERS, getFilters, setFilters } from '../src/pages/assets/filterStore';
import { ADMIN, installApi, me, renderApp, useLang } from './helpers';

beforeEach(async () => {
  window.localStorage.clear();
  window.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
  clearFilters();
  await useLang('en');
});
afterEach(cleanup);

describe('filters and logout (TASK-014a item 7)', () => {
  it('clears the search and filters when the user logs out', async () => {
    installApi({ ...me(ADMIN), 'POST /api/auth/logout': () => ({ json: { ok: true } }) });
    renderApp('/forbidden');
    setFilters({ q: 'lamp', statuses: ['out'] });
    fireEvent.click((await screen.findAllByTestId('account'))[0]!);
    fireEvent.click(await screen.findByTestId('logout'));
    await waitFor(() => expect(getFilters()).toEqual(EMPTY_FILTERS));
  });
});

describe('English search placeholder (TASK-014a item 7)', () => {
  it('is the short text', () => {
    expect(en['search.placeholder']).toBe('Search number or name');
  });
});
