import { describe, expect, it } from 'vitest';
import ar from '../src/core/messages/ar.json';
import en from '../src/core/messages/en.json';
import { message } from '../src/core/messages';

describe('server messages (bilingual-rtl: identical keys, no hard-coded text)', () => {
  it('have the same keys in ar.json and en.json', () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(ar).sort());
  });

  it('have no empty text and every key is a msg.* key', () => {
    for (const [key, value] of [...Object.entries(ar), ...Object.entries(en)]) {
      expect(key).toMatch(/^msg\.[a-z_]+$/);
      expect(String(value).trim(), key).not.toBe('');
    }
  });

  it('contain every key the auth and users stories need', () => {
    for (const key of [
      'msg.login_failed', 'msg.account_locked', 'msg.forbidden', 'msg.unauthorized', 'msg.username_taken',
      'msg.username_rule', 'msg.password_rule', 'msg.last_admin', 'msg.required', 'msg.max_length',
      'msg.select_district', 'msg.geofence_role_invalid', 'msg.user_not_found', 'msg.bad_request',
      'msg.method_not_allowed', 'msg.route_not_found', 'msg.server_error',
    ]) {
      expect(Object.keys(ar), key).toContain(key);
    }
  });

  it('returns the language asked for and fills {n}', () => {
    expect(message('msg.forbidden', 'en')).toBe("You don't have permission to do this.");
    expect(message('msg.forbidden', 'ar')).toBe('ليست لديك صلاحية لتنفيذ هذا الإجراء.');
    expect(message('msg.max_length', 'en', { n: 100 })).toBe('Maximum 100 characters.');
  });
});
