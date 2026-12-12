import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

// The stylesheets of TASK-014a follow the same two rules as the others (bilingual-rtl, D-075).
describe.each(['src/pages/dashboard/dashboard.css', 'src/pages/import/import.css', 'src/map/map.css', 'src/pages/map/map-page.css', 'src/pages/login.css'])('%s', (file) => {
  const css = readFileSync(`${ROOT}${file}`, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  it('has no colour values: only var(--token)', () => {
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(css).not.toMatch(/\brgba?\(/);
  });
  it('has no physical left or right in layout', () => {
    expect(css).not.toMatch(/(^|[;{\s])(left|right)\s*:/m);
    expect(css).not.toMatch(/(margin|padding|border)-(left|right)\b/);
    expect(css).not.toMatch(/text-align\s*:\s*(left|right)/);
  });
});
