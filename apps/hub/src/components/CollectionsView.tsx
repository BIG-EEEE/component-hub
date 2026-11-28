'use client';
import Link from 'next/link';
import { Bookmark } from 'lucide-react';
import { ComponentCard } from './ComponentCard';
import { CopyButton } from './CopyButton';
import { useSaved } from '@/lib/collections';
import { site } from '@/site.config';
import type { CatalogItem } from '@hub/registry';

/** The saved components, with one command that installs all of them. Saved in this browser only. */
export function CollectionsView({ items }: { items: CatalogItem[] }) {
  const { saved, ready } = useSaved();
  const mine = items.filter((i) => saved.includes(i.slug));
  if (!ready) return <div className="h-40" />;
  if (!mine.length) {
    return (
      <div className="grid place-items-center rounded-2xl border border-dashed border-border px-6 py-16 text-center">
        <Bookmark size={22} strokeWidth={1.5} className="text-text-muted" />
        <p className="mt-3 text-[15px] font-medium">Nothing saved yet</p>
        <p className="mt-1 max-w-[42ch] text-[13px] leading-relaxed text-text-muted">Press the bookmark on any component to keep it here. Your list stays in this browser and is never sent anywhere.</p>
        <Link href="/components" className="press mt-5 inline-flex h-9 items-center rounded-full border border-border px-4 text-[13px] hover-fine:bg-surface-hover">Browse components</Link>
      </div>
    );
  }
  const cmd = 'npx shadcn@latest add ' + mine.map((i) => `${site.url}/r/${i.slug}.json`).join(' ');
  return (
    <>
      <div className="mb-5 rounded-2xl border border-border bg-surface p-4">
        <div className="mb-2 flex items-center justify-between"><span className="mono-label">Install all {mine.length}</span><CopyButton text={cmd} /></div>
        <pre className="overflow-x-auto rounded-lg bg-stage p-3 font-mono text-[12px] leading-relaxed text-text-secondary">{cmd}</pre>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {mine.map((item, i) => (
          <div key={item.slug} className="relative">
            <ComponentCard item={item} index={i} />
          </div>
        ))}
      </div>
    </>
  );
}
