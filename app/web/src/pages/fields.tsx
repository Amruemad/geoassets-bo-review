import type { ReactNode } from 'react';
import { ApiError } from '../api';
import { Icon } from '../components/Icon';
import type { FieldErrors, FieldIssue } from '../validation';

// Shared bits of the forms (design 07, 10): a field error is an icon, text and a red border, never colour alone.
export function FieldError({ issue, t, testId }: { issue?: FieldIssue; t: (key: string, p?: Record<string, number>) => string; testId?: string }) {
  if (!issue) return null;
  return (
    <span className="ferr" data-test={testId}>
      <Icon name="ph-warning-circle" />
      <span>{t(issue.code, issue.params)}</span>
    </span>
  );
}

// The 422 body names the field and the message key; the page shows the text from its own language files.
export function serverFieldErrors<K extends string>(err: unknown, known: readonly K[]): { fields: FieldErrors<K>; other?: ApiError } {
  if (!(err instanceof ApiError)) return { fields: {} };
  const fields: FieldErrors<K> = {};
  const list = err.errors ?? (err.field ? [{ field: err.field, code: err.code, params: err.params }] : []);
  for (const e of list) {
    if ((known as readonly string[]).includes(e.field)) fields[e.field as K] = { code: e.code, params: e.params as Record<string, number> | undefined };
  }
  return Object.keys(fields).length > 0 ? { fields } : { fields, other: err };
}

export function Banner({ kind, icon, children, testId }: { kind: 'e' | 'w' | 'i'; icon: string; children: ReactNode; testId?: string }) {
  return (
    <div className={`ban ${kind}`} role={kind === 'e' ? 'alert' : 'status'} data-test={testId}>
      <Icon name={icon} />
      <div>{children}</div>
    </div>
  );
}

export function Loading({ label }: { label: string }) {
  return (
    <div aria-busy="true" aria-label={label} data-test="state-loading">
      <span className="sk" style={{ width: '70%' }} />
      <span className="sk" style={{ width: '50%' }} />
      <span className="sk" style={{ width: '65%' }} />
      <span className="sk" style={{ width: '45%' }} />
    </div>
  );
}
