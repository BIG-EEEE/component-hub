import Link from 'next/link';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import { ComponentCard } from '@/components/ComponentCard';
import { CopyButton } from '@/components/CopyButton';
import { Greeting } from '@/components/shell/Greeting';
import { catalog, categories, sources, countBySource } from '@hub/registry';
import { site } from '@/site.config';

const FILL = ['animated-number', 'interactive-area-chart', 'dynamic-island', 'spotlight-card', 'activity-heatmap', 'notification-stack'];
const stagger = (i: number) => ({ ['--i' as string]: i }) as CSSProperties;

function Panel({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col rounded-xl border border-card-border bg-card p-5">
      <h3 className="text-[15px] font-semibold">{title}</h3>
      {note && <p className="mb-4 text-[12px] text-text-muted">{note}</p>}
      <div className={'min-w-0 flex-1 ' + (note ? '' : 'mt-4')}>{children}</div>
    </div>
  );
}

export default function Dashboard() {
  const cats = categories();
  const motion = countBySource('motion');
  const easyui = countBySource('easyui');
  const live = sources.filter((s) => s.live).length;
  const licensed = catalog.filter((c) => c.license === 'MIT').length;
  const maxCat = Math.max(...cats.map((c) => c.count), 1);

  // newest first: the original motion components, then a few easyui favourites to fill the row
  const newest = [
    ...catalog.filter((c) => c.source === 'motion'),
    ...FILL.map((s) => catalog.find((c) => c.slug === s)).filter((c): c is NonNullable<typeof c> => Boolean(c)),
  ].slice(0, 6);

  const tiles = [
    { label: 'Components', value: String(catalog.length), chip: motion + ' original', note: 'plus ' + easyui + ' from easyui', href: '/components' },
    { label: 'Categories', value: String(cats.length), chip: cats[0].name, note: cats[0].count + ' components', href: '/components' },
    { label: 'Licence', value: 'MIT', chip: licensed + ' of ' + catalog.length, note: 'credited to their authors', href: '/components' },
    { label: 'Sources live', value: live + ' of ' + sources.length, chip: 'next', note: 'Magic UI, 21st and refs', href: '/components?source=easyui' },
  ];

  const next = [
    { area: 'MCP server', title: 'Not built yet, so a coding agent cannot read the library', action: 'Read the plan', href: '/mcp' },
    { area: 'Magic UI', title: 'The best of its components are not ported yet', action: 'Browse', href: '/components' },
    { area: '21st', title: 'Each component needs its licence checked before it is added', action: 'Browse', href: '/components' },
    { area: 'Clothing line', title: 'The Omnistore clothing components are not added yet', action: 'Browse', href: '/components' },
  ];

  const config = JSON.stringify({ mcpServers: { [site.name.toLowerCase().replace(/\s+/g, '-')]: { url: site.url + '/api/mcp' } } }, null, 2);

  return (
    <div className="space-y-9">
      <div className="rise flex flex-wrap items-end justify-between gap-3" style={stagger(0)}>
        <div>
          <h1 className="text-[28px] font-semibold leading-tight tracking-tight"><Greeting /></h1>
          <p className="mt-1 text-text-secondary">Here is how the component library is doing.</p>
        </div>
        <Link href="/components" className="press inline-flex h-9 items-center gap-1.5 rounded-full bg-accent px-4 text-[14px] font-medium text-on-accent">
          Browse components <ArrowRight size={15} strokeWidth={1.8} />
        </Link>
      </div>

      <section aria-label="Totals" className="rise" style={stagger(1)}>
        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
          {tiles.map((t) => (
            <Link key={t.label} href={t.href} className="press group flex min-w-0 flex-col rounded-xl border border-card-border bg-card p-4 outline-none hover:border-border-hover hover:bg-surface-hover sm:p-5">
              <span className="flex items-start justify-between gap-2">
                <span className="text-[13px] text-text-muted">{t.label}</span>
                <ArrowUpRight size={16} strokeWidth={1.6} className="text-text-muted transition-colors group-hover:text-text-primary" />
              </span>
              <span className="tnum mt-3 text-[clamp(22px,6vw,30px)] font-semibold leading-none tracking-tight">{t.value}</span>
              <span className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px]">
                <span className="inline-flex h-5 max-w-full items-center truncate rounded-full bg-signal/10 px-2 font-semibold text-signal">{t.chip}</span>
                <span className="text-text-muted">{t.note}</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section aria-labelledby="next" className="rise" style={stagger(2)}>
        <h2 id="next" className="mb-3 text-[13px] font-semibold">What is next</h2>
        <ul className="divide-y divide-border rounded-xl border border-card-border bg-card">
          {next.map((n) => (
            <li key={n.area}>
              <Link href={n.href} className="group flex items-center gap-4 px-5 py-3.5 first:rounded-t-xl last:rounded-b-xl hover:bg-surface-hover/60">
                <span className="min-w-0 flex-1">
                  <span className="block text-[12px] text-text-muted">{n.area}</span>
                  <span className="block font-medium sm:truncate">{n.title}</span>
                </span>
                <span className="flex shrink-0 items-center gap-1 text-[13px] font-medium">
                  {n.action}
                  <ArrowUpRight size={14} strokeWidth={1.6} className="text-text-muted transition-colors group-hover:text-text-primary" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="newest" className="rise" style={stagger(3)}>
        <div className="mb-3 flex items-baseline justify-between">
          <h2 id="newest" className="text-[13px] font-semibold">Newest components</h2>
          <Link href="/components" className="inline-flex h-7 items-center text-[13px] text-text-muted hover:text-text-primary">View all</Link>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">{newest.map((c, i) => <ComponentCard key={c.slug} item={c} index={i} />)}</div>
      </section>

      <section aria-label="Breakdown and agent" className="rise grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]" style={stagger(4)}>
        <Panel title="Components by category" note="Every one runs live and shows its source">
          <ul className="flex flex-col gap-3">
            {cats.map((c) => (
              <li key={c.name} className="grid grid-cols-[130px_1fr_32px] items-center gap-3 text-[14px]">
                <Link href={'/components?category=' + encodeURIComponent(c.name)} className="truncate hover:underline">{c.name}</Link>
                <span className="h-1.5 overflow-hidden rounded-full bg-surface-hover"><span className="block h-full rounded-full bg-signal" style={{ width: (c.count / maxCat) * 100 + '%' }} /></span>
                <span className="tnum text-right text-text-muted">{c.count}</span>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Connect your agent" note="The endpoint goes live with the MCP server">
          <div className="mb-3 flex justify-end"><CopyButton text={config} /></div>
          <pre className="overflow-x-auto rounded-lg bg-stage p-4 font-mono text-[12px] leading-relaxed text-text-secondary">{config}</pre>
          <p className="mt-3 text-[12px] text-text-muted"><Link href="/mcp" className="text-text-secondary underline underline-offset-2 hover:text-text-primary">How it will work</Link></p>
        </Panel>
      </section>
    </div>
  );
}
