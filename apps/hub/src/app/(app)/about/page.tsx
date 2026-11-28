import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader } from '@/components/PageHeader';
import { site } from '@/site.config';

export const metadata: Metadata = { title: 'About', description: `About ${site.owner}, the developer behind ${site.name}.` };

const FACTS = [
  { k: 'What I do', v: 'Full-stack web and mobile products: storefronts, content systems, point-of-sale and automation tools.' },
  { k: 'How I work', v: 'Real data, real devices, and a check on the running system before I call anything done.' },
  { k: 'Why this library', v: 'I kept rebuilding the same interface pieces. This is them in one place, with the source, the licence and the author on every one.' },
];

export default function AboutPage() {
  return (
    <>
      <PageHeader title={`About ${site.owner}`} lead={`${site.name} is a portfolio that works like a product. The library is the work: open any component to see it running.`} />
      <section className="mb-8 grid grid-cols-1 gap-4 md:grid-cols-3">
        {FACTS.map((f) => (
          <div key={f.k} className="rounded-2xl border border-border bg-surface p-5">
            <p className="mono-label">{f.k}</p>
            <p className="mt-2 text-[14px] leading-relaxed text-text-secondary">{f.v}</p>
          </div>
        ))}
      </section>
      <section className="rounded-2xl border border-border bg-surface p-5">
        <h2 className="text-[16px] font-medium tracking-[-0.01em]">Elsewhere</h2>
        <p className="mt-1.5 max-w-[62ch] text-[14px] leading-relaxed text-text-muted">
          I co-founded NexxBuild, a web agency, with Prince. The About page of that site is a component in this library:{' '}
          <Link href="/components/face-morph-hero" className="text-text-secondary underline underline-offset-2 hover-fine:text-text-primary">Face Morph Hero</Link>.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/projects" className="press inline-flex h-9 items-center rounded-full border border-border px-4 text-[13px] hover-fine:bg-surface-hover">See projects</Link>
          <Link href="/contact" className="press inline-flex h-9 items-center rounded-full border border-border px-4 text-[13px] hover-fine:bg-surface-hover">Get in touch</Link>
        </div>
      </section>
    </>
  );
}
