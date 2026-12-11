import { describe, expect, it } from 'vitest';
import { checkPhoto, validateAssetForm, type AssetFormValues } from '../src/pages/asset-form/rules';

const OK: AssetFormValues = { name: 'Street light A', category_id: 1, status: 'good', notes: '', lat: 26.4207, lng: 50.0888, photoCount: 1 };

// US-009 (fields), US-010 (location), US-012 (photos), D-081 (counters, no hard maxlength).
describe('add / edit asset form rules', () => {
  it('accepts a complete form', () => {
    expect(validateAssetForm(OK)).toEqual({});
  });
  it('needs a name, a category, a status, a location and a photo', () => {
    const errors = validateAssetForm({ ...OK, name: '  ', category_id: null, status: null, lat: null, lng: null, photoCount: 0 });
    expect(errors.name).toEqual({ code: 'msg.required' });
    expect(errors.category_id).toEqual({ code: 'msg.required' });
    expect(errors.status).toEqual({ code: 'msg.required' });
    expect(errors.location).toEqual({ code: 'msg.location_required' });
    expect(errors.photos).toEqual({ code: 'msg.photo_required' });
  });
  it('refuses a name over 150 characters and notes over 1,000, counted as characters not UTF-16 units', () => {
    expect(validateAssetForm({ ...OK, name: 'x'.repeat(150) }).name).toBeUndefined();
    expect(validateAssetForm({ ...OK, name: 'x'.repeat(151) }).name).toEqual({ code: 'msg.max_length', params: { n: 150 } });
    expect(validateAssetForm({ ...OK, name: '😀'.repeat(150) }).name).toBeUndefined();
    expect(validateAssetForm({ ...OK, notes: 'ن'.repeat(1001) }).notes).toEqual({ code: 'msg.max_length', params: { n: 1000 } });
  });
  it('allows at most 3 photos', () => {
    expect(validateAssetForm({ ...OK, photoCount: 3 }).photos).toBeUndefined();
    expect(validateAssetForm({ ...OK, photoCount: 4 }).photos).toEqual({ code: 'msg.photo_max' });
  });
});

describe('one photo', () => {
  const file = (type: string, size: number) => ({ type, size });
  it('takes JPG and PNG up to 10 MB', () => {
    expect(checkPhoto(file('image/jpeg', 10 * 1024 * 1024))).toBeNull();
    expect(checkPhoto(file('image/png', 1))).toBeNull();
  });
  it('refuses another type and a file over 10 MB', () => {
    expect(checkPhoto(file('image/gif', 1))).toBe('msg.photo_type');
    expect(checkPhoto(file('image/jpeg', 10 * 1024 * 1024 + 1))).toBe('msg.photo_size');
  });
});
