import { describe, expect, it } from 'vitest';
import { buildAssetForm, interpretFailure } from '../src/pages/asset-form/submit';

const photo = (name: string) => new File(['x'], name, { type: 'image/jpeg' });

// TASK-009 API contract: multipart fields, confirm_nearby, version, keep_photos, and the five kinds of refusal.
describe('the request body (POST and PUT /api/assets)', () => {
  const base = { name: ' Street light A ', category_id: 3, status: 'good' as const, notes: '', lat: 26.4207, lng: 50.0888, newPhotos: [photo('a.jpg'), photo('b.jpg')] };

  it('sends Western-digit text fields, 6-decimal coordinates and every new photo in the photos field', () => {
    const f = buildAssetForm({ ...base, confirmNearby: false });
    expect(f.get('name')).toBe(' Street light A ');
    expect(f.get('category_id')).toBe('3');
    expect(f.get('status')).toBe('good');
    expect(f.get('latitude')).toBe('26.420700');
    expect(f.get('longitude')).toBe('50.088800');
    expect(f.getAll('photos')).toHaveLength(2);
    expect(f.has('confirm_nearby')).toBe(false);
    expect(f.has('version')).toBe(false);
  });
  it('adds confirm_nearby=true only after the user chose Save anyway', () => {
    expect(buildAssetForm({ ...base, confirmNearby: true }).get('confirm_nearby')).toBe('true');
  });
  it('on edit sends the version it loaded and the photos to keep (an empty list keeps none)', () => {
    const f = buildAssetForm({ ...base, confirmNearby: false, version: 4, keepPhotoIds: [7, 9] });
    expect(f.get('version')).toBe('4');
    expect(f.get('keep_photos')).toBe('7,9');
    expect(buildAssetForm({ ...base, confirmNearby: false, version: 4, keepPhotoIds: [] }).get('keep_photos')).toBe('');
  });
});

describe('what a refusal means for the page', () => {
  it('409 nearby warning carries the nearby assets, nothing was saved', () => {
    const nearby = [{ id: 5, asset_no: 'GA-000005', name: 'Light 5', distance_m: 4.2 }];
    expect(interpretFailure(409, { code: 'msg.nearby_warning', nearby })).toEqual({ kind: 'nearby', nearby });
  });
  it('409 edit conflict asks for a reload', () => {
    expect(interpretFailure(409, { code: 'msg.edit_conflict' })).toEqual({ kind: 'conflict' });
  });
  it('422 outside the Eastern Province is its own banner (US-011)', () => {
    expect(interpretFailure(422, { code: 'msg.outside_province', field: 'location' })).toEqual({ kind: 'outside' });
  });
  it('403 geofence names the districts', () => {
    expect(interpretFailure(403, { code: 'msg.geofence_blocked', params: { districts: 'العليا' } })).toEqual({ kind: 'geofence', params: { districts: 'العليا' } });
  });
  it('503 boundaries unavailable', () => {
    expect(interpretFailure(503, { code: 'msg.boundaries_unavailable' })).toEqual({ kind: 'nobound' });
  });
  it('422 field errors are placed under their fields (latitude and longitude under the location)', () => {
    const r = interpretFailure(422, { code: 'msg.required', errors: [{ field: 'name', code: 'msg.required' }, { field: 'latitude', code: 'msg.latitude_invalid' }, { field: 'photos', code: 'msg.photo_required' }] });
    expect(r).toEqual({ kind: 'fields', errors: { name: { code: 'msg.required' }, location: { code: 'msg.latitude_invalid' }, photos: { code: 'msg.photo_required' } } });
  });
  it('anything else is a generic failure; the entries stay in the form', () => {
    expect(interpretFailure(500, { code: 'msg.server_error' })).toEqual({ kind: 'failed' });
    expect(interpretFailure(0, {})).toEqual({ kind: 'failed' });
  });
});
