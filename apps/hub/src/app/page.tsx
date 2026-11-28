import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import { ComponentCard } from '@/components/ComponentCard';
import { CopyButton } from '@/components/CopyButton';
import { catalog, categories, sources, countBySource } from '@hub/registry';
import { site } from '@/site.config';

const FEATURED = ['animated-number', 'interactive-area-chart', 'dynamic-island', 'spotlight-card', 'activity-heatmap', 'notification-stack'];

export default function Overview() {
  const featured = FEATURED.map((s) => catalog.find((c) => c.slug === s)).filter((c): c is NonNullable<typeof c> => Boolean(c));
  const live = sources.filter((s) => s.live).length;
  const cats = categories();
  const max = Math.max(...sources.map((s) => countBySource(s.id)), 1);
  const stats = [
    { label: 'Components', value: String(catalog.length), note: 'live previews, with source' },
    { label: 'Categories', value: String(cats.length), note: cats.slice(0, 2).map((c) => c.name).join(', ') + ' and more' },
    { label: 'Licence', value: 'MIT', note: catalog.filter((c) => c.license === 'MIT').length + ' of ' + catalog.length + ' components' },
    { label: 'Sources live', value: live + ' of ' + sources.length, note: 'easyui first; the rest follow' },
  ];
  const config = JSON.stringify({ mcpServers: { [site.name.toLowerCase().replace(/\s+/g, '-')]: { url: site.url + '/api/mcp' } } }, null, 2);

  return (
    <>
      <PageHeader title="Overview"
        lead={catalog.length + ' components are live and copyable: ' + countBySource('easyui') + ' ported from easyui and ' + countBySource('motion') + ' original motion components. Magic UI picks, 21st picks and the clothing-line components are next, then the MCP server that lets your coding agent read all of them.'}
        actions={<Link href="/components" className="press inline-flex h-9 items-center gap-1.5 rounded-lg bg-accent px-3.5 text-[14px] font-medium text-on-accent">Browse components <ArrowRight size={15} strokeWidth={1.8} /></Link>} />

      <section aria-label="Totals" className="mb-10 grid grid-cols-2 overflow-hidden rounded-2xl border border-border bg-surface lg:grid-cols-4">
        {stats.map((s, i) => (
          <div key={s.label} className={'px-5 py-5 ' + (i % 2 === 1 ? 'border-l border-border ' : '') + (i > 0 ? 'lg:border-l lg:border-border ' : '') + (i > 1 ? 'border-t border-border lg:border-t-0' : '')}>
            <p className="text-[13px] text-text-muted">{s.label}</p>
            <p className="tnum mt-1 text-[28px] font-medium leading-none tracking-[-0.03em]">{s.value}</p>
            <p className="mt-2 truncate text-[12px] text-text-muted">{s.note}</p>
          </div>
        ))}
      </section>

      <section className="mb-10">
        <div className="mb-4 flex items-baseline justify-between">
          <h2 className="text-[16px] font-medium tracking-[-0.01em]">Recently added</h2>
          <Link href="/components" className="inline-flex h-7 items-center text-[13px] text-text-muted hover:text-text-primary">View all</Link>
        </div>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">{featured.map((c, i) => <ComponentCard key={c.slug} item={c} index={i} />)}</div>
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="min-w-0 rounded-2xl border border-border bg-surface p-5">
          <h2 className="mb-4 text-[16px] font-medium tracking-[-0.01em]">By source</h2>
          <ul className="flex flex-col gap-3">
            {sources.map((s) => {
              const n = countBySource(s.id);
              return (
                <li key={s.id} className="grid grid-cols-[110px_1fr_36px] items-center gap-3 text-[14px]">
                  <span className={s.live ? '' : 'text-text-muted'}>{s.label}</span>
                  <span className="h-1.5 overflow-hidden rounded-full bg-surface-hover"><span className="block h-full rounded-full bg-signal" style={{ width: (n / max) * 100 + '%' }} /></span>
                  <span className="tnum text-right text-text-muted">{s.live ? n : '-'}</span>
                </li>
              );
            })}
          </ul>
        </section>
        <section className="min-w-0 rounded-2xl border border-border bg-surface p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-[16px] font-medium tracking-[-0.01em]">Connect your agent</h2>
            <CopyButton text={config} />
          </div>
          <pre className="overflow-x-auto rounded-xl bg-stage p-4 font-mono text-[12px] leading-relaxed text-text-secondary">{config}</pre>
          <p className="mt-3 text-[12px] text-text-muted">The endpoint goes live with the MCP server. <Link href="/mcp" className="text-text-secondary underline underline-offset-2 hover:text-text-primary">How it will work</Link></p>
        </section>
      </div>
    </>
  );
}
