'use client';
import { useEffect, useRef } from 'react';
import { animate, stagger } from 'animejs';

export interface StaggerRippleProps {
  /** Columns in the dot grid */
  cols?: number;
  /** Rows in the dot grid */
  rows?: number;
  /** Replay the ripple from the centre every few seconds */
  autoplay?: boolean;
  className?: string;
}

/**
 * A grid of dots that ripples outward from wherever you touch it.
 * Built with anime.js (MIT): stagger() with a grid origin drives the delay.
 */
export function StaggerRipple({ cols = 16, rows = 8, autoplay = true, className = '' }: StaggerRippleProps) {
  const root = useRef<HTMLDivElement>(null);

  const play = (from: number | 'center') => {
    const dots = root.current?.querySelectorAll('[data-dot]');
    if (!dots || dots.length === 0) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    animate(dots, {
      scale: [{ to: 2.1, duration: 240 }, { to: 1, duration: 560 }],
      opacity: [{ to: 1, duration: 240 }, { to: 0.3, duration: 560 }],
      delay: stagger(36, { grid: [cols, rows], from }),
      ease: 'out(3)',
    });
  };

  useEffect(() => {
    if (!autoplay) return;
    play('center');
    const id = window.setInterval(() => play('center'), 3600);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoplay, cols, rows]);

  return (
    <div
      ref={root}
      className={'grid select-none gap-3 ' + className}
      style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
      role="img"
      aria-label="A grid of dots rippling outward from the point you touch"
    >
      {Array.from({ length: cols * rows }, (_, i) => (
        <span
          key={i}
          data-dot
          onPointerEnter={() => play(i)}
          onPointerDown={() => play(i)}
          className="aspect-square w-full rounded-full bg-text-primary opacity-30"
        />
      ))}
    </div>
  );
}

export default StaggerRipple;
