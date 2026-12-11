import type { Role } from '@geoassets/shared';

// The permission matrix (role-permissions skill, D-004, D-005, D-014, D-028, D-029) as route rules.
// The server is the authority on every write and read; this decides what the UI shows and which pages open.
type Roles = readonly Role[];
const ALL: Roles = ['admin', 'data_entry', 'viewer'];
const WRITERS: Roles = ['admin', 'data_entry'];
const ADMIN: Roles = ['admin'];

// First match wins: put the specific patterns before the general ones.
const RULES: { test: RegExp; roles: Roles }[] = [
  { test: /^\/assets\/new$/, roles: WRITERS },
  { test: /^\/assets\/[^/]+\/edit$/, roles: WRITERS },
  { test: /^\/assets\/[^/]+\/history$/, roles: ADMIN },
  { test: /^\/assets(\/[^/]+)?$/, roles: ALL },
  { test: /^\/map$/, roles: ALL },
  { test: /^\/forbidden$/, roles: ALL },
  { test: /^\/import$/, roles: WRITERS },
  { test: /^\/categories$/, roles: WRITERS },
  { test: /^\/dashboard$/, roles: ADMIN },
  { test: /^\/users(\/(new|\d+))?$/, roles: ADMIN },
  { test: /^\/deleted$/, roles: ADMIN },
];

// An address that is in the matrix. Anything else is "not found", not "no permission".
export const knownRoute = (path: string): boolean => RULES.some((r) => r.test.test(path));

export function canAccess(role: Role | undefined, path: string): boolean {
  if (!role) return false;
  const rule = RULES.find((r) => r.test.test(path));
  return rule ? rule.roles.includes(role) : false;
}

export interface NavItem {
  path: string;
  labelKey: string;
  icon: string;
  /** Goes in the phone "More" panel instead of the tab bar. */
  more: boolean;
}

const NAV: NavItem[] = [
  { path: '/map', labelKey: 'nav.map', icon: 'ph-map-trifold', more: false },
  { path: '/assets', labelKey: 'nav.assets', icon: 'ph-map-pin', more: false },
  { path: '/import', labelKey: 'action.import', icon: 'ph-upload-simple', more: true },
  { path: '/categories', labelKey: 'nav.categories', icon: 'ph-tag', more: true },
  { path: '/dashboard', labelKey: 'dashboard', icon: 'ph-squares-four', more: true },
  { path: '/users', labelKey: 'users', icon: 'ph-users', more: true },
  { path: '/deleted', labelKey: 'deleted_assets', icon: 'ph-trash', more: true },
];

export function navFor(role: Role | undefined): NavItem[] {
  return NAV.filter((item) => canAccess(role, item.path));
}

export const canAddAsset = (role: Role | undefined): boolean => canAccess(role, '/assets/new');
