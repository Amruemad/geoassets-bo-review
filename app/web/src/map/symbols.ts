import type { StatusCode } from '../pages/assets/filterStore';

// Map marker pictures, drawn from the semantic tokens of the current theme (D-075, D-078). The map itself is a
// canvas, so it cannot read CSS variables: the tokens are read here and the SVG is built with real colours.
export interface MapTokens {
  good: string;
  onGood: string;
  maint: string;
  maintLine: string;
  maintMark: string;
  out: string;
  stRing: string;
  markerBg: string;
  markerFg: string;
  markerLine: string;
  markerSel: string;
  ink: string;
  line: string;
}

const FALLBACK: MapTokens = {
  good: '#15803D', onGood: '#FFFFFF', maint: '#F0B323', maintLine: '#5C4200', maintMark: '#3D2C00', out: '#B3261E', stRing: '#FFFFFF',
  markerBg: '#FFFFFF', markerFg: '#404E3B', markerLine: '#404E3B', markerSel: '#404E3B', ink: '#262F23', line: '#FFFFFF',
};
const NAMES: Record<keyof MapTokens, string> = {
  good: '--good', onGood: '--on-good', maint: '--maint', maintLine: '--maint-line', maintMark: '--maint-mark', out: '--out', stRing: '--st-ring',
  markerBg: '--map-mk', markerFg: '--map-mk-fg', markerLine: '--map-mk-line', markerSel: '--map-mk-sel', ink: '--map-ink', line: '--map-line',
};

export function readTokens(el: Element = document.documentElement): MapTokens {
  const css = getComputedStyle(el);
  const out = { ...FALLBACK };
  for (const key of Object.keys(NAMES) as (keyof MapTokens)[]) {
    const v = css.getPropertyValue(NAMES[key]).trim();
    if (v) out[key] = v;
  }
  return out;
}

// The Phosphor map-pin (MIT) as the default category glyph.
const PIN = 'M128,64a40,40,0,1,0,40,40A40,40,0,0,0,128,64Zm0,64a24,24,0,1,1,24-24A24,24,0,0,1,128,128Zm0-112a88.1,88.1,0,0,0-88,88c0,31.4,14.51,64.68,42,96.25a254.19,254.19,0,0,0,41.45,38.3,8,8,0,0,0,9.18,0A254.19,254.19,0,0,0,174,200.25c27.45-31.57,42-64.85,42-96.25A88.1,88.1,0,0,0,128,16Zm0,206c-16.53-13-72-60.75-72-118a72,72,0,0,1,144,0C200,161.23,144.53,209,128,222Z';

// Status = shape and colour, never colour alone: Good = circle with a check, Needs maintenance = triangle with "!",
// Out of service = square with a cross. Drawn in a 24 x 24 box.
function badge(status: StatusCode, t: MapTokens): string {
  if (status === 'maint') {
    return `<path d="M12 2.5 22.5 21h-21z" fill="${t.maint}" stroke="${t.maintLine}" stroke-width="1.5" stroke-linejoin="round"/><path d="M12 9v5.5M12 17.6v.2" stroke="${t.maintMark}" stroke-width="2.4" stroke-linecap="round" fill="none"/>`;
  }
  if (status === 'out') {
    return `<rect x="2.5" y="2.5" width="19" height="19" rx="2.5" fill="${t.out}" stroke="${t.stRing}" stroke-width="2"/><path d="M8 8l8 8M16 8l-8 8" stroke="${t.stRing}" stroke-width="2.4" stroke-linecap="round" fill="none"/>`;
  }
  return `<circle cx="12" cy="12" r="10" fill="${t.good}" stroke="${t.stRing}" stroke-width="2"/><path d="M7.5 12.5l3 3 6-6.5" fill="none" stroke="${t.onGood}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`;
}

// A white disc with the glyph in Forest and the status badge on the corner (design 06). The selected one is larger and ringed.
export function markerSvg(status: StatusCode, t: MapTokens, selected = false): string {
  const size = selected ? 56 : 40;
  const c = size / 2;
  const r = selected ? 18 : 14;
  const glyph = (selected ? 22 : 16) / 256;
  const g = (selected ? 22 : 16) / 2;
  const b = selected ? 18 : 16;
  const ring = selected ? `<circle cx="${c}" cy="${c}" r="${r + 5}" fill="none" stroke="${t.markerBg}" stroke-width="2"/><circle cx="${c}" cy="${c}" r="${r + 2.5}" fill="none" stroke="${t.markerSel}" stroke-width="3"/>` : '';
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">` +
    ring +
    `<circle cx="${c}" cy="${c}" r="${r}" fill="${t.markerBg}" stroke="${t.markerLine}" stroke-width="1.5"/>` +
    `<g transform="translate(${c - g} ${c - g}) scale(${glyph})"><path d="${PIN}" fill="${t.markerFg}"/></g>` +
    `<g transform="translate(${c + r - b * 0.75} ${c + r - b * 0.75}) scale(${b / 24})">${badge(status, t)}</g></svg>`
  );
}

export const svgUrl = (svg: string): string => `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
