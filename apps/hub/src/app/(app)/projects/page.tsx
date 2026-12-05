import type { Metadata } from 'next';
import { ArrowUpRight } from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import { pageMeta } from '@/lib/seo';
import { site } from '@/site.config';

export const metadata: Metadata = pageMeta({ title: 'Projects', description: `Websites, stores and apps built and shipped by ${site.owner}, with links to the live sites. ${site.name} is the newest project.`, path: '/projects' });

// A link appears only where the address was checked and answered. The rest are listed without one.
type Project = { name: string; kind: string; text: string; url?: string; image?: string; stack: string[] };
const PROJECTS: Project[] = [
  { name: 'NexxBuild', kind: 'Component library', text: 'This site: 113 components, an MCP server for coding agents, collections and themes.', url: 'https://nexxbuild.org', image: '/projects/nexxbuild.png', stack: ['Next.js', 'Tailwind', 'MCP'] },
  { name: 'NexxBuild', kind: 'Agency website', text: 'A web agency site with a 3D About page, a turning globe of the stack and a project showcase.', url: 'https://nexxbuild.org', image: '/projects/nexxbuild.png', stack: ['Next.js', 'Laravel', 'three.js'] },
  { name: 'Adom Import GH', kind: 'E-commerce', text: 'An import shopping site with pre-orders, shipping and minimum order quantities.', url: 'https://adomimportgh.com', image: '/projects/adom-import-gh.png', stack: ['Storefront', 'Pre-orders'] },
  { name: "L'Aquila Meteo", kind: 'Weather app', text: 'A weather dashboard for L’Aquila built on open model data.', url: 'https://laquila-meteo.vercel.app', image: '/projects/laquila-meteo.png', stack: ['Next.js', 'Open data'] },
  { name: 'Kejetia Market', kind: 'Multi-vendor marketplace', text: 'A scroll-driven 3D walk through a 30-shop market building. Each shop opens into its own storefront.', url: 'https://vendora-two-livid.vercel.app', image: '/projects/kejetia-market.png', stack: ['Next.js', 'three.js', 'GSAP'] },
  { name: 'Cadence', kind: 'CMS and commerce', text: 'A Laravel CMS with an email studio, media library and a storefront on top.', image: '/projects/cadence.png', stack: ['Laravel', 'MySQL'] },
  { name: 'Qavero', kind: 'SaaS, automation', text: 'A workflow canvas and automation platform.', url: 'https://qavero.destinyfamily.org', image: '/projects/qavero.png', stack: ['Laravel', 'React'] },
  { name: 'Afrimall', kind: 'Marketplace', text: 'A quote and supplier engine with an admin CMS and customer portal.', url: 'https://afrimall.herwoldcollections.com', image: '/projects/afrimall.png', stack: ['Next.js', 'PDF'] },
];

export default function ProjectsPage() {
  return (
    <>
      <PageHeader title="Projects" lead="Things I have built and shipped. Where a project is public, it links to the live site." />
      <div className="grid grid-cols-1 gap-x-4 gap-y-24 pt-24 sm:grid-cols-2">
        {PROJECTS.map((p) => {
          const body = (
            <>
              <div className={'flex min-w-0 flex-1 flex-col ' + (p.image ? 'pr-[120px] sm:pr-[144px]' : '')}>
                <div className="flex items-start justify-between gap-3">
                  <div><p className="text-[15px] font-medium">{p.name}</p><p className="mt-0.5 text-[12px] text-text-muted">{p.kind}</p></div>
                  {p.url ? !p.image && <ArrowUpRight size={16} strokeWidth={1.6} className="mt-0.5 shrink-0 text-text-muted" /> : <span className="text-[12px] text-text-muted">Private</span>}
                </div>
                <p className="mt-3 flex-1 text-[13px] leading-relaxed text-text-secondary">{p.text}</p>
                <div className="mt-4 flex flex-wrap gap-1.5">{p.stack.map((s) => <span key={s} className="rounded-md bg-surface-hover px-2 py-0.5 text-[11px] text-text-secondary">{s}</span>)}</div>
              </div>
              {p.image && (
                <div className="pointer-events-none absolute bottom-4 right-4 w-[104px] sm:w-[128px]" aria-hidden="true">
                  <span className="absolute -left-[3px] top-[18%] h-5 w-[3px] rounded-l bg-border-hover" />
                  <span className="absolute -left-[3px] top-[30%] h-8 w-[3px] rounded-l bg-border-hover" />
                  <div className="relative overflow-hidden rounded-[22px] border-[4px] border-text-primary/80 bg-surface-hover shadow-[0_12px_28px_-10px_rgba(0,0,0,0.5)]">
                    <img src={p.image} alt="" width={390} height={844} loading="lazy" className="block aspect-[390/844] w-full object-cover object-top" />
                    <span className="absolute left-1/2 top-1.5 h-2 w-8 -translate-x-1/2 rounded-full bg-black/85" />
                  </div>
                </div>
              )}
            </>
          );
          const cls = 'press relative flex min-h-[236px] rounded-2xl border border-border bg-surface p-5';
          return p.url
            ? <a key={p.name + p.kind} href={p.url} target="_blank" rel="noreferrer" className={cls + ' outline-none hover-fine:border-border-hover focus-visible:ring-2 focus-visible:ring-signal'}>{body}</a>
            : <div key={p.name + p.kind} className={cls}>{body}</div>;
        })}
      </div>
    </>
  );
}
