// Phosphor Regular (MIT), one sprite file in public/icons.svg. Decorative: the label is always next to it
// or on the button, so the icon is hidden from screen readers. `flip` mirrors it in Arabic (arrows only).
export function Icon({ name, className = '', flip = false }: { name: string; className?: string; flip?: boolean }) {
  return (
    <svg className={`ph${flip ? ' flip' : ''}${className ? ` ${className}` : ''}`} aria-hidden="true">
      <use href={`/icons.svg#${name}`} />
    </svg>
  );
}

// The brand mark. Two files for the two themes; CSS shows one of them (--logo-l, --logo-d). Never mirrored.
export function Mark({ className = '', label }: { className?: string; label?: string }) {
  return (
    <>
      <svg className={`bm l ${className}`} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
        <use href="/marks.svg#mark" />
      </svg>
      <svg className={`bm d ${className}`} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
        <use href="/marks.svg#mark-d" />
      </svg>
    </>
  );
}
