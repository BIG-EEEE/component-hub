'use client';

import { useEffect, useId, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';
import { flushSync } from 'react-dom';
import { QuickActionBar, type QuickActionBarProps } from './quick-action-bar';

export type SearchActionBarProps = QuickActionBarProps & {
  /** Whether the bar is showing (controlled). */
  open?: boolean;
  /** Show the bar on first render (uncontrolled). */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Accessible name of the search button. */
  triggerLabel?: string;
};

/**
 * A round search button that opens into the QuickActionBar.
 * Pointer: the bar grows out of the button. Keyboard: it opens instantly.
 * Closes on Escape or on a press outside.
 */
export function SearchActionBar({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  triggerLabel = 'Open search and quick actions',
  className = '',
  ...barProps
}: SearchActionBarProps) {
  const [inner, setInner] = useState(defaultOpen);
  const [instant, setInstant] = useState(false);
  const open = openProp ?? inner;
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  function change(next: boolean, withoutMotion: boolean) {
    // Applied immediately so the element we focus next is already visible.
    flushSync(() => {
      setInstant(withoutMotion);
      if (openProp === undefined) setInner(next);
      onOpenChange?.(next);
    });
  }

  function openFromTrigger(event: MouseEvent) {
    // A click made with Enter or Space has no click count.
    change(true, event.detail === 0);
    rootRef.current?.querySelector<HTMLInputElement>('input[type="search"]')?.focus({ preventScroll: true });
  }

  function onKeyDown(event: KeyboardEvent) {
    if (!open || event.key !== 'Escape') return;
    event.preventDefault();
    event.stopPropagation();
    change(false, true);
    triggerRef.current?.focus({ preventScroll: true });
  }

  const latestChange = useRef(change);
  latestChange.current = change;

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) latestChange.current(false, false);
    }
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  return (
    <div ref={rootRef} onKeyDown={onKeyDown} className={`grid w-full max-w-[568px] place-items-center ${className}`}>
      <div
        id={panelId}
        inert={!open}
        data-state={open ? 'open' : 'closed'}
        className={`col-start-1 row-start-1 flex w-full justify-center motion-reduce:[clip-path:none] motion-reduce:transition-[opacity] motion-reduce:[transition-duration:200ms] ${
          instant ? '!transition-none' : ''
        } ${
          // Smooth ease-in-out (slow-fast-slow). It opens a little slower than it closes; the fade finishes before the growth does.
          open
            ? 'visible opacity-100 transition-[clip-path,opacity] [transition-duration:480ms,360ms] [transition-timing-function:cubic-bezier(0.65,0,0.35,1),cubic-bezier(0.4,0,0.2,1)] [clip-path:inset(-100px_-100px_-100px_-100px_round_140px)]'
            : 'invisible opacity-0 transition-[clip-path,opacity,visibility] [transition-duration:340ms,260ms,340ms] [transition-timing-function:cubic-bezier(0.65,0,0.35,1),cubic-bezier(0.4,0,0.2,1),linear] [clip-path:inset(calc(50%_-_28px)_calc(50%_-_28px)_calc(50%_-_28px)_calc(50%_-_28px)_round_28px)]'
        }`}
      >
        {/* The card settles in from slightly smaller while the opening grows around it. */}
        <div
          className={`flex w-full justify-center transition-transform ease-[cubic-bezier(0.65,0,0.35,1)] motion-reduce:transform-none ${
            instant ? '!transition-none' : ''
          } ${open ? 'scale-100 [transition-duration:480ms]' : 'scale-[0.94] [transition-duration:340ms]'}`}
        >
          <QuickActionBar {...barProps} />
        </div>
      </div>

      <button
        ref={triggerRef}
        type="button"
        onClick={openFromTrigger}
        aria-label={triggerLabel}
        aria-expanded={open}
        aria-controls={panelId}
        className={`col-start-1 row-start-1 grid size-14 place-items-center rounded-full border border-[#e2e4e8] bg-white text-neutral-900 shadow-[0_12px_30px_-12px_rgba(15,23,42,0.3)] outline-none transition-[opacity,transform,visibility] ease-[cubic-bezier(0.4,0,0.2,1)] focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:ring-offset-2 active:scale-[0.97] motion-reduce:transform-none motion-reduce:transition-[opacity] dark:border-white/10 dark:bg-[#17181b] dark:text-white dark:focus-visible:ring-lime-300 dark:focus-visible:ring-offset-[#1a1a1e] ${
          instant ? '!transition-none' : ''
        } ${
          // The button fades away as the card grows out of it, and returns just as the card shrinks back into it.
          open
            ? 'invisible scale-90 opacity-0 [transition-duration:220ms]'
            : 'visible scale-100 opacity-100 [transition-duration:300ms]'
        }`}
      >
        <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <circle cx="11" cy="11" r="7.5" />
          <path d="m16.500 16.500 4 4" />
        </svg>
      </button>
    </div>
  );
}

export default SearchActionBar;
