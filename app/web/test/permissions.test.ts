import { describe, expect, it } from 'vitest';
import { canAccess, knownRoute, navFor } from '../src/permissions';

// docs: role-permissions skill, permission matrix. The server is the authority; this only hides and guards in the UI.
const ADMIN_ONLY = ['/assets/new', '/assets/GA-000001/edit', '/categories', '/users', '/users/new', '/users/12'];
const EVERYONE = ['/map', '/assets', '/assets/GA-000001', '/dashboard', '/forbidden'];

describe('canAccess (permission matrix)', () => {
  it.each(EVERYONE)('lets every role open %s', (path) => {
    for (const role of ['admin', 'viewer'] as const) expect(canAccess(role, path)).toBe(true);
  });

  it.each(ADMIN_ONLY)('lets only the admin open %s', (path) => {
    expect(canAccess('admin', path)).toBe(true);
    expect(canAccess('viewer', path)).toBe(false);
  });

  it('refuses the removed Data Entry role everywhere', () => {
    for (const path of ['/map', '/assets', '/assets/new', '/categories']) expect(canAccess('data_entry' as never, path)).toBe(false);
  });

  it('refuses an unknown role', () => {
    expect(canAccess(undefined, '/map')).toBe(false);
  });
});

describe('navFor (the menu shows only what the role may use, US-001 AC1)', () => {
  const keys = (role: 'admin' | 'viewer') => navFor(role).map((i) => i.path);

  it('viewer: Map, Assets, and Dashboard (V2-T7)', () => {
    expect(keys('viewer')).toEqual(['/map', '/assets', '/dashboard']);
  });

  it('admin: everything', () => {
    expect(keys('admin')).toEqual(['/map', '/assets', '/categories', '/dashboard', '/users']);
  });

  it('has no import entry and no import page for any role (V2-T2)', () => {
    for (const role of ['admin', 'viewer'] as const) expect(keys(role)).not.toContain('/import');
    expect(knownRoute('/import')).toBe(false);
    expect(canAccess('admin', '/import')).toBe(false);
  });

  it('puts everything except Map and Assets in the phone More panel', () => {
    expect(navFor('admin').filter((i) => i.more).map((i) => i.path)).toEqual(['/categories', '/dashboard', '/users']);
  });
});

describe('knownRoute', () => {
  it('tells a refused page from a page that does not exist', () => {
    expect(knownRoute('/users')).toBe(true);
    expect(knownRoute('/nope')).toBe(false);
    expect(knownRoute('/users/abc')).toBe(false);
  });
});
