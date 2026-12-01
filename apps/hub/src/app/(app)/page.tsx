import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import { ComponentCard } from '@/components/ComponentCard';
import { CopyButton } from '@/components/CopyButton';
import { catalog, categories, sources, countBySource } from '@hub/registry';
import { site } from '@/site.config';
import { AvatarCircles } from '@hub/registry/magicui/avatar-circles';
import { Mark } from '@/components/Mark';
import { MODELS } from '@/lib/models';
import { pageMeta } from '@/lib/seo';

export const metadata: Metadata = { ...pageMeta({ title: 'Free React and Tailwind CSS UI components', description: 'A hand-picked library of free React and Tailwind CSS components with source code, one-command install and an MCP server for your coding agent.', path: '/' }), title: { absolute: site.name + ' · Free React and Tailwind CSS UI components' } };

// Featured picks, in order. Anything not in the catalog yet is skipped, so adding sources never breaks this list.
const FEATURED = ['marquee', 'border-beam', 'wire-globe', 'interactive-area-chart', 'dynamic-island', 'particle-burst', 'shimmer-button', 'spotlight-card', 'stagger-ripple'];
const stagger = (i: number) => ({ ['--i' as string]: i }) as CSSProperties;

// Each source shows its own site's icon. The original motion components are ours, so they carry the hub mark.
const SOURCE_LOGO: Record<string, string> = { easyui: '/sources/easyui.png', magicui: '/sources/magicui.png', '21st': '/sources/21st.png' };
const SourceIcon = ({ id }: { id: string }) => SOURCE_LOGO[id]
  // eslint-disable-next-line @next/next/no-img-element
  ? <img src={SOURCE_LOGO[id]} alt="" width={24} height={24} loading="lazy" decoding="async" className="size-6 rounded-md" />
  : <Mark size={24} />;
const SOURCE_LABEL: Record<string, string> = { easyui: 'easyui', magicui: 'Magic UI', motion: 'Original motion', '21st': '21st', omnistore: 'Clothing line', nexxbuild: 'NexxBuild kits' };

function Panel({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col rounded-xl border border-card-border bg-card p-5">
      <h2 className="text-[15px] font-semibold">{title}</h2>
      {note && <p className="mb-4 text-[12px] text-text-muted">{note}</p>}
      <div className={'min-w-0 flex-1 ' + (note ? '' : 'mt-4')}>{children}</div>
    </div>
  );
}

export default function Overview() {
  const cats = categories();
  const featured = FEATURED.map((s) => catalog.find((c) => c.slug === s)).filter((c): c is NonNullable<typeof c> => Boolean(c)).slice(0, 6);
  const present = [...new Set(catalog.map((c) => c.source))];
  const config = JSON.stringify({ mcpServers: { [site.name.toLowerCase().replace(/\s+/g, '-')]: { url: site.url + '/api/mcp' } } }, null, 2);

  return (
    <div className="space-y-12">
      <section className="rise max-w-[720px]" style={stagger(0)}>
        <h1 className="text-[clamp(30px,5vw,44px)] font-semibold leading-[1.08] tracking-[-0.035em]">Build better interfaces, faster.</h1>
        <p className="mt-3 max-w-[60ch] text-[15px] leading-relaxed text-text-secondary">
          A curated component workspace for developers who care about beautiful interfaces, meaningful interactions and better development experiences.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/components" className="press inline-flex h-10 items-center gap-1.5 rounded-full bg-accent px-5 text-[14px] font-medium text-on-accent">
            Explore components <ArrowRight size={15} strokeWidth={1.8} />
          </Link>
          <Link href="/mcp" className="press inline-flex h-10 items-center rounded-full border border-border px-5 text-[14px] font-medium text-text-primary hover-fine:bg-surface-hover">
            Connect your AI agent
          </Link>
        </div>
        <p className="tnum mt-5 text-[13px] text-text-muted">
          {catalog.length} components · {cats.length} categories · {present.length} sources · every one open source and credited to its author
        </p>
      </section>

      <section aria-labelledby="featured" className="rise" style={stagger(1)}>
        <div className="mb-3 flex items-baseline justify-between">
          <h2 id="featured" className="text-[15px] font-semibold">Featured</h2>
          <Link href="/components" className="inline-flex h-7 items-center text-[13px] text-text-muted hover-fine:text-text-primary">View all</Link>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">{featured.map((c, i) => <ComponentCard key={c.slug} item={c} index={i} priority={i < 2} />)}</div>
      </section>

      <section aria-labelledby="browse" className="rise" style={stagger(2)}>
        <h2 id="browse" className="mb-3 text-[15px] font-semibold">Browse by category</h2>
        <div className="flex flex-wrap gap-2">
          {cats.map((c) => (
            <Link key={c.name} href={'/components?category=' + encodeURIComponent(c.name)}
              className="press inline-flex h-9 items-center gap-2 rounded-full border border-border px-4 text-[14px] text-text-secondary hover-fine:border-border-hover hover-fine:text-text-primary">
              {c.name}<span className="tnum text-[12px] text-text-muted">{c.count}</span>
            </Link>
          ))}
        </div>
      </section>

      <section aria-label="Sources and agent" className="rise grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]" style={stagger(3)}>
        <Panel title="In the library" note="Where the components come from. Each page credits its author and licence.">
          <ul className="flex flex-col gap-2.5 text-[14px]">
            {present.map((s) => (
              <li key={s} className="flex items-center justify-between">
                <span className="flex items-center gap-3"><SourceIcon id={s} />{SOURCE_LABEL[s] ?? s}</span><span className="tnum text-text-muted">{countBySource(s)}</span>
              </li>
            ))}
            {sources.filter((s) => !s.live).map((s) => (
              <li key={s.id} className="flex items-center justify-between text-text-muted"><span className="flex items-center gap-3 opacity-70"><SourceIcon id={s.id} />{s.label}</span><span className="text-[12px]">Soon</span></li>
            ))}
          </ul>
        </Panel>
        <Panel title="Connect your AI agent" note="The MCP server is live. Paste this into your agent.">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <AvatarCircles avatarUrls={MODELS.map((m) => ({ imageUrl: m.imageUrl, profileUrl: m.profileUrl }))} />
              <p className="hidden text-[12px] leading-snug text-text-muted sm:block">Works with any agent<br />that speaks MCP</p>
            </div>
            <CopyButton text={config} />
          </div>
          <pre className="whitespace-pre-wrap break-all rounded-lg bg-stage p-4 font-mono text-[12px] leading-relaxed text-text-secondary md:overflow-x-auto md:whitespace-pre md:break-normal">{config}</pre>
          <p className="mt-3 text-[12px] text-text-muted"><Link href="/mcp" className="text-text-secondary underline underline-offset-2 hover-fine:text-text-primary">How it works</Link></p>
        </Panel>
      </section>
      <section aria-labelledby="about-library" className="max-w-[72ch]">
        <h2 id="about-library" className="text-[18px] font-semibold tracking-[-0.02em]">A free component library for React and Tailwind CSS</h2>
        <p className="mt-2 text-[14px] leading-relaxed text-text-secondary">
          {site.name} collects {catalog.length} UI components for React, written in TypeScript and styled with Tailwind CSS: animated text, charts, navigation, cards, inputs, backgrounds and full page sections. Every one runs live on its page, shows its source, and installs with a single command, so you can use it in a Next.js or Vite project in minutes.
        </p>
        <p className="mt-3 text-[14px] leading-relaxed text-text-secondary">
          It is free, with no accounts and no paid tiers. Each component names its author and licence, links back to where it came from, and is open source. Developers who use an AI coding agent can connect it over <Link href="/mcp" className="underline underline-offset-4 hover-fine:text-text-primary">MCP</Link> to search the library and install components directly. Start with the <Link href="/components" className="underline underline-offset-4 hover-fine:text-text-primary">full list of components</Link>, save favourites to a <Link href="/collections" className="underline underline-offset-4 hover-fine:text-text-primary">collection</Link>, or pick a <Link href="/themes" className="underline underline-offset-4 hover-fine:text-text-primary">theme</Link>.
        </p>
      </section>
    </div>
  );
}
