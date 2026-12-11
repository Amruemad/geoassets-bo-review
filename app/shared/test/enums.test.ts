import { describe, expect, it } from 'vitest';
import { ROLE, STATUS } from '../src/index';

describe('STATUS (D-066, D-078)', () => {
  it('has the three asset statuses with their stored values', () => {
    expect(STATUS).toEqual({ good: 'good', maint: 'maint', out: 'out' });
  });
});

describe('ROLE (D-003, D-004)', () => {
  it('has the three roles with their stored values', () => {
    expect(ROLE).toEqual({ admin: 'admin', data_entry: 'data_entry', viewer: 'viewer' });
  });
});
