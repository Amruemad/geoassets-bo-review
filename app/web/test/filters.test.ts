import { beforeEach, describe, expect, it } from 'vitest';
import {
  activeFilterCount,
  clearFilters,
  EMPTY_FILTERS,
  filtersToParams,
  getFilters,
  readHashFilters,
  setFilters,
  subscribe,
} from '../src/pages/assets/filterStore';

beforeEach(() => clearFilters());

describe('shared filter store (US-020 AC4: the list and the map share one set of filters)', () => {
  it('starts empty and keeps what one page sets for the other page', () => {
    expect(getFilters()).toEqual(EMPTY_FILTERS);
    setFilters({ statuses: ['maint'], categories: [3] });
    expect(getFilters().statuses).toEqual(['maint']);
    expect(getFilters().categories).toEqual([3]);
  });

  it('tells subscribers when the filters change, and not after they unsubscribe', () => {
    let calls = 0;
    const off = subscribe(() => calls++);
    setFilters({ q: 'عمود' });
    off();
    setFilters({ q: 'x' });
    expect(calls).toBe(1);
  });

  it('clearFilters resets everything, including the search text', () => {
    setFilters({ q: 'a', statuses: ['good'], from: '2026-12-01' });
    clearFilters();
    expect(getFilters()).toEqual(EMPTY_FILTERS);
  });

  it('builds the API query: several values are one comma list, empty filters are left out', () => {
    setFilters({ q: 'GA-٠٠١', statuses: ['good', 'out'], categories: [1, 2], from: '2026-12-01', to: '2026-12-10' });
    const p = filtersToParams(getFilters());
    expect(p.get('q')).toBe('GA-001'); // digits are normalised to Western before they leave the page (D-025)
    expect(p.get('status')).toBe('good,out');
    expect(p.get('category')).toBe('1,2');
    expect(p.get('district')).toBeNull();
    expect(p.get('municipality')).toBeNull();
    expect(p.get('from')).toBe('2026-12-01');
    expect(p.get('to')).toBe('2026-12-10');
  });

  it('counts the filter groups that are on (the phone badge), not the search text', () => {
    expect(activeFilterCount(EMPTY_FILTERS)).toBe(0);
    expect(activeFilterCount({ ...EMPTY_FILTERS, q: 'abc' })).toBe(0);
    expect(activeFilterCount({ ...EMPTY_FILTERS, statuses: ['good', 'out'], categories: [1], from: '2026-12-01' })).toBe(3);
  });
});

describe('dashboard drill-down hashes (D-080)', () => {
  it('reads #status= and #category= on load', () => {
    expect(readHashFilters('#status=maint&category=4')).toEqual({ statuses: ['maint'], categories: [4] });
  });
  it('reads #from= / #to= (CR-05: the 30-day tile) and ignores #municipality= (gone in V2-T3)', () => {
    expect(readHashFilters('#municipality=12')).toBeNull();
    expect(readHashFilters('#status=all&municipality=12,13')).toEqual({});
    expect(readHashFilters('#from=2026-11-15&to=2026-12-15')).toEqual({ from: '2026-11-15', to: '2026-12-15' });
    expect(readHashFilters('#municipality=x&from=15/11/2026&to=2026-02-30')).toBeNull();
  });
  it('treats status=all as no status filter and ignores unknown values', () => {
    expect(readHashFilters('#status=all')).toEqual({});
    expect(readHashFilters('#status=bogus&category=abc')).toBeNull();
    expect(readHashFilters('')).toBeNull();
  });
});
