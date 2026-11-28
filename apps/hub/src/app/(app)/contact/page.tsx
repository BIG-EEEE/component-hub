import type { Metadata } from 'next';
import { ArrowUpRight } from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import { site } from '@/site.config';

export const metadata: Metadata = { title: 'Contact', description: `Get in touch with ${site.owner}.` };

const WAYS = [
  { name: 'GitHub', note: 'Issues and pull requests on the components, and the code behind every project.', href: site.github, label: site.ownerHandle },
  { name: 'NexxBuild', note: 'For client work: websites, stores and apps built by the agency I co-founded.', href: 'https://nexxbuild.org', label: 'nexxbuild.org' },
];

export default function ContactPage() {
  return (
    <>
      <PageHeader title="Contact" lead="The quickest way to reach me is through one of these. I do not publish a personal email address here." />
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {WAYS.map((w) => (
          <li key={w.name}>
            <a href={w.href} target="_blank" rel="noreferrer" className="press flex h-full flex-col rounded-2xl border border-border bg-surface p-5 outline-none hover-fine:border-border-hover focus-visible:ring-2 focus-visible:ring-signal">
              <div className="flex items-start justify-between gap-3"><p className="text-[15px] font-medium">{w.name}</p><ArrowUpRight size={16} strokeWidth={1.6} className="text-text-muted" /></div>
              <p className="mt-2 flex-1 text-[13px] leading-relaxed text-text-muted">{w.note}</p>
              <p className="mt-4 font-mono text-[12px] text-text-secondary">{w.label}</p>
            </a>
          </li>
        ))}
      </ul>
    </>
  );
}
