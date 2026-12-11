import { describe, expect, it } from 'vitest';
import { canAccess, knownRoute, navFor } from '../src/permissions';

// docs: role-permissions skill, permission matrix. The server is the authority; this only hides and guards in the UI.
const ADMIN_ONLY = ['/dashboard', '/users', '/users/new', '/users/12', '/deleted', '/assets/GA-000001/history'];
const WRITERS = ['/assets/new', '/assets/GA-000001/edit', '/import', '/categories'];
const EVERYONE = ['/map', '/assets', '/assets/GA-000001', '/forbidden'];

describe('canAccess (permission matrix)', () => {
  it.each(EVERYONE)('lets every role open %s', (path) => {
    for (const role of ['admin', 'data_entry', 'viewer'] as const) expect(canAccess(role, path)).toBe(true);
  });

  it.each(WRITERS)('lets admin and data entry, not a viewer, open %s', (path) => {
    expect(canAccess('admin', path)).toBe(true);
    expect(canAccess('data_entry', path)).toBe(true);
    expect(canAccess('viewer', path)).toBe(false);
  });

  it.each(ADMIN_ONLY)('lets only the admin open %s', (path) => {
    expect(canAccess('admin', path)).toBe(true);
    expect(canAccess('data_entry', path)).toBe(false);
    expect(canAccess('viewer', path)).toBe(false);
  });

  it('refuses an unknown role', () => {
    expect(canAccess(undefined, '/map')).toBe(false);
  });
});

describe('navFor (the menu shows only what the role may use, US-001 AC1)', () => {
  const keys = (role: 'admin' | 'data_entry' | 'viewer') => navFor(role).map((i) => i.path);

  it('viewer: Map and Assets only', () => {
    expect(keys('viewer')).toEqual(['/map', '/assets']);
  });

  it('data entry: adds Import and Categories, never Dashboard, Users or Deleted assets', () => {
    expect(keys('data_entry')).toEqual(['/map', '/assets', '/import', '/categories']);
  });

  it('admin: everything', () => {
    expect(keys('admin')).toEqual(['/map', '/assets', '/import', '/categories', '/dashboard', '/users', '/deleted']);
  });

  it('puts everything except Map and Assets in the phone More panel', () => {
    expect(navFor('admin').filter((i) => i.more).map((i) => i.path)).toEqual(['/import', '/categories', '/dashboard', '/users', '/deleted']);
  });
});

describe('knownRoute', () => {
  it('tells a refused page from a page that does not exist', () => {
    expect(knownRoute('/users')).toBe(true);
    expect(knownRoute('/nope')).toBe(false);
    expect(knownRoute('/users/abc')).toBe(false);
  });
});
