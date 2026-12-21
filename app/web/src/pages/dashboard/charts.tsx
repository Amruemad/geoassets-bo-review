import { useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { useT } from '../../useT';
import { StatusIcon } from '../assets/StatusShape';
import { arcPath, barRect, donutArcs, polar, share } from './chartMath';

// Dashboard charts (V2-T7, feature F6): plain SVG donut and horizontal category bars only.
const ARIA_SEP = (lang: string) => (lang === 'ar' ? '، ' : ', ');

export interface DonutSlice {
  key: string;
  label: string;
  value: number;
  color: string;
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
