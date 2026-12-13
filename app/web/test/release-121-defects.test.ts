import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const css = (file: string) => readFileSync(`${ROOT}${file}`, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
/** The declarations of the rule whose selector list is exactly `selector`. */
const rule = (text: string, selector: string) => {
  const esc = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const m = text.match(new RegExp(`(^|\\n)\\s*${esc}\\s*\\{([^}]*)\\}`));
  return m ? m[2]! : '';
};

// BO retest of release 1.2.0 (TASK-031).
describe('DEF-006 asset details: the large photo preview shows the whole photo', () => {
  const assets = css('src/pages/assets/assets.css');

  it('the preview image is contained, not cropped', () => {
    expect(rule(assets, '.hero img')).toMatch(/object-fit:\s*contain/);
  });

  it('no rule crops the preview image', () => {
    expect(assets).not.toMatch(/\.hero img[^{]*\{[^}]*object-fit:\s*cover/);
  });

  it('the thumbnails stay filled', () => {
    expect(rule(assets, '.pt img')).toMatch(/object-fit:\s*cover/);
  });
});

describe('DEF-007 map popup: View details, Edit and Zoom to are always whole', () => {
  const page = css('src/pages/map/map-page.css');

  it('the buttons row wraps instead of overflowing', () => {
    expect(rule(page, '.mp-acts')).toMatch(/flex-wrap:\s*wrap/);
  });

  it('no button may shrink below its label', () => {
    expect(rule(page, '.mp-acts .btn')).toMatch(/min-width:\s*max-content/);
    expect(page).not.toMatch(/\.mp-acts \.btn[^{]*\{[^}]*min-width:\s*0/);
    expect(page).not.toMatch(/\.mp-acts \.btn[^{]*\{[^}]*flex:\s*none/);
  });

  it('the popup and the phone sheet card never scroll sideways', () => {
    expect(page).toMatch(/\.mp-pop \{[^}]*overflow-x:\s*hidden/);
    expect(rule(page, '.mp-sheet .mp-card')).toMatch(/overflow-x:\s*hidden/);
  });

  it('the close button stays inside the phone sheet card', () => {
    expect(rule(page, '.mp-sheet .mp-card .top .btn.ic')).toMatch(/margin-inline-end:\s*0/);
  });
});

// DEF-008 (base map blank after a move between pages) is tested in asset-map-basemap.test.tsx.
