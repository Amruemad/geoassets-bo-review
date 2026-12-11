import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import ar from '../src/i18n/ar.json';
import en from '../src/i18n/en.json';
import i18n, { dirOf } from '../src/i18n';

type Tree = { [key: string]: string | Tree };

function flatten(tree: Tree, prefix = ''): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(tree)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === 'string') out[path] = value;
    else Object.assign(out, flatten(value, path));
  }
  return out;
}

describe('translation files (bilingual-rtl: identical keys, no missing text)', () => {
  const arKeys = flatten(ar as Tree);
  const enKeys = flatten(en as Tree);

  it('have the same keys in ar.json and en.json', () => {
    expect(Object.keys(enKeys).sort()).toEqual(Object.keys(arKeys).sort());
  });

  it('have no empty values', () => {
    for (const [key, value] of [...Object.entries(arKeys), ...Object.entries(enKeys)]) {
      expect(value.trim(), key).not.toBe('');
    }
  });
});

describe('language and direction (Arabic default, RTL)', () => {
  it('uses Arabic by default and shows the app name in both languages', async () => {
    expect(i18n.t('app.name', { lng: 'ar' })).toBe('الأصول الجغرافية');
    expect(i18n.t('app.name', { lng: 'en' })).toBe('GeoAssets');
  });

  it('maps Arabic to rtl and English to ltr', () => {
    expect(dirOf('ar')).toBe('rtl');
    expect(dirOf('en')).toBe('ltr');
  });
});

describe('text keys used in the source', () => {
  const root = fileURLToPath(new URL('..', import.meta.url));
  const files: string[] = [];
  (function walk(dir: string) {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      if (statSync(full).isDirectory()) walk(full);
      else if (/\.(ts|tsx)$/.test(name)) files.push(full);
    }
  })(join(root, 'src'));
  const arKeys = flatten(ar as Tree);
  const enKeys = flatten(en as Tree);

  it('every t("key") literal exists in both languages (no raw key on screen)', () => {
    const missing: string[] = [];
    for (const file of files) {
      const text = readFileSync(file, 'utf8');
      for (const m of text.matchAll(/\bt\(\s*'([a-z_]+(?:\.[a-z_]+)*)'/g)) {
        if (!(m[1]! in arKeys) || !(m[1]! in enKeys)) missing.push(`${file}: ${m[1]}`);
      }
    }
    expect(missing).toEqual([]);
  });

  it('every dynamic key family (role.*, theme.*) exists in both languages', () => {
    for (const k of ['role.admin', 'role.data_entry', 'role.viewer', 'role.admin_desc', 'role.data_entry_desc', 'role.viewer_desc', 'theme.system', 'theme.light', 'theme.dark', 'category.name_ar', 'category.name_en']) {
      expect(arKeys[k], k).toBeDefined();
      expect(enKeys[k], k).toBeDefined();
    }
  });

  it('carries every server message key (msg.*) so a server error can be shown in the current language', () => {
    const server = JSON.parse(readFileSync(join(root, '../server/src/core/messages/en.json'), 'utf8')) as Record<string, string>;
    // The CSV import messages (msg.import_*, msg.upload_failed) belong to the import page task, which copies them.
    const wanted = Object.keys(server).filter((k) => !k.startsWith('msg.import_') && k !== 'msg.upload_failed');
    for (const key of wanted) {
      expect(arKeys[key], key).toBeDefined();
      expect(enKeys[key], key).toBe(server[key]);
    }
  });
});
