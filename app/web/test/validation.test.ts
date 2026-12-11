import { describe, expect, it } from 'vitest';
import { validateCategoryForm, validateUserForm } from '../src/validation';

// Same rules as the server (US-029, US-004, US-037). The server stays the authority.
const okCat = { name_ar: 'أعمدة', name_en: 'Poles', distance: '10' };

describe('validateCategoryForm', () => {
  it('accepts a valid form and returns the whole-metre distance', () => {
    expect(validateCategoryForm(okCat)).toEqual({ errors: {}, value: { name_ar: 'أعمدة', name_en: 'Poles', nearby_distance_m: 10 } });
  });

  it('requires both names', () => {
    const { errors } = validateCategoryForm({ ...okCat, name_ar: '  ', name_en: '' });
    expect(errors.name_ar).toEqual({ code: 'msg.required' });
    expect(errors.name_en).toEqual({ code: 'msg.required' });
  });

  it('allows 60 characters and refuses 61 with msg.max_length (D-081, no hard maxlength)', () => {
    expect(validateCategoryForm({ ...okCat, name_en: 'x'.repeat(60) }).errors).toEqual({});
    expect(validateCategoryForm({ ...okCat, name_en: 'x'.repeat(61) }).errors.name_en).toEqual({ code: 'msg.max_length', params: { n: 60 } });
  });

  it('counts characters, not UTF-16 units', () => {
    expect(validateCategoryForm({ ...okCat, name_en: '😀'.repeat(60) }).errors).toEqual({});
  });

  it('accepts Arabic-Indic digits for the distance', () => {
    expect(validateCategoryForm({ ...okCat, distance: '٢٥' }).value?.nearby_distance_m).toBe(25);
  });

  it.each(['0', '101', '2.5', '', 'abc'])('refuses the distance "%s" with msg.distance_range', (distance) => {
    expect(validateCategoryForm({ ...okCat, distance }).errors.nearby_distance_m).toEqual({ code: 'msg.distance_range' });
  });

  it('accepts the limits 1 and 100', () => {
    expect(validateCategoryForm({ ...okCat, distance: '1' }).errors).toEqual({});
    expect(validateCategoryForm({ ...okCat, distance: '100' }).errors).toEqual({});
  });
});

const okUser = { full_name: 'Sara K', username: 'sara.k', password: 'Start2026', role: 'data_entry' as const, geofence_on: false, districts: [] as number[] };

describe('validateUserForm (create)', () => {
  it('accepts a valid Data Entry user with geofencing off', () => {
    expect(validateUserForm(okUser, { creating: true }).errors).toEqual({});
  });

  it('requires name, username, password and a role', () => {
    const { errors } = validateUserForm({ ...okUser, full_name: '', username: '', password: '', role: null }, { creating: true });
    expect(Object.keys(errors).sort()).toEqual(['full_name', 'password', 'role', 'username']);
    expect(errors.role).toEqual({ code: 'msg.required' });
    expect(errors.full_name).toEqual({ code: 'msg.required' });
  });

  it('applies the username rule and treats upper case as lower case', () => {
    expect(validateUserForm({ ...okUser, username: 'SARA.K' }, { creating: true }).errors.username).toBeUndefined();
    expect(validateUserForm({ ...okUser, username: 'sa' }, { creating: true }).errors.username).toEqual({ code: 'msg.username_rule' });
    expect(validateUserForm({ ...okUser, username: 'sara k' }, { creating: true }).errors.username).toEqual({ code: 'msg.username_rule' });
  });

  it('applies the password rule: 8 characters, a letter and a digit', () => {
    for (const bad of ['abcdefgh', '12345678', 'Ab1']) {
      expect(validateUserForm({ ...okUser, password: bad }, { creating: true }).errors.password).toEqual({ code: 'msg.password_rule' });
    }
  });

  it('allows 100 characters in the full name and refuses 101', () => {
    expect(validateUserForm({ ...okUser, full_name: 'ن'.repeat(100) }, { creating: true }).errors.full_name).toBeUndefined();
    expect(validateUserForm({ ...okUser, full_name: 'ن'.repeat(101) }, { creating: true }).errors.full_name).toEqual({ code: 'msg.max_length', params: { n: 100 } });
  });
});

describe('validateUserForm (geofencing, D-030, D-049)', () => {
  it('needs at least one district when geofencing is on for a Data Entry user', () => {
    const { errors } = validateUserForm({ ...okUser, geofence_on: true, districts: [] }, { creating: true });
    expect(errors.districts).toEqual({ code: 'msg.select_district' });
  });

  it('passes with a district', () => {
    expect(validateUserForm({ ...okUser, geofence_on: true, districts: [4] }, { creating: true }).errors).toEqual({});
  });

  it('ignores geofencing for an Admin or Viewer (the section is not shown)', () => {
    expect(validateUserForm({ ...okUser, role: 'viewer', geofence_on: true, districts: [] }, { creating: true }).errors).toEqual({});
  });

  it('does not ask for name, username or password when editing', () => {
    const edit = { ...okUser, full_name: '', username: '', password: '' };
    expect(validateUserForm(edit, { creating: false }).errors).toEqual({});
  });
});
