import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const read = (rel: string) => readFileSync(resolve(import.meta.dirname, rel), 'utf8');

describe('Release 2.0.0 live UI fixes', () => {
  it('keeps Login .pw wrapper dir="ltr" to match the LTR password input so the eye icon never overlaps dots in RTL', () => {
    const tsx = read('../src/pages/Login.tsx');
    expect(tsx).toContain('<span className="pw" dir="ltr">');
  });

  it('does not let .btn shadow the global --bg token (otherwise .viewer .btn close icon becomes transparent)', () => {
    const appCss = read('../src/styles/app.css');
    const mapCss = read('../src/map/map.css');
    const btnBlock = appCss.match(/\.btn\s*\{[^}]+\}/)?.[0] ?? '';
    expect(btnBlock).not.toMatch(/--bg\s*:/);
    expect(appCss).not.toMatch(/--bg-h\s*:/);
    expect(appCss).not.toMatch(/--bg-a\s*:/);
    expect(mapCss).not.toMatch(/--bg\s*:/);
    expect(mapCss).not.toMatch(/--bg-h\s*:/);
    expect(mapCss).not.toMatch(/--bg-a\s*:/);

    const assetsCss = read('../src/pages/assets/assets.css');
    expect(assetsCss).toContain('.viewer .btn { color: var(--bg);');
  });
});
