import { useEffect, useRef, type ReactNode } from 'react';
import { useT } from '../useT';
import { Icon } from './Icon';

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])';

interface DialogProps {
  title: string;
  titleId: string;
  testId: string;
  /** alertdialog is for confirmations; the safe button carries autoFocus. */
  role?: 'dialog' | 'alertdialog';
  onClose: () => void;
  /** Shows the close (x) button; confirmations do not have one. */
  closable?: boolean;
  as?: 'form' | 'div';
  onSubmit?: () => void;
  children: ReactNode;
  footer: ReactNode;
}

// Glass level-2 sheet on a phone, centred 480 px on desktop (design 07, 10). Esc closes, Tab stays inside,
// and focus goes back to where it was.
export function Dialog({ title, titleId, testId, role = 'dialog', onClose, closable = true, as = 'div', onSubmit, children, footer }: DialogProps) {
  const { t } = useT();
  const box = useRef<HTMLElement | null>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const el = box.current;
    if (el && !el.contains(document.activeElement)) el.querySelector<HTMLElement>(FOCUSABLE)?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeRef.current();
      } else if (e.key === 'Tab' && el) {
        const items = Array.from(el.querySelectorAll<HTMLElement>(FOCUSABLE));
        if (items.length === 0) return;
        const first = items[0]!;
        const last = items[items.length - 1]!;
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      before?.focus?.();
    };
  }, []);

  const body = (
    <>
      <div className="dh">
        <h2 id={titleId}>{title}</h2>
        {closable && (
          <button type="button" className="btn ic" aria-label={t('action.close')} onClick={onClose}>
            <Icon name="ph-x" />
          </button>
        )}
      </div>
      {children}
      <div className="df">{footer}</div>
    </>
  );
  return (
    <div className="scrim">
      {as === 'form' ? (
        <form
          ref={(n) => void (box.current = n)}
          className="dlg"
          role={role}
          aria-modal="true"
          aria-labelledby={titleId}
          noValidate
          data-test={testId}
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit?.();
          }}
        >
          {body}
        </form>
      ) : (
        <div ref={(n) => void (box.current = n)} className="dlg" role={role} aria-modal="true" aria-labelledby={titleId} data-test={testId}>
          {body}
        </div>
      )}
    </div>
  );
}
