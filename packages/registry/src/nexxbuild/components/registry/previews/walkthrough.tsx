'use client';
import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';

/**
 * Plays the interaction as a person would do it: a cursor glides to the search button, presses it, the
 * component opens, the cursor glides to Chat and presses that. Used by the card preview (while hovered or
 * auto-playing) and by the demo page. Not part of the installed component.
 */
export type Cursor = { x: number; y: number; visible: boolean; pressed: boolean };
const HIDDEN: Cursor = { x: 0, y: 0, visible: false, pressed: false };

export function useWalkthrough(stage: RefObject<HTMLElement | null>, playing: boolean) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState('home');
  const [cursor, setCursor] = useState<Cursor>(HIDDEN);
  const timers = useRef<number[]>([]);

  const stop = useCallback(() => { timers.current.forEach(clearTimeout); timers.current = []; }, []);

  /** Centre of an element inside the stage, in the stage's own pixels (the card preview may be scaled down). */
  const centre = useCallback((find: (root: HTMLElement) => Element | null) => {
    const root = stage.current; const el = root && find(root);
    if (!root || !el) return null;
    const a = root.getBoundingClientRect(), b = el.getBoundingClientRect(), k = a.width / root.offsetWidth || 1;
    return { x: (b.left + b.width / 2 - a.left) / k, y: (b.top + b.height / 2 - a.top) / k };
  }, [stage]);

  useEffect(() => {
    stop();
    if (!playing) { setOpen(false); setTab('home'); setCursor(HIDDEN); return; }
    const at = (ms: number, fn: () => void) => { timers.current.push(window.setTimeout(fn, ms)); };
    const root = stage.current;
    const start = root ? { x: root.offsetWidth * 0.8, y: root.offsetHeight * 0.92 } : { x: 0, y: 0 };
    setOpen(false); setTab('home');
    setCursor({ ...start, visible: true, pressed: false });
    at(60, () => { const c = centre((r) => r.querySelector('button[aria-controls]')); if (c) setCursor({ ...c, visible: true, pressed: false }); });
    at(620, () => setCursor((c) => ({ ...c, pressed: true })));
    at(740, () => { setCursor((c) => ({ ...c, pressed: false })); setOpen(true); });
    at(1250, () => { const c = centre((r) => [...r.querySelectorAll('nav button')].find((b) => b.textContent?.trim() === 'Chat') ?? null); if (c) setCursor({ ...c, visible: true, pressed: false }); });
    at(1760, () => setCursor((c) => ({ ...c, pressed: true })));
    at(1880, () => { setCursor((c) => ({ ...c, pressed: false })); setTab('chat'); });
    return stop;
  }, [playing, stage, centre, stop]);

  return { open, setOpen, tab, setTab, cursor, stop, hideCursor: () => setCursor(HIDDEN) };
}

/** A pointer arrow. It never takes clicks, so the component underneath stays usable. */
export function CursorArrow({ x, y, visible, pressed }: Cursor) {
  return (
    <svg
      aria-hidden="true" width="22" height="22" viewBox="0 0 22 22"
      className="pointer-events-none absolute left-0 top-0 z-10 drop-shadow-[0_2px_4px_rgba(0,0,0,0.35)] transition-[transform,opacity] duration-[500ms] ease-[cubic-bezier(0.77,0,0.175,1)] motion-reduce:transition-none"
      style={{ transform: `translate3d(${x - 3}px, ${y - 2}px, 0) scale(${pressed ? 0.82 : 1})`, opacity: visible ? 1 : 0, transformOrigin: '3px 2px' }}
    >
      <path d="M3 2v16l4.2-3.9 2.7 6.1 2.6-1.1-2.7-6H16z" className="fill-neutral-900 stroke-white dark:fill-white dark:stroke-neutral-900" strokeWidth="1.4" strokeLinejoin="round" />
    </svg>
  );
}
