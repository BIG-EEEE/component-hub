'use client';
import Link from 'next/link';
import { useState } from 'react';
import { Preview } from './Preview';
import { SaveButton } from './SaveButton';
import type { CatalogItem } from '@hub/registry';

/**
 * The card is a plain box with one stretched link (the title). A demo can contain its own links and buttons,
 * and an anchor inside an anchor is invalid HTML, so the whole card is not itself a link.
 * The preview fits itself to the stage and plays by itself while visible; hovering the card hands it the real hover.
 */
export function ComponentCard({ item, index = 0, priority = false }: { item: CatalogItem; index?: number; priority?: boolean }) {
  const [hot, setHot] = useState(false);
  return (
    <div
      style={{ ['--i' as string]: Math.min(index, 12) }}
      onPointerEnter={(e) => { if (e.pointerType === 'mouse') setHot(true); }}
      onPointerLeave={() => setHot(false)}
      className="rise group press relative flex flex-col overflow-hidden rounded-2xl border border-border bg-surface hover-fine:border-border-hover"
    >
      <div className="relative h-[250px] overflow-hidden bg-stage">
        <div inert className="pointer-events-none absolute inset-0">
          <Preview slug={item.slug} fit autoplay priority={priority} hovered={hot ? true : undefined} />
        </div>
        <SaveButton slug={item.slug} title={item.title} className="absolute right-3 top-3" />
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-border px-4 py-3">
        <Link href={`/components/${item.slug}`} className="truncate text-[14px] font-medium after:absolute after:inset-0 after:content-['']">
          {item.title}
        </Link>
        <span className="shrink-0 text-[12px] text-text-muted">{item.category}</span>
      </div>
    </div>
  );
}
