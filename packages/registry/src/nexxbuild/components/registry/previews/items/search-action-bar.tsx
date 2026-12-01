'use client';
import { useRef } from 'react';
import { SearchActionBar } from '../../../ui/search-action-bar/search-action-bar';
import { CursorArrow, useWalkthrough } from '../walkthrough';

// On a card the interaction plays by itself: a cursor presses the search button, the bar opens, then it picks Chat.
export default function Preview({ isHovered = false }: { isHovered?: boolean }) {
  const stage = useRef<HTMLDivElement>(null);
  const w = useWalkthrough(stage, isHovered);
  return (
    <div ref={stage} className="relative flex h-[210px] w-[360px] items-center justify-center">
      <SearchActionBar open={w.open} onOpenChange={w.setOpen} value={w.tab} onValueChange={w.setTab} />
      <CursorArrow {...w.cursor} />
    </div>
  );
}
