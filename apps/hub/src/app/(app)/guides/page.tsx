import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader } from '@/components/PageHeader';
import { GUIDES } from '@/lib/guides';
import { pageMeta } from '@/lib/seo';

export const metadata: Metadata = pageMeta({ title: 'Guides', description: 'Short, practical answers for developers: where to find free React components, how to install one, and how to build a responsive product gallery.', path: '/guides' });

export default function GuidesPage() {
  return (
    <>
      <PageHeader title="Guides" lead="Short answers to questions developers ask when they pick and install UI components." />
      <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {GUIDES.map((g) => (
          <li key={g.slug}>
            <Link href={`/guides/${g.slug}`} className="press flex h-full flex-col rounded-2xl border border-border bg-surface p-5 outline-none hover-fine:border-border-hover focus-visible:ring-2 focus-visible:ring-signal">
              <p className="text-[15px] font-medium">{g.title}</p>
              <p className="mt-2 flex-1 text-[13px] leading-relaxed text-text-muted">{g.answer}</p>
              <p className="mt-4 text-[12px] text-text-muted">Updated {g.updated}</p>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
