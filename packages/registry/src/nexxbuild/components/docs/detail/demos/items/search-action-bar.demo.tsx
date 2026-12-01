'use client';
import { useEffect, useRef, useState } from 'react';
import { Play } from 'lucide-react';
import { SearchActionBar } from '../../../../ui/search-action-bar/search-action-bar';
import { CursorArrow, useWalkthrough } from '../../../../registry/previews/walkthrough';

export const meta = { id: 'search-action-bar', aliases: [] } as const;
export async function preload(): Promise<void> {}

// Plays the interaction once so you can see it, then it is yours: press the search button, use Escape or click outside to close.
export default function ComponentDemo() {
  const stage = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(false);
  const w = useWalkthrough(stage, playing);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const start = window.setTimeout(() => setPlaying(true), 700);
    const end = window.setTimeout(() => { setPlaying(false); }, 700 + 3200);
    return () => { clearTimeout(start); clearTimeout(end); };
  }, []);

  // A person taking over ends the walkthrough.
  const takeOver = () => { if (playing) { setPlaying(false); w.stop(); w.hideCursor(); } };

  return (
    <div ref={stage} onPointerDownCapture={takeOver} className="relative flex w-full max-w-[568px] flex-col items-center gap-6 py-10">
      <div className="relative flex min-h-[260px] w-full items-center justify-center">
        <SearchActionBar open={w.open} onOpenChange={w.setOpen} value={w.tab} onValueChange={w.setTab} />
      </div>
      <CursorArrow {...w.cursor} />
      <div className="flex flex-col items-center gap-3">
        <p className="text-xs text-text-muted">Press the search button. Press Escape or click outside to close.</p>
        <button
          type="button"
          onClick={() => { w.stop(); setPlaying(false); window.setTimeout(() => setPlaying(true), 50); window.setTimeout(() => setPlaying(false), 3250); }}
          className="press inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 text-[12px] text-text-secondary hover:border-border-hover hover:text-text-primary"
        >
          <Play size={12} strokeWidth={1.8} /> Watch how it works
        </button>
      </div>
    </div>
  );
}
