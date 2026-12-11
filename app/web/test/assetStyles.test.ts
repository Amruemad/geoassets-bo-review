import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const stripped = readFileSync(`${ROOT}src/pages/assets/assets.css`, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

// The asset pages' stylesheet follows the same two rules as the shell's (bilingual-rtl, D-075).
describe('asset pages stylesheet', () => {
  it('has no colour values: only var(--token)', () => {
    expect(stripped).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(stripped).not.toMatch(/\brgba?\(/);
  });

  it('has no physical left or right in layout', () => {
    expect(stripped).not.toMatch(/(^|[;{\s])(left|right)\s*:/m);
    expect(stripped).not.toMatch(/(margin|padding|border)-(left|right)\b/);
    expect(stripped).not.toMatch(/text-align\s*:\s*(left|right)/);
  });
});
