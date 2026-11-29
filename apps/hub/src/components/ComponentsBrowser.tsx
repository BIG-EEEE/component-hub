'use client';
import { Search } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useMemo, useState } from 'react';
import { ComponentCard } from './ComponentCard';
import { cn } from '@/lib/cn';
import type { CatalogItem } from '@hub/registry';

/** The page the visitor sees. Until the URL's query is known, the full list is rendered on the server, so crawlers get every component link. */
export function ComponentsBrowser({ items }: { items: CatalogItem[] }) {
  return <Suspense fallback={<Browser items={items} source={null} catParam={null} />}><WithParams items={items} /></Suspense>;
}

function WithParams({ items }: { items: CatalogItem[] }) {
  const params = useSearchParams();
  return <Browser items={items} source={params.get('source')} catParam={params.get('category')} />;
}

function Browser({ items, source, catParam }: { items: CatalogItem[]; source: string | null; catParam: string | null }) {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState(catParam ?? 'All');
  useEffect(() => setCat(catParam ?? 'All'), [catParam]);
  const pool = useMemo(() => (source ? items.filter((i) => i.source === source) : items), [items, source]);
  const cats = useMemo(() => {
    const m = new Map<string, number>();
    pool.forEach((i) => m.set(i.category, (m.get(i.category) ?? 0) + 1));
    return [['All', pool.length] as [string, number], ...[...m.entries()].sort((a, b) => b[1] - a[1])];
  }, [pool]);
  const shown = useMemo(
    () => pool.filter((i) => (cat === 'All' || i.category === cat) && (!q || (i.title + ' ' + i.description).toLowerCase().includes(q.toLowerCase()))),
    [pool, cat, q],
  );
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Category">
          {cats.map(([name, n]) => (
            <button key={name} role="tab" aria-selected={cat === name} onClick={() => setCat(name)}
              className={cn('press inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[13px]',
                cat === name ? 'border-transparent bg-accent text-on-accent' : 'border-border text-text-secondary hover:border-border-hover hover:text-text-primary')}>
              {name}<span className={cn('tnum text-[12px]', cat === name ? 'opacity-60' : 'text-text-muted')}>{n}</span>
            </button>
          ))}
        </div>
        <label className="relative block w-full sm:w-[320px]">
          <Search size={14} strokeWidth={1.6} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter" aria-label="Filter components"
            className="h-9 w-full rounded-lg border border-border bg-surface pl-8 pr-3 text-[14px] outline-none placeholder:text-text-subtle focus:border-border-hover" />
        </label>
      </div>
      {shown.length === 0
        ? <p className="rounded-2xl border border-dashed border-border py-16 text-center text-[14px] text-text-muted">No components match &ldquo;{q}&rdquo;.</p>
        : <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">{shown.map((c, i) => <ComponentCard key={c.slug} item={c} index={i} />)}</div>}
    </>
  );
}
