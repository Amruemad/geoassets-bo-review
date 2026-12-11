import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const css = readFileSync(`${ROOT}src/styles/tokens.css`, 'utf8');

// Declarations of one rule body, as a name -> value map (custom properties only).
function declarations(body: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const part of body.split(';')) {
    const m = /^\s*(--[\w-]+)\s*:\s*(.+?)\s*$/s.exec(part);
    if (m) out[m[1]!] = m[2]!.replace(/\s+/g, ' ');
  }
  return out;
}

const lightBody = /:root,\s*\[data-theme="light"\]\s*\{([^}]*)\}/.exec(css)?.[1] ?? '';
const darkBody = /\[data-theme="dark"\]\s*\{([^}]*)\}/.exec(css)?.[1] ?? '';
const mediaDarkBody = /@media \(prefers-color-scheme: dark\)\s*\{\s*:root:not\(\[data-theme="light"\]\)\s*\{([^}]*)\}/.exec(css)?.[1] ?? '';

const light = declarations(lightBody);
const dark = declarations(darkBody);
const mediaDark = declarations(mediaDarkBody);

// Names from design-system.md section 4b, plus the button tokens used by the approved login screen.
const REQUIRED = [
  '--bg', '--surface', '--surface-2', '--surface-3', '--field',
  '--text', '--text-2', '--text-accent', '--line', '--line-strong',
  '--hover', '--press', '--primary', '--primary-h', '--primary-a', '--on-primary',
  '--primary-solid', '--primary-solid-h', '--primary-solid-a',
  '--secondary', '--secondary-h', '--secondary-a', '--on-secondary',
  '--inv', '--on-inv', '--track', '--thumb', '--on-thumb',
  '--glass-1', '--glass-2', '--chip', '--bar', '--on-bar',
  '--g-hi', '--g-spec', '--g-edge', '--shadow', '--plate', '--plate-2',
  '--ring-in', '--ring-out', '--good', '--maint', '--out', '--on-good',
  '--e-bg', '--e-ink', '--w-bg', '--w-ink', '--i-bg',
  '--logo-l', '--logo-d', '--disabled-bg', '--disabled-text', '--hi-pri', '--hi-sec', '--p-shade',
  // TASK-014a: status ring and amber outline, map objects and photo placeholders (design-system section 2).
  '--st-ring', '--maint-line', '--maint-mark',
  '--c1', '--c2', '--c3', '--c4', '--c-pat', '--c-pat4', // dashboard category bars (design 08)
  '--map-bg', '--map-mk', '--map-mk-fg', '--map-mk-line', '--map-mk-sel', '--map-ink', '--map-line', '--ph-1', '--ph-2',
];

describe('design tokens (D-075: every colour is a semantic token with a light and a dark value)', () => {
  it('defines a light block and a dark block', () => {
    expect(Object.keys(light).length).toBeGreaterThan(0);
    expect(Object.keys(dark).length).toBeGreaterThan(0);
  });

  it('has the same token names in light and dark', () => {
    expect(Object.keys(dark).sort()).toEqual(Object.keys(light).sort());
  });

  it.each(REQUIRED)('defines %s in both themes', (name) => {
    expect(light[name]).toBeDefined();
    expect(dark[name]).toBeDefined();
  });

  it('follows the device setting through a prefers-color-scheme rule', () => {
    expect(Object.keys(mediaDark).length).toBeGreaterThan(0);
  });

  it('keeps the prefers-color-scheme dark values identical to [data-theme=dark]', () => {
    expect(mediaDark).toEqual(dark);
  });

  it('uses the approved dark surfaces and light canvas (D-071, D-075)', () => {
    expect(light['--bg']).toBe('#E6E6E6');
    expect(dark['--bg']).toBe('#151B14');
    expect(dark['--text']).toBe('#E6E6E6');
  });

  it('keeps the map and status-ring tokens in tokens.css only, not in map.css', () => {
    const mapCss = readFileSync(`${ROOT}src/map/map.css`, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    expect(mapCss).not.toMatch(/--(map-bg|map-mk|map-ink|map-line|ph-1|ph-2)\s*:/);
    expect(mapCss).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });

  it('uses the D-078 green for Good, with an Ink check in dark', () => {
    expect(light['--good']).toBe('#15803D');
    expect(dark['--good']).toBe('#22C55E');
    expect(light['--on-good']).toBe('#FFFFFF');
    expect(dark['--on-good']).toBe('#151B14');
  });
});

describe('fonts (IBM Plex Sans Arabic, self-hosted)', () => {
  const faces = [...css.matchAll(/@font-face\s*\{([^}]*)\}/g)].map((m) => m[1]!);

  it('declares the six faces (Regular, SemiBold, Bold; Arabic and Latin subsets)', () => {
    expect(faces).toHaveLength(6);
  });

  it('loads every face from a file in public/fonts (no CDN)', () => {
    for (const face of faces) {
      const file = /url\("\/fonts\/([^"]+\.woff2)"\)/.exec(face)?.[1];
      expect(file, 'font url must point at /fonts/*.woff2').toBeDefined();
      expect(existsSync(`${ROOT}public/fonts/${file}`)).toBe(true);
    }
  });

  it('makes no external requests from the stylesheet', () => {
    expect(css).not.toMatch(/https?:\/\//);
    expect(css).not.toMatch(/googleapis|fonts\.gstatic/);
  });
});
