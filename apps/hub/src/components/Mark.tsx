import { useId } from 'react';

/**
 * The NexxBuild mark: two rounded shapes, deep teal and lime, where the lime shows only inside the overlap.
 * Drawn inline so the teal can follow the theme (--nx-teal is #075E54 in light and #12A08E in dark).
 */
export function Mark({ size = 22, title }: { size?: number; title?: string }) {
  const id = useId().replace(/:/g, '');
  const back = 'M468.0,233.4A125,125 0 0 1 655.5,125.2L973.0,308.4A60,60 0 0 1 1003.0,360.3L1003.0,547.3A125,125 0 0 1 815.5,655.5L498.0,472.3A60,60 0 0 1 468.0,420.3Z';
  const front = 'M185.0,396.4A125,125 0 0 1 372.5,288.2L705.0,480.0A60,60 0 0 1 735.0,532.0L735.0,800.9A125,125 0 0 1 547.5,909.2L215.0,717.3A60,60 0 0 1 185.0,665.3Z';
  return (
    <svg width={size} height={size} viewBox="185 108 818 818" role={title ? 'img' : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
      <defs><clipPath id={'c' + id}><path d={back} /></clipPath></defs>
      <path d={back} fill="var(--nx-teal, #075E54)" />
      <path d={front} fill="var(--nx-teal, #075E54)" />
      <g clipPath={'url(#c' + id + ')'}><path d={front} fill="var(--nx-lime, #D5F36B)" /></g>
    </svg>
  );
}
