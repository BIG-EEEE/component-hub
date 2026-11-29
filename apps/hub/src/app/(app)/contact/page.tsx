import type { Metadata } from 'next';
import { ArrowUpRight } from 'lucide-react';
import { ContactForm } from '@/components/ContactForm';
import { PageHeader } from '@/components/PageHeader';
import { pageMeta } from '@/lib/seo';
import { site } from '@/site.config';

export const metadata: Metadata = pageMeta({ title: 'Contact', description: `Send ${site.owner} a message about ${site.name}, a component, or a project. Messages go to a private inbox that only the site's admins can read.`, path: '/contact' });

const WAYS = [
  { name: 'GitHub', note: 'Issues and pull requests on the components, and the code behind every project.', href: site.github, label: site.github.replace('https://', '') },
  { name: 'NexxBuild', note: 'For client work: ' + site.services.slice(0, 6).join(', ').toLowerCase() + ' and more.', href: 'https://nexxbuild.org', label: 'nexxbuild.org' },
];

const TOPICS: Record<string, { subject: string; message: string }> = {
  hire: { subject: 'Hire NexxBuild', message: 'What do you need built? A short description, the rough timeline and a budget range help us reply properly.' },
  work: { subject: 'Work with NexxBuild', message: 'Tell us how you would like to work with us: a partnership, a long-term contract, or a joint project.' },
};

export default function ContactPage() {
  return (
    <>
      <PageHeader title="Contact" lead="Send us a message here, or reach us through one of these. Hire us, work with us, or ask about a component." />
      <div className="grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,1fr)_minmax(0,360px)]">
        <ContactForm topics={TOPICS} />
        <ul className="grid grid-cols-1 content-start gap-4">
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
      </div>
    </>
  );
}
