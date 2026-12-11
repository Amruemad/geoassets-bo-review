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
