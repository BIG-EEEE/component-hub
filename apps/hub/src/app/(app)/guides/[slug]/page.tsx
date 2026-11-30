import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/PageHeader';
import { GUIDES, GUIDE_AUTHOR, guideBySlug } from '@/lib/guides';
import { absolute, breadcrumbLd, ldJson, pageMeta } from '@/lib/seo';
import { site } from '@/site.config';

export const dynamicParams = false;
export const generateStaticParams = () => GUIDES.map((g) => ({ slug: g.slug }));
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const g = guideBySlug((await params).slug);
  return g ? pageMeta({ title: g.title, description: g.description ?? g.answer, path: '/guides/' + g.slug }) : {};
}

export default async function GuidePage({ params }: { params: Promise<{ slug: string }> }) {
  const g = guideBySlug((await params).slug);
  if (!g) notFound();
  const article = {
    '@context': 'https://schema.org', '@type': 'TechArticle', headline: g.title, description: g.answer, url: absolute('/guides/' + g.slug),
    datePublished: g.published, dateModified: g.updated, author: { '@type': 'Organization', name: GUIDE_AUTHOR, url: absolute('/') },
    publisher: { '@type': 'Organization', name: site.name, url: absolute('/') }, inLanguage: 'en', isAccessibleForFree: true,
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(article) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(breadcrumbLd([{ name: 'Home', path: '/' }, { name: 'Guides', path: '/guides' }, { name: g.title, path: '/guides/' + g.slug }])) }} />
      <PageHeader title={g.title} lead={g.answer} />
      <article className="max-w-[72ch] space-y-8">
        <p className="text-[13px] text-text-muted">By {GUIDE_AUTHOR}. Published {g.published}, updated {g.updated}.</p>
        {g.sections.map((s) => (
          <section key={s.heading}>
            <h2 className="text-[18px] font-semibold tracking-[-0.02em]">{s.heading}</h2>
            {s.body.map((p, i) => <p key={i} className="mt-2.5 text-[14.5px] leading-relaxed text-text-secondary">{p}</p>)}
            {s.code && <pre className="mt-3 overflow-x-auto whitespace-pre-wrap break-words rounded-xl border border-border bg-surface p-4 font-mono text-[12.5px] leading-relaxed"><code>{s.code.text.replace('YOUR-SITE', new URL(site.url).host)}</code></pre>}
            {s.links && <ul className="mt-3 flex flex-wrap gap-2">{s.links.map((l) => <li key={l.href}><Link href={l.href} className="press inline-flex h-9 items-center rounded-full border border-border px-4 text-[13px] hover-fine:bg-surface-hover">{l.label}</Link></li>)}</ul>}
          </section>
        ))}
      </article>
    </>
  );
}
