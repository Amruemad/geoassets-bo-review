import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const css = readFileSync(`${ROOT}src/styles/app.css`, 'utf8');
const stripped = css.replace(/\/\*[\s\S]*?\*\//g, '');

// bilingual-rtl and D-075: logical CSS only, and every colour is a token.
describe('screen stylesheet', () => {
  it('has no colour values: only var(--token) (D-075)', () => {
    expect(stripped).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(stripped).not.toMatch(/\brgba?\(/);
  });

  it('has no physical left or right in layout (bilingual-rtl)', () => {
    expect(stripped).not.toMatch(/(^|[;{\s])(left|right)\s*:/m);
    expect(stripped).not.toMatch(/(margin|padding|border)-(left|right)\b/);
    expect(stripped).not.toMatch(/text-align\s*:\s*(left|right)/);
  });

  it('draws the designs touch size: 44 px buttons', () => {
    expect(stripped).toMatch(/\.btn\s*\{[^}]*min-height:\s*44px/);
  });
});
