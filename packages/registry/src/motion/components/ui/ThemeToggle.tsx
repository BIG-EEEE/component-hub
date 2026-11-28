'use client';
/**
 * Theme Toggle: switches the page between dark and light with a circle that grows out of the button.
 * Uses the View Transitions API, so the whole page changes in one sweep. Browsers without it get an instant switch, and
 * visitors who ask for reduced motion get a short, gentle cross-fade instead of the circle.
 * The choice is saved in a cookie, so a server can render the right theme on the first byte and the page never flashes
 * the wrong one, and in localStorage as a fallback.
 *
 * Motion notes (after Emil Kowalski): the page moves on screen, so it uses a strong ease-in-out, never ease-in on its own;
 * the sun and moon swap on a short ease-out with a touch of blur to hide the seam; the button gives press feedback.
 *
 * Expects Tailwind-style dark mode: a `dark` class on <html>.
 */
import { useCallback, useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { Moon, Sun } from 'lucide-react';

export type Origin = { x: number; y: number };

const STYLE_ID = 'theme-toggle-transition';
const COOKIE = 'theme';
/** A strong ease-in-out: a visible start, a fast middle, a soft landing. */
export const SWEEP_EASING = 'cubic-bezier(0.77, 0, 0.175, 1)';
export const SWEEP_MS = 800;

function ensureStyle() {
  if (document.getElementById(STYLE_ID)) return;
  const s = document.createElement('style');
  s.id = STYLE_ID;
  // Only while the circle runs (data-theme-sweep): the browser's own cross-fade is off, the circle is the animation.
  // Without the attribute (reduced motion) the browser's default gentle cross-fade plays.
  s.textContent = 'html[data-theme-sweep]::view-transition-old(root),html[data-theme-sweep]::view-transition-new(root){animation:none;mix-blend-mode:normal}html[data-theme-sweep]::view-transition-old(root){z-index:1}html[data-theme-sweep]::view-transition-new(root){z-index:2}';
  document.head.appendChild(s);
}

function save(dark: boolean) {
  const v = dark ? 'dark' : 'light';
  document.cookie = `${COOKIE}=${v}; path=/; max-age=31536000; samesite=lax`;
  try { localStorage.setItem('theme', v); } catch { /* not remembered */ }
}

/** The current theme and a `toggle` that animates the change from a point on screen (defaults to the top right). */
export function useTheme(duration = SWEEP_MS) {
  const [dark, setDark] = useState(true);
  useEffect(() => { setDark(document.documentElement.classList.contains('dark')); }, []);

  const toggle = useCallback((origin?: Origin) => {
    const root = document.documentElement;
    const next = !root.classList.contains('dark');
    const apply = () => { root.classList.toggle('dark', next); root.style.colorScheme = next ? 'dark' : 'light'; setDark(next); };
    const doc = document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void>; finished: Promise<void> } };
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    save(next);
    if (!doc.startViewTransition) { apply(); return; }
    ensureStyle();

    // Reduced motion keeps a gentle fade (the browser default) and drops the moving circle.
    if (reduce) { doc.startViewTransition(() => { flushSync(apply); }); return; }

    const x = origin?.x ?? innerWidth - 40;
    const y = origin?.y ?? 40;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    root.setAttribute('data-theme-sweep', '');
    const t = doc.startViewTransition(() => { flushSync(apply); });
    t.ready.then(() => {
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration, easing: SWEEP_EASING, pseudoElement: '::view-transition-new(root)' },
      );
    }).catch(() => { /* the switch already happened */ });
    t.finished.finally(() => root.removeAttribute('data-theme-sweep'));
  }, [duration]);

  return { dark, toggle };
}

/** A round button whose sun and moon swap places while the page changes theme. */
export function ThemeToggle({ className = '', duration = SWEEP_MS }: { className?: string; duration?: number }) {
  const { dark, toggle } = useTheme(duration);
  // The swap is quick: it is feedback for the press, the page sweep is the slow part. Exact properties, no `transition: all`.
  const icon = 'absolute inset-0 transition-[transform,opacity,filter] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-opacity';
  const shown = ' rotate-0 scale-100 opacity-100 blur-0';
  const hidden = ' scale-[0.8] opacity-0 blur-[2px]';
  return (
    <button
      type="button"
      aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
      title={dark ? 'Switch to light theme' : 'Switch to dark theme'}
      onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); toggle({ x: r.left + r.width / 2, y: r.top + r.height / 2 }); }}
      className={'grid size-9 place-items-center rounded-full border border-border text-text-muted outline-none transition-[transform,background-color,color] duration-150 ease-out active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-signal [@media(hover:hover)_and_(pointer:fine)]:hover:bg-surface-hover [@media(hover:hover)_and_(pointer:fine)]:hover:text-text-primary ' + className}
    >
      <span className="relative block size-[17px]" aria-hidden>
        <Sun size={17} strokeWidth={1.6} className={icon + (dark ? shown : hidden + ' rotate-45')} />
        <Moon size={17} strokeWidth={1.6} className={icon + (dark ? hidden + ' -rotate-45' : shown)} />
      </span>
    </button>
  );
}

export default ThemeToggle;
