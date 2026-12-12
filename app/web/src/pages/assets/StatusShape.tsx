import { useT } from '../../useT';
import type { StatusCode } from './filterStore';

// Status = shape + label, never colour alone (D-066, D-078): green circle with a check, amber triangle with
// "!", red square with a cross. Colours are the semantic tokens only.
const LABEL: Record<StatusCode, string> = { good: 'status.good', maint: 'status.needs_maintenance', out: 'status.out_of_service' };

export const statusLabelKey = (s: string): string => LABEL[s as StatusCode] ?? 'status.good';

// `size` is for a place where CSS cannot size the icon (inside another SVG, where it is drawn in that picture's units).
export function StatusIcon({ status, size }: { status: string; size?: number }) {
  if (status === 'maint') {
    return (
      <svg className="sy" viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
        <path d="M12 2.5 22.5 21h-21z" fill="var(--maint)" stroke="var(--maint-line)" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M12 9v5.5M12 17.6v.2" stroke="var(--maint-mark)" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    );
  }
  if (status === 'out') {
    return (
      <svg className="sy" viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
        <rect x="2.5" y="2.5" width="19" height="19" rx="2.5" fill="var(--out)" stroke="var(--st-ring)" strokeWidth="2" />
        <path d="M8 8l8 8M16 8l-8 8" stroke="var(--st-ring)" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg className="sy" viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
      <circle cx="12" cy="12" r="10" fill="var(--good)" stroke="var(--st-ring)" strokeWidth="2" />
      <path d="M7.5 12.5l3 3 6-6.5" fill="none" stroke="var(--on-good)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function StatusShape({ status }: { status: string }) {
  const { t } = useT();
  return (
    <span className="st" data-status={status}>
      <StatusIcon status={status} />
      <span>{t(statusLabelKey(status))}</span>
    </span>
  );
}
