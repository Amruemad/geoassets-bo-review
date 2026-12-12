import type { Lang } from '../i18n';
import type { StatusCode } from '../pages/assets/filterStore';
import { countExpression } from './sdk';
import { svgUrl, type MapTokens } from './symbols';

// Clusters (design 06, D-051): the SDK's own point clustering. A cluster is a white disc with the count (a label) and an
// outer ring split by the share of Good, Needs maintenance and Out of service. One asset on its own stays its marker.
// Each asset carries one 0/1 flag per status; a cluster adds them up (aggregate fields). The ring is a picture chosen by
// the mix, rounded to twelfths so that there are only 91 of them.
export const statusFlags = (status: StatusCode): { n_good: number; n_maint: number; n_out: number } => ({
  n_good: status === 'good' ? 1 : 0,
  n_maint: status === 'maint' ? 1 : 0,
  n_out: status === 'out' ? 1 : 0,
});

export const FLAG_FIELDS = ['n_good', 'n_maint', 'n_out'] as const;

const STEPS = 12;

// The mix as "good-maint-out" twelfths. A status that is present never rounds to nothing (design: a slice of at least
// 8%), and the three parts always add up to 12: the difference goes to the biggest part.
// The Arcade in VALUE_EXPRESSION below does the same thing; keep the two in step.
export function mixKey(good: number, maint: number, out: number): string {
  const total = good + maint + out;
  const part = (n: number) => (n > 0 ? Math.max(1, Math.round((n / total) * STEPS)) : 0);
  let g = part(good);
  let m = part(maint);
  let o = part(out);
  const d = STEPS - (g + m + o);
  if (g >= m && g >= o) g += d;
  else if (m >= o) m += d;
  else o += d;
  return `${g}-${m}-${o}`;
}

// Every way to split 12 into three whole parts: 91 rings.
export function mixKeys(): string[] {
  const keys: string[] = [];
  for (let g = 0; g <= STEPS; g++) for (let m = 0; m <= STEPS - g; m++) keys.push(`${g}-${m}-${STEPS - g - m}`);
  return keys;
}

const VALUE_EXPRESSION = `var c = $feature.cluster_count;
if (c == 1) { return $feature.status; }
var N = ${STEPS};
var g = $feature.n_good; var m = $feature.n_maint; var o = $feature.n_out;
var gq = IIf(g > 0, Max(1, Round(g / c * N)), 0);
var mq = IIf(m > 0, Max(1, Round(m / c * N)), 0);
var oq = IIf(o > 0, Max(1, Round(o / c * N)), 0);
var d = N - (gq + mq + oq);
if (gq >= mq && gq >= oq) { gq = gq + d; } else if (mq >= oq) { mq = mq + d; } else { oq = oq + d; }
return Text(gq) + '-' + Text(mq) + '-' + Text(oq);`;

// The ring picture for one mix: a white disc inside, status slices with white gaps, a white edge. 64 x 64, scaled by the
// size rule of the renderer.
export function ringSvg(key: string, t: MapTokens): string {
  const parts = key.split('-').map(Number) as [number, number, number];
  const colours = [t.good, t.maint, t.out];
  const R = 25;
  const C = 2 * Math.PI * R;
  const gap = 2.6;
  const used = parts.filter((p) => p > 0).length;
  let at = 0;
  const slices = parts
    .map((p, i) => {
      if (p === 0) return '';
      const len = (p / STEPS) * C;
      const start = at;
      at += len;
      if (used === 1) return `<circle cx="32" cy="32" r="${R}" fill="none" stroke="${colours[i]}" stroke-width="10"/>`;
      const dash = len - gap;
      return `<circle cx="32" cy="32" r="${R}" fill="none" stroke="${colours[i]}" stroke-width="10" stroke-dasharray="${dash.toFixed(2)} ${(C - dash).toFixed(2)}" stroke-dashoffset="${(-(start + gap / 2)).toFixed(2)}" transform="rotate(-90 32 32)"/>`;
    })
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><circle cx="32" cy="32" r="31" fill="${t.markerBg}"/>${slices}<circle cx="32" cy="32" r="19.5" fill="${t.markerBg}"/></svg>`;
}

/** Clusters are drawn only at scales smaller than 1:50,000 (zoomed further out). */
export const CLUSTER_MAX_SCALE = 50_000;

const STATUSES: StatusCode[] = ['good', 'maint', 'out'];

export function clusterReduction(tk: MapTokens, lang: Lang, markerUrl: (status: StatusCode) => string) {
  const picture = (url: string, size: number) => ({ type: 'picture-marker' as const, url, width: size, height: size });
  return {
    type: 'cluster' as const,
    clusterRadius: '70px',
    // BO retest of 1.1.0: from 1:50,000 inward every asset is its own marker, so each one can be clicked (CR-03).
    maxScale: CLUSTER_MAX_SCALE,
    popupEnabled: false,
    fields: FLAG_FIELDS.map((name) => ({ name, onStatisticField: name, statisticType: 'sum' as const })),
    renderer: {
      type: 'unique-value' as const,
      valueExpression: VALUE_EXPRESSION,
      uniqueValueInfos: [
        ...STATUSES.map((s) => ({ value: s as string, symbol: picture(markerUrl(s), 40) })),
        ...mixKeys().map((key) => ({ value: key, symbol: picture(svgUrl(ringSvg(key, tk)), 52) })),
      ],
      // design 06: under 100 assets 44 px, under 1,000 52 px, more 60 px; a lone asset keeps its 40 px marker
      visualVariables: [
        {
          type: 'size' as const,
          field: 'cluster_count',
          stops: [
            { value: 1, size: 40 },
            { value: 2, size: 44 },
            { value: 100, size: 52 },
            { value: 1000, size: 60 },
          ],
        },
      ],
    },
    labelingInfo: [
      {
        deconflictionStrategy: 'none' as const,
        labelPlacement: 'center-center' as const,
        labelExpressionInfo: { expression: countExpression(lang) },
        symbol: { type: 'text' as const, color: tk.ink, font: { size: 12, weight: 'bold' as const, family: 'Arial Unicode MS' } },
      },
    ],
  };
}
