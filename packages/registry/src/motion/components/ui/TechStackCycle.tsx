'use client';
/**
 * Tech Stack Cycle: a small stack of rounded brand-colour tiles. The front logo cycles one after the other
 * every 1.3 s while the tiles behind it step forward. Ported one-to-one from the NexxBuild hero (markup, CSS and timing).
 * Logos are served from /tech/<file>.svg.
 */
import { useEffect, useState } from 'react';

export interface StackTile { name: string; color: string; src: string }

export const STACK: StackTile[] = [
  { name: 'Next.js', color: '#000000', src: 'nextdotjs.svg' },
  { name: 'React', color: '#61DAFB', src: 'react-dark.svg' },
  { name: 'Node.js', color: '#5FA04E', src: 'nodedotjs.svg' },
  { name: 'TypeScript', color: '#3178C6', src: 'typescript.svg' },
  { name: 'HTML5', color: '#E34F26', src: 'html5.svg' },
  { name: 'CSS', color: '#663399', src: 'css.svg' },
  { name: 'JavaScript', color: '#F7DF1E', src: 'javascript-dark.svg' },
  { name: 'Framer', color: '#0055FF', src: 'framer.svg' },
  { name: 'Claude', color: '#D97757', src: 'claude.svg' },
  { name: 'Laravel', color: '#FF2D20', src: 'laravel.svg' },
  { name: 'Tailwind CSS', color: '#06B6D4', src: 'tailwindcss.svg' },
  { name: 'PHP', color: '#777BB4', src: 'php.svg' },
  { name: 'MySQL', color: '#4479A1', src: 'mysql.svg' },
  { name: 'WordPress', color: '#21759B', src: 'wordpress.svg' },
  { name: 'Figma', color: '#F24E1E', src: 'figma.svg' },
];

// position in the stack -> look. 0 is the front tile; further back tiles sit higher and smaller; the rest wait invisible.
const POS: Record<string, { transform: string; opacity: number; zIndex: number }> = {
  '0': { transform: 'none', opacity: 1, zIndex: 5 },
  '1': { transform: 'translateY(-8px) scale(.9)', opacity: 1, zIndex: 4 },
  '2': { transform: 'translateY(-16px) scale(.8)', opacity: 1, zIndex: 3 },
  x: { transform: 'translateY(-22px) scale(.72)', opacity: 0, zIndex: 1 },
};

export interface TechStackCycleProps {
  tiles?: StackTile[];
  /** Where the logo SVGs are served from. */
  logoBase?: string;
  /** Milliseconds between steps. */
  interval?: number;
  className?: string;
}

export function TechStackCycle({ tiles = STACK, logoBase = '/tech', interval = 1300, className = '' }: TechStackCycleProps) {
  const [i, setI] = useState(0);
  const n = tiles.length;

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = setInterval(() => {
      if (document.documentElement.classList.contains('paused')) return;
      setI((v) => (v + 1) % n);
    }, interval);
    return () => clearInterval(t);
  }, [n, interval]);

  return (
    <div className={'relative mx-auto mb-1.5 h-[92px] w-[84px] ' + className} role="img" aria-label={'Technologies: ' + tiles.map((t) => t.name).join(', ')}>
      {tiles.map((t, k) => {
        const p = (k - i + n) % n;
        const pos = POS[p < 3 ? String(p) : 'x'];
        return (
          <span key={t.name} className="absolute bottom-0 left-0 grid size-[84px] place-items-center rounded-[22px]"
            style={{ background: t.color, ...pos, transition: 'transform .6s cubic-bezier(.16,1,.3,1), opacity .6s ease' }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`${logoBase}/${t.src}`} alt={t.name} width={44} height={44} className="size-11" style={{ opacity: p === 0 ? 1 : 0, transition: 'opacity .35s ease' }} />
          </span>
        );
      })}
    </div>
  );
}

export default TechStackCycle;
