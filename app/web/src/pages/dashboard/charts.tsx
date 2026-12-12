import { useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { useT } from '../../useT';
import { StatusIcon } from '../assets/StatusShape';
import { arcPath, barRect, donutArcs, monthLabels, monthRange, polar, share } from './chartMath';

// The charts of the dashboard (CR-05): plain SVG, no chart library. Each graphic is one image for a screen reader
// (`role="img"` with the figures in its label); the real controls are the links beside it (the legend and the bar rows), which
// are focusable and open the asset list with that filter. The graphic itself can be clicked with a mouse as well.
const ARIA_SEP = (lang: string) => (lang === 'ar' ? '، ' : ', ');

export interface DonutSlice {
  key: string;
  label: string;
  value: number;
  /** A CSS colour token, e.g. `var(--good)`. */
  color: string;
  /** The status shown on the slice, so that colour is never the only cue. */
  status: string;
  to: string;
}

interface DonutProps {
  slices: DonutSlice[];
  title: string;
  totalLabel: string;
}

const R = 78;
const SIZE = 220;
const WIDTH = 30;

export function DonutChart({ slices, title, totalLabel }: DonutProps) {
  const { lang, n } = useT();
  const total = slices.reduce((sum, s) => sum + s.value, 0);
  const [active, setActive] = useState<string | null>(null);
  const pct = (v: number) => (lang === 'ar' ? `${n(share(v, total))}٪` : `${share(v, total)}%`);
  const arcs = donutArcs(
    slices.map((s) => s.value),
    { gap: 3 },
  );
  const on = slices.find((s) => s.key === active) ?? null;
  const label = `${title}: ${slices.map((s) => `${s.label} ${n(s.value)} (${pct(s.value)})`).join(ARIA_SEP(lang))}`;

  return (
    <div className="dn" data-test="donut">
      <div className="dn-g">
        <svg viewBox={`0 0 ${SIZE} ${SIZE}`} role="img" aria-label={label} data-test="donut-svg">
          <circle className="dn-trk" cx={SIZE / 2} cy={SIZE / 2} r={R} strokeWidth={WIDTH} fill="none" />
          {arcs.map((a) => {
            const s = slices[a.index]!;
            const cls = `dn-seg${active === s.key ? ' on' : ''}${active && active !== s.key ? ' off' : ''}`;
            const icon = polar(SIZE / 2, SIZE / 2, R, a.mid);
            const wide = a.end - a.start > 28;
            return (
              <Link key={s.key} to={s.to} tabIndex={-1} aria-hidden="true" data-test="donut-slice" data-status={s.key} onMouseEnter={() => setActive(s.key)} onMouseLeave={() => setActive(null)}>
                {a.full ? (
                  <circle className={cls} cx={SIZE / 2} cy={SIZE / 2} r={R} fill="none" strokeWidth={WIDTH} style={{ stroke: s.color }} />
                ) : (
                  <path className={cls} d={arcPath(SIZE / 2, SIZE / 2, R, a.start, a.end)} fill="none" strokeWidth={WIDTH} style={{ stroke: s.color }} />
                )}
                {wide && (
                  <g transform={`translate(${icon.x - 11} ${icon.y - 11})`} className="dn-ic">
                    <StatusIcon status={s.status} size={22} />
                  </g>
                )}
              </Link>
            );
          })}
        </svg>
        <div className="dn-c" aria-hidden="true">
          <b>{n(on ? on.value : total)}</b>
          <span>{on ? `${on.label} · ${pct(on.value)}` : totalLabel}</span>
        </div>
      </div>
      <ul className="db-leg">
        {slices.map((s) => (
          <li key={s.key}>
            <Link
              to={s.to}
              className="dn-li"
              data-test="drill-status"
              data-status={s.key}
              onMouseEnter={() => setActive(s.key)}
              onMouseLeave={() => setActive(null)}
              onFocus={() => setActive(s.key)}
              onBlur={() => setActive(null)}
            >
              <span className="st">
                <StatusIcon status={s.status} />
                <span>{s.label}</span>
              </span>
              <span className="pc">{pct(s.value)}</span>
              <span className="vl">{n(s.value)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export interface BarRow {
  key: string | number;
  label: ReactNode;
  value: number;
  to: string;
  testId: string;
}

// A horizontal bar chart: one row per item, sorted by the caller. The bar is drawn in a 0..100 box and grows from the start side.
export function BarChart({ rows, tone }: { rows: BarRow[]; tone: 'a' | 'b' }) {
  const { lang, n } = useT();
  const rtl = lang === 'ar';
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="bc">
      {rows.map((r) => {
        const { x, width } = barRect((r.value / max) * 100, rtl);
        return (
          <li key={r.key}>
            <Link className="bc-r" to={r.to} data-test={r.testId}>
              <span className="nm">{r.label}</span>
              <span className="vl">{n(r.value)}</span>
              <svg className={`bc-s ${tone}`} viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                <rect className="t" x="0" y="0" width="100" height="8" />
                <rect className="f" x={x} y="0" width={width} height="8" />
              </svg>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export interface Column {
  key: string;
  value: number;
}

const W = 120;
const H = 32;
const TOP = 3;

// Columns for the months, oldest first (so, from the start side). The picture is one SVG; the value labels and the month names
// are text around it, so that they stay a readable size on a phone. The last column (this month) is the strong one.
export function ColumnChart({ columns, title, extra = '' }: { columns: Column[]; title: string; extra?: string }) {
  const { t, lang, n } = useT();
  const href = (key: string) => {
    const r = monthRange(key);
    return `/assets#from=${r.from}&to=${r.to}${extra}`;
  };
  const rtl = lang === 'ar';
  const max = Math.max(1, ...columns.map((c) => c.value));
  const labels = monthLabels(
    columns.map((c) => c.key),
    lang,
  );
  const slot = W / columns.length;
  const barH = (v: number) => (v / max) * (H - TOP - 3);
  const label = `${title}: ${columns.map((c, i) => `${labels[i]!.full} ${n(c.value)}`).join(ARIA_SEP(lang))}`;
  return (
    <div className="cc" data-test="chart-monthly">
      <div className="cc-g" role="img" aria-label={label}>
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true" focusable="false">
          {[0.25, 0.5, 0.75].map((f) => (
            <line key={f} className="gl" x1="0" x2={W} y1={H - 3 - f * (H - TOP - 3)} y2={H - 3 - f * (H - TOP - 3)} />
          ))}
          <line className="ax" x1="0" x2={W} y1={H - 3} y2={H - 3} />
          {columns.map((c, i) => {
            const pos = rtl ? columns.length - 1 - i : i;
            const h = c.value > 0 ? Math.max(barH(c.value), 0.8) : 0;
            return (
              <rect key={c.key} className={`b${i === columns.length - 1 ? ' now' : ''}`} x={pos * slot + slot * 0.2} width={slot * 0.6} y={H - 3 - h} height={h} rx="1.2" data-test="month-bar">
                <title>{`${labels[i]!.full}: ${n(c.value)}`}</title>
              </rect>
            );
          })}
        </svg>
        <div className="cc-v" aria-hidden="true">
          {columns.map((c, i) => (
            <span key={c.key}>
              {c.value > 0 && (
                <em className={i === columns.length - 1 ? 'now' : undefined} style={{ insetBlockEnd: `${((3 + barH(c.value) + 1) / H) * 100}%` }}>
                  {n(c.value)}
                </em>
              )}
            </span>
          ))}
        </div>
        {/* Each column opens the list filtered to its month; the month names below are the keyboard links. */}
        <div className="cc-k">
          {columns.map((c) => (
            <Link key={c.key} to={href(c.key)} tabIndex={-1} aria-hidden="true" data-test="month-col" />
          ))}
        </div>
      </div>
      <div className="cc-m">
        {columns.map((c, i) => (
          <Link key={c.key} to={href(c.key)} aria-label={`${labels[i]!.full}: ${t('list.count', { n: c.value })}`} data-test="month-link">
            <b>{labels[i]!.month}</b>
            {labels[i]!.hijri && <small>{labels[i]!.hijri}</small>}
            {labels[i]!.year && <small className="y">{labels[i]!.year}</small>}
          </Link>
        ))}
      </div>
    </div>
  );
}
