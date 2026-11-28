import Link from 'next/link';
import { Preview } from './Preview';
import type { CatalogItem } from '@hub/registry';

// Some demos were designed for a different frame. Scale them so nothing clips; default is 0.72.
const FIT: Record<string, number> = { 'interactive-area-chart': 0.6, 'activity-heatmap': 0.52, 'notification-stack': 0.66, 'advanced-data-table': 0.6, 'pricing': 0.6, 'metric-hud': 0.62 };

/**
 * The card is a plain box with one stretched link (the title). A demo can contain its own links and buttons,
 * and an anchor inside an anchor is invalid HTML, so the whole card is not itself a link.
 */
export function ComponentCard({ item, index = 0 }: { item: CatalogItem; index?: number }) {
  const k = FIT[item.slug] ?? 0.72;
  return (
    <div
      style={{ ['--i' as string]: Math.min(index, 12) }}
      className="rise group press relative flex flex-col overflow-hidden rounded-2xl border border-border bg-surface hover:border-border-hover"
    >
      <div className="relative h-[250px] overflow-hidden bg-stage">
        <div
          inert
          className="pointer-events-none absolute origin-center"
          style={{ width: 100 / k + '%', height: 100 / k + '%', left: (1 - 1 / k) * 50 + '%', top: (1 - 1 / k) * 50 + '%', transform: 'scale(' + k + ')' }}
        >
          <div className="relative grid size-full place-items-center"><Preview slug={item.slug} /></div>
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
