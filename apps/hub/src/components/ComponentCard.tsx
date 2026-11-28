import Link from 'next/link';
import { Preview } from './Preview';
import type { CatalogItem } from '@hub/registry';

/**
 * The card is a plain box with one stretched link (the title). A demo can contain its own links and buttons,
 * and an anchor inside an anchor is invalid HTML, so the whole card is not itself a link.
 * The preview fits itself to the stage (see Preview), so no per-component sizing is kept here.
 */
export function ComponentCard({ item, index = 0 }: { item: CatalogItem; index?: number }) {
  return (
    <div
      style={{ ['--i' as string]: Math.min(index, 12) }}
      className="rise group press relative flex flex-col overflow-hidden rounded-2xl border border-border bg-surface hover:border-border-hover"
    >
      <div className="relative h-[250px] overflow-hidden bg-stage">
        <div inert className="pointer-events-none absolute inset-0">
          <Preview slug={item.slug} fit />
        </div>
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
