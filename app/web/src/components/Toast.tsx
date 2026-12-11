import { useEffect } from 'react';
import { Icon } from './Icon';

// A short confirmation that disappears by itself (role=status, announced politely).
export function Toast({ text, onDone }: { text: string; onDone: () => void }) {
  useEffect(() => {
    const id = window.setTimeout(onDone, 4000);
    return () => window.clearTimeout(id);
  }, [text, onDone]);
  return (
    <div className="toast" role="status" data-test="toast">
      <Icon name="ph-check-circle" />
      <span>{text}</span>
    </div>
  );
}
