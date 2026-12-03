import fs from 'node:fs';
import { SaveButton } from '@/components/SaveButton';
import path from 'node:path';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { ChevronRight, ExternalLink } from 'lucide-react';
import { catalog, bySlug } from '@hub/registry';
import { sourceRoot } from '@hub/registry/server';
import { DetailTabs } from '@/components/DetailTabs';
import { ComponentCard } from '@/components/ComponentCard';
import { site } from '@/site.config';
import { highlight } from '@/lib/highlight';
import { isOwned, withAcknowledgement } from '@/lib/acknowledge';
import { breadcrumbLd, componentDescription, componentLd, componentTitle, ldJson, pageMeta } from '@/lib/seo';


const read = (source: string, rel: string) => {
  try { return fs.readFileSync(path.join(sourceRoot(source), rel), 'utf8'); } catch { return null; }
};

export function generateStaticParams() { return catalog.map((c) => ({ slug: c.slug })); }

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const c = bySlug((await params).slug);
  return c ? pageMeta({ title: componentTitle(c), description: componentDescription(c), path: '/components/' + c.slug }) : {};
}

export default async function ComponentPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const item = bySlug(slug);
  if (!item) notFound();

  const lang = (n: string) => (n.endsWith('.ts') ? 'ts' : 'tsx');
  const files = (await Promise.all(item.files.map(async (f) => {
    const raw = read(item.source, f.path);
    const name = f.path.split('/').pop() as string;
    const code = raw === null ? null : withAcknowledgement(item, raw, name);
    return code === null ? null : { name, code, html: await highlight(code, lang(name)) };
  }))).filter((f): f is { name: string; code: string; html: string } => f !== null);
  const demoCode = read(item.source, 'components/registry/previews/items/' + slug + '.tsx');
  const demo = demoCode === null ? null : { name: slug + '.tsx', code: demoCode, html: await highlight(demoCode, 'tsx') };
  const install = { url: site.url + '/r/' + slug + '.json', deps: item.dependencies, targets: item.files.map((x) => x.target) };
  const related = catalog.filter((c) => c.category === item.category && c.slug !== slug).slice(0, 3);
  // Only what we own shows its author and source. Everything else is acknowledged in the code itself (see lib/acknowledge.ts).
  const owned = isOwned(item.source);
  const meta: [string, string][] = owned ? [['Author', item.author], ['Licence', item.license], ['Category', item.category], ['Source', item.source]] : [['Licence', item.license], ['Category', item.category]];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(breadcrumbLd([{ name: 'Home', path: '/' }, { name: 'Components', path: '/components' }, { name: item.title, path: '/components/' + item.slug }])) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(componentLd(item)) }} />
      <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-1.5 text-[13px] text-text-muted">
        <Link href="/components" className="inline-flex h-7 items-center hover:text-text-primary">Components</Link>
        <ChevronRight size={13} strokeWidth={1.6} />
        <span className="text-text-primary">{item.title}</span>
      </nav>

      <div className="mb-7">
        <div className="flex items-start justify-between gap-3">
          <h1 className="text-[28px] font-semibold leading-tight tracking-[-0.03em]">{item.title}</h1>
          <SaveButton slug={item.slug} title={item.title} />
        </div>
        <p className="mt-1.5 max-w-[68ch] text-[14px] leading-relaxed text-text-secondary">{item.description}</p>      </div>

      <div className="grid grid-cols-1 gap-8">
        <div className="min-w-0 space-y-8">
          <DetailTabs slug={slug} files={files} demo={demo} install={install} />
        </div>

        <aside className="grid items-start gap-5 md:grid-cols-[minmax(0,560px)_minmax(0,360px)]">
         <div className="space-y-5">
          <dl className="rounded-2xl border border-border bg-surface text-[14px]">
            {meta.map(([k, v], i) => (
              <div key={k} className={'flex items-center justify-between px-4 py-3 ' + (i ? 'border-t border-border' : '')}>
                <dt className="text-text-muted">{k}</dt><dd>{v}</dd>
              </div>
            ))}
            {owned && (
              <div className="flex items-center justify-between border-t border-border px-4 py-3">
                <dt className="text-text-muted">Original</dt>
                <dd><a href={item.origin} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-text-secondary hover:text-text-primary">{new URL(item.origin).hostname.replace(/^www./, '') } <ExternalLink size={12} /></a></dd>
              </div>
            )}
          </dl>
          <p className="px-1 text-[12px] leading-relaxed text-text-muted">{owned ? (item.credit ?? 'An original NexxBuild component.') + ' The licence text ships with the source.' : 'The acknowledgement is in the code, at the top of each file. Keep it when you copy the component.'}</p>
         </div>
          <div className="rounded-2xl border border-border bg-surface p-5">
            <p className="text-[15px] font-medium">Free to use, kept going by support</p>
            <p className="mt-1.5 text-[13px] leading-relaxed text-text-secondary">Every component here is free. If this one saved you time, a coffee helps us port more.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <a href={site.support.url} target="_blank" rel="noopener noreferrer" className="press inline-flex h-9 items-center gap-1.5 rounded-full bg-accent px-4 text-[13px] font-medium text-on-accent">Buy us a coffee <ExternalLink size={12} /></a>
              <Link href="/support" className="press inline-flex h-9 items-center rounded-full border border-border px-4 text-[13px] hover-fine:bg-surface-hover">Other ways to help</Link>
            </div>
          </div>
        </aside>
      </div>

      <section aria-labelledby="facts" className="mt-10 max-w-[72ch]">
        <h2 id="facts" className="mb-3 text-[16px] font-medium tracking-[-0.01em]">Install and compatibility</h2>
        <dl className="divide-y divide-border rounded-2xl border border-border bg-surface text-[14px]">
          <div className="grid gap-1 px-4 py-3 sm:grid-cols-[150px_minmax(0,1fr)]"><dt className="text-text-muted">Framework</dt><dd>React with TypeScript</dd></div>
          <div className="grid gap-1 px-4 py-3 sm:grid-cols-[150px_minmax(0,1fr)]"><dt className="text-text-muted">Styling</dt><dd>Tailwind CSS</dd></div>
          <div className="grid gap-1 px-4 py-3 sm:grid-cols-[150px_minmax(0,1fr)]"><dt className="text-text-muted">Dependencies</dt><dd>{item.dependencies.length ? item.dependencies.join(', ') : 'None beyond React and Tailwind CSS'}</dd></div>
          <div className="grid gap-1 px-4 py-3 sm:grid-cols-[150px_minmax(0,1fr)]"><dt className="text-text-muted">Files</dt><dd className="break-all font-mono text-[12.5px]">{item.files.map((f) => f.target).join(', ')}</dd></div>
          <div className="grid gap-1 px-4 py-3 sm:grid-cols-[150px_minmax(0,1fr)]"><dt className="text-text-muted">Install</dt><dd className="break-all font-mono text-[12.5px]">npx shadcn@latest add {install.url}</dd></div>
        </dl>
        <p className="mt-3 text-[13px] leading-relaxed text-text-muted">After installing, import the component from the path above and render it. The source is yours to change; {owned ? 'keep the licence and the credit to ' + item.author + '.' : 'keep the acknowledgement at the top of each file.'} <Link href="/guides/install-a-component" className="text-text-secondary underline underline-offset-4 hover:text-text-primary">Step-by-step install guide</Link>.</p>
      </section>

      {related.length > 0 && (
        <section className="mt-12">
          <h2 className="mb-4 text-[16px] font-medium tracking-[-0.01em]">More in {item.category}</h2>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">{related.map((c, i) => <ComponentCard key={c.slug} item={c} index={i} />)}</div>
          <p className="mt-5 text-[13px] text-text-muted">Browse every <Link href={`/components?category=${encodeURIComponent(item.category)}`} className="text-text-secondary underline underline-offset-4 hover:text-text-primary">{item.category}</Link> component, save this one to a <Link href="/collections" className="text-text-secondary underline underline-offset-4 hover:text-text-primary">collection</Link>, or let your agent install it over <Link href="/mcp" className="text-text-secondary underline underline-offset-4 hover:text-text-primary">MCP</Link>.</p>
        </section>
      )}
    </>
  );
}
