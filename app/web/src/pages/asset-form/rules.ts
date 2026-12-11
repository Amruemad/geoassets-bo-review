import type { FieldErrors } from '../../validation';

// The same field rules as the server (US-009, US-010, US-012, D-081). The server stays the authority; these only
// place the message under the right field before a round trip.
export const NAME_MAX = 150;
export const NOTES_MAX = 1000;
export const PHOTO_MAX = 3;
export const PHOTO_BYTES = 10 * 1024 * 1024;

export type AssetField = 'name' | 'category_id' | 'status' | 'notes' | 'location' | 'photos';

export interface AssetFormValues {
  name: string;
  category_id: number | null;
  status: 'good' | 'maint' | 'out' | null;
  notes: string;
  lat: number | null;
  lng: number | null;
  /** Photos kept from the saved asset plus new ones. */
  photoCount: number;
}

const chars = (s: string) => [...s].length;

export function validateAssetForm(v: AssetFormValues): FieldErrors<AssetField> {
  const errors: FieldErrors<AssetField> = {};
  if (v.name.trim() === '') errors.name = { code: 'msg.required' };
  else if (chars(v.name) > NAME_MAX) errors.name = { code: 'msg.max_length', params: { n: NAME_MAX } };
  if (v.category_id === null) errors.category_id = { code: 'msg.required' };
  if (v.status === null) errors.status = { code: 'msg.required' };
  if (chars(v.notes) > NOTES_MAX) errors.notes = { code: 'msg.max_length', params: { n: NOTES_MAX } };
  if (v.lat === null || v.lng === null) errors.location = { code: 'msg.location_required' };
  if (v.photoCount < 1) errors.photos = { code: 'msg.photo_required' };
  else if (v.photoCount > PHOTO_MAX) errors.photos = { code: 'msg.photo_max' };
  return errors;
}

// US-012 AC4: JPG or PNG, up to 10 MB each. Returns the message key, or null when the file is fine.
export function checkPhoto(file: { type: string; size: number }): string | null {
  if (file.type !== 'image/jpeg' && file.type !== 'image/png') return 'msg.photo_type';
  if (file.size > PHOTO_BYTES) return 'msg.photo_size';
  return null;
}
