import { normalizeDigits } from '@geoassets/shared';
import { useCallback, useSyncExternalStore } from 'react';

// The one set of search and filters shared by the asset list and the map (US-020 AC4), so that switching
// Map / Assets keeps them. A tiny module-level store: no library, no URL state.
// Values are the API's (GET /api/assets): status codes `good|maint|out`, ids of categories and boundaries,
// Riyadh days as YYYY-MM-DD.
export type StatusCode = 'good' | 'maint' | 'out';
export const STATUS_CODES: readonly StatusCode[] = ['good', 'maint', 'out'];

export interface AssetFilters {
  q: string;
  categories: number[];
  statuses: StatusCode[];
  districts: number[];
  municipalities: number[];
  from: string;
  to: string;
}

export const EMPTY_FILTERS: AssetFilters = { q: '', categories: [], statuses: [], districts: [], municipalities: [], from: '', to: '' };

let current: AssetFilters = EMPTY_FILTERS;
const listeners = new Set<() => void>();

export const getFilters = (): AssetFilters => current;

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

// A new object on every change, so React sees it.
export function setFilters(patch: Partial<AssetFilters>): void {
  current = { ...current, ...patch };
  listeners.forEach((l) => l());
}

export function clearFilters(): void {
  current = EMPTY_FILTERS;
  listeners.forEach((l) => l());
}

export function useFilters(): { filters: AssetFilters; set: (patch: Partial<AssetFilters>) => void; clear: () => void } {
  const filters = useSyncExternalStore(subscribe, getFilters, getFilters);
  return { filters, set: useCallback(setFilters, []), clear: useCallback(clearFilters, []) };
}

// Query for GET /api/assets and GET /api/assets/map (the page number is added by the caller).
// The search text goes out with Western digits (D-025); empty filters are left out.
export function filtersToParams(f: AssetFilters): URLSearchParams {
  const p = new URLSearchParams();
  const q = normalizeDigits(f.q).trim();
  if (q) p.set('q', q);
  if (f.categories.length) p.set('category', f.categories.join(','));
  if (f.statuses.length) p.set('status', f.statuses.join(','));
  if (f.districts.length) p.set('district', f.districts.join(','));
  if (f.municipalities.length) p.set('municipality', f.municipalities.join(','));
  if (f.from) p.set('from', f.from);
  if (f.to) p.set('to', f.to);
  return p;
}

// How many filter groups are on (the badge on the phone filter button). The search text is not a group.
export function activeFilterCount(f: AssetFilters): number {
  return [f.categories, f.statuses, f.districts, f.municipalities].filter((a) => a.length > 0).length + (f.from || f.to ? 1 : 0);
}

const isRealDay = (v: string): boolean => {
  const d = new Date(`${v}T00:00:00Z`);
  return /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
};

// Dashboard drill-down (D-080, CR-05): `#status=good|maint|out|all`, `#category=<id>`, `#municipality=<id>[,<id>…]` (CR-07),
// `#from=YYYY-MM-DD` and `#to=YYYY-MM-DD` are read on load.
// Returns null when the hash carries nothing usable.
export function readHashFilters(hash: string): Partial<AssetFilters> | null {
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  const out: Partial<AssetFilters> = {};
  let found = false;
  const status = params.get('status');
  if (status === 'all') found = true;
  else if (status && (STATUS_CODES as readonly string[]).includes(status)) {
    out.statuses = [status as StatusCode];
    found = true;
  }
  const category = params.get('category');
  if (category && /^\d{1,9}$/.test(category)) {
    out.categories = [Number(category)];
    found = true;
  }
  const municipality = params.get('municipality');
  if (municipality && /^\d{1,9}(,\d{1,9}){0,99}$/.test(municipality)) {
    out.municipalities = municipality.split(',').map(Number);
    found = true;
  }
  for (const key of ['from', 'to'] as const) {
    const day = params.get(key);
    if (day && isRealDay(day)) {
      out[key] = day;
      found = true;
    }
  }
  return found ? out : null;
}
