// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { districtNames } from '../src/districts';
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

describe('district names (TASK-014a item 5)', () => {
  const list = [{ id: 1, name_ar: 'العليا', name_en: 'Al Olaya' }, { id: 2, name_ar: 'الملز', name_en: null }];
  it('uses the English name, and the Arabic name when English is missing (D-064)', () => {
    expect(districtNames(list, 'en')).toBe('Al Olaya, الملز');
  });
  it('joins with the Arabic comma in Arabic', () => {
    expect(districtNames(list, 'ar')).toBe('العليا، الملز');
  });
  it('is empty with no districts', () => {
    expect(districtNames(undefined, 'ar')).toBe('');
  });
});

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
