'use client';
import { Bookmark } from 'lucide-react';
import { useSaved } from '@/lib/collections';
import { cn } from '@/lib/cn';

/** Saves a component to the visitor's collection (this browser only). Sits above a card's stretched link. */
export function SaveButton({ slug, title, className }: { slug: string; title: string; className?: string }) {
  const { has, toggle, ready } = useSaved();
  const on = ready && has(slug);
  return (
    <button
      type="button"
      onClick={() => toggle(slug)}
      aria-pressed={on}
      aria-label={(on ? 'Remove ' : 'Save ') + title + (on ? ' from your collection' : ' to your collection')}
      className={cn('press relative z-10 grid size-8 place-items-center rounded-full border border-border bg-surface/80 text-text-muted outline-none backdrop-blur-md hover-fine:text-text-primary focus-visible:ring-2 focus-visible:ring-signal', on && 'text-text-primary', className)}
    >
      <Bookmark size={15} strokeWidth={1.6} fill={on ? 'currentColor' : 'none'} />
    </button>
  );
}
