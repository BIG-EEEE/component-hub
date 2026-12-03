'use client';
import { Building2, HandCoins, Landmark, ScanFace, ShieldCheck, Users } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';

/**
 * A vertical stack of steps with one in focus. The focused card is large and bright in the middle; the cards above and below it get
 * narrower, smaller and fainter the further they are, like a wheel seen side-on. It rolls on by itself, one step at a time, with an
 * ease-out glide; the card that leaves one end fades out and comes back in at the other end. Hover or focus pauses it, a click or the
 * arrow keys choose a step, and with reduced motion it stays still. Everything is sized from the width it is given, so it scales
 * cleanly. Light and dark. Original component: no animation library.
 */
export type StackItem = { id: string; label: string; icon: ReactNode; color: string };

const tile = (Icon: typeof Landmark) => <Icon size="100%" strokeWidth={1.8} aria-hidden />;
export const DEFAULT_ITEMS: StackItem[] = [
  { id: 'bank', label: 'Bank account', icon: tile(Landmark), color: '#d9a9a4' },
  { id: 'ownership', label: 'Ownership', icon: tile(Building2), color: '#6f9be0' },
  { id: 'funds', label: 'Source of Funds', icon: tile(HandCoins), color: '#cf9d68' },
  { id: 'identity', label: 'Identity verification', icon: tile(ScanFace), color: '#a05ae6' },
  { id: 'reps', label: 'Representatives', icon: tile(Users), color: '#76add8' },
  { id: 'ubo', label: 'UBO', icon: tile(Users), color: '#82c993' },
  { id: 'aml', label: 'AML Screening', icon: tile(ShieldCheck), color: '#dcaaa6' },
];

// Measured against a 736-unit-wide design, then scaled to the real width: one unit is 1/736 of the width.
const BASE = 736;
//                      focus  next  next+1 far
const WIDTH = [436, 400, 362, 328];
const HEIGHT = [100, 86, 78, 74];
const Y = [0, 80, 150, 213];
const TILE = [44, 38, 34, 32];
const FONT = [28, 24, 22, 20];
const PAD = [28, 24, 22, 20];
const OPACITY = [1, 0.96, 0.88, 0.42];
const EASE = 'cubic-bezier(0.23, 1, 0.32, 1)';

/** How far item i is from the focused one, wrapped so a ring of n items reads -3..3 for seven items. */
const offset = (i: number, active: number, n: number) => {
  let d = (((i - active) % n) + n) % n;
  if (d > Math.floor(n / 2)) d -= n;
  return d;
};

export function FocusStack({ items = DEFAULT_ITEMS, interval = 2200, autoplay = true, className = '' }: { items?: StackItem[]; interval?: number; autoplay?: boolean; className?: string }) {
  const n = items.length;
  const [active, setActive] = useState(Math.floor(n / 2));
  const [jumping, setJumping] = useState<Set<number>>(new Set());
  const [paused, setPaused] = useState(false);
  const [visible, setVisible] = useState(true);
  const [still, setStill] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const activeRef = useRef(active);
  activeRef.current = active;

  // Move the focus to step `next`. A card that has to travel from one end to the other is hidden for that jump, then fades back in.
  const go = useCallback((next: number) => {
    const from = activeRef.current;
    next = ((next % n) + n) % n;
    if (next === from) return;
    const wrapped = new Set<number>();
    for (let i = 0; i < n; i++) if (Math.abs(offset(i, from, n) - offset(i, next, n)) > n / 2) wrapped.add(i);
    setJumping(wrapped);
    setActive(next);
    requestAnimationFrame(() => requestAnimationFrame(() => setJumping(new Set())));
  }, [n]);

  useEffect(() => { setStill(window.matchMedia('(prefers-reduced-motion: reduce)').matches); }, []);
  useEffect(() => {
    const el = root.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => setVisible(!!e?.isIntersecting), { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!autoplay || paused || !visible || still || n < 2) return;
    const t = setInterval(() => go(activeRef.current + 1), interval);
    return () => clearInterval(t);
  }, [autoplay, paused, visible, still, n, interval, go]);

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); go(active + 1); }
    else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); go(active - 1); }
  };

  const u = (v: number) => `calc(var(--fs-u) * ${v})`;
  return (
    <div
      ref={root}
      role="group"
      aria-roledescription="carousel"
      aria-label="Steps"
      tabIndex={0}
      onKeyDown={onKey}
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className={`relative aspect-square w-full select-none overflow-hidden outline-none focus-visible:ring-2 focus-visible:ring-current/30 ${className}`}
      style={{ containerType: 'inline-size', ['--fs-u' as string]: `calc(100cqw / ${BASE})` } as CSSProperties}
    >
      {items.map((it, i) => {
        const d = offset(i, active, n);
        const k = Math.min(Math.abs(d), 3);
        const far = Math.abs(d) > 3;
        const isActive = d === 0;
        const hide = jumping.has(i) || far;
        return (
          <button
            key={it.id}
            type="button"
            onClick={() => go(i)}
            aria-current={isActive ? 'step' : undefined}
            aria-label={it.label}
            tabIndex={-1}
            className={`absolute left-1/2 top-1/2 flex items-center border text-left backdrop-blur-[2px] ${isActive ? 'border-black/[0.04] bg-white text-neutral-900 dark:border-white/20 dark:bg-white/[0.14] dark:text-white' : 'border-black/[0.04] bg-white/60 text-neutral-700 dark:border-white/10 dark:bg-white/[0.06] dark:text-neutral-300'}`}
            style={{
              width: u(WIDTH[k]!),
              height: u(HEIGHT[k]!),
              paddingLeft: u(PAD[k]!),
              gap: u(16),
              borderRadius: u(22),
              fontSize: u(FONT[k]!),
              transform: `translate(-50%, calc(-50% + ${u(Math.sign(d) * Y[k]!)}))`,
              opacity: hide ? 0 : OPACITY[k],
              zIndex: 10 - k,
              boxShadow: isActive ? '0 24px 64px -16px rgba(40,36,60,0.16), 0 2px 8px rgba(40,36,60,0.04)' : 'none',
              transition: jumping.has(i) || still ? 'none' : `transform 800ms ${EASE}, width 800ms ${EASE}, height 800ms ${EASE}, opacity 800ms ${EASE}, font-size 800ms ${EASE}, padding 800ms ${EASE}, box-shadow 800ms ${EASE}, background-color 800ms ${EASE}`,
              pointerEvents: far ? 'none' : 'auto',
            }}
          >
            <span className="grid shrink-0 place-items-center text-white" style={{ width: u(TILE[k]!), height: u(TILE[k]!), borderRadius: u(10), background: it.color, padding: u(TILE[k]! * 0.22), transition: `width 800ms ${EASE}, height 800ms ${EASE}, padding 800ms ${EASE}` }}>{it.icon}</span>
            <span className="truncate">{it.label}</span>
          </button>
        );
      })}
    </div>
  );
}
