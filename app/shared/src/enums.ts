// Stored values (DB CHECK constraints use the same strings). D-066, D-078: status is shown as colour + shape + label.
export const STATUS = {
  good: 'good',
  maint: 'maint',
  out: 'out',
} as const;

// D-003 and role-permissions: one role per user.
export const ROLE = {
  admin: 'admin',
  data_entry: 'data_entry',
  viewer: 'viewer',
} as const;

export type Status = (typeof STATUS)[keyof typeof STATUS];
export type Role = (typeof ROLE)[keyof typeof ROLE];
