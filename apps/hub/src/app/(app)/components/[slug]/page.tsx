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


const read = (source: string, rel: string) => {
  try { return fs.readFileSync(path.join(sourceRoot(source), rel), 'utf8'); } catch { return null; }
};

export function generateStaticParams() { return catalog.map((c) => ({ slug: c.slug })); }

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const c = bySlug((await params).slug);
  return c ? { title: c.title, description: c.description } : {};
}

export default async function ComponentPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const item = bySlug(slug);
  if (!item) notFound();

  const lang = (n: string) => (n.endsWith('.ts') ? 'ts' : 'tsx');
  const files = (await Promise.all(item.files.map(async (f) => {
    const code = read(item.source, f.path);
    const name = f.path.split('/').pop() as string;
    return code === null ? null : { name, code, html: await highlight(code, lang(name)) };
  }))).filter((f): f is { name: string; code: string; html: string } => f !== null);
  const demoCode = read(item.source, 'components/registry/previews/items/' + slug + '.tsx');
  const demo = demoCode === null ? null : { name: slug + '.tsx', code: demoCode, html: await highlight(demoCode, 'tsx') };
  const install = { url: site.url + '/r/' + slug + '.json', deps: item.dependencies, targets: item.files.map((x) => x.target) };
  const related = catalog.filter((c) => c.category === item.category && c.slug !== slug).slice(0, 3);
  const meta: [string, string][] = [['Author', item.author], ['Licence', item.license], ['Category', item.category], ['Source', item.source]];

  return (
    <>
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
        <p className="mt-1.5 max-w-[68ch] text-[14px] leading-relaxed text-text-secondary">{item.description}</p>
      </div>

      <div className="grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,1fr)_280px]">
        <div className="min-w-0 space-y-8">
          <DetailTabs slug={slug} files={files} demo={demo} install={install} />
        </div>

        <aside className="space-y-5">
          <dl className="rounded-2xl border border-border bg-surface text-[14px]">
            {meta.map(([k, v], i) => (
              <div key={k} className={'flex items-center justify-between px-4 py-3 ' + (i ? 'border-t border-border' : '')}>
                <dt className="text-text-muted">{k}</dt><dd>{v}</dd>
              </div>
            ))}
            <div className="flex items-center justify-between border-t border-border px-4 py-3">
              <dt className="text-text-muted">Original</dt>
              <dd><a href={item.origin} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-text-secondary hover:text-text-primary">{new URL(item.origin).hostname.replace(/^www./, '') } <ExternalLink size={12} /></a></dd>
            </div>
          </dl>
          <p className="px-1 text-[12px] leading-relaxed text-text-muted">{item.credit ?? 'Ported from the open-source easyui by ' + item.author + ' under the MIT licence.'} The licence text ships with the source.</p>
        </aside>
      </div>

      {related.length > 0 && (
        <section className="mt-12">
          <h2 className="mb-4 text-[16px] font-medium tracking-[-0.01em]">More in {item.category}</h2>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">{related.map((c, i) => <ComponentCard key={c.slug} item={c} index={i} />)}</div>
        </section>
      )}
    </>
  );
}
