import type { Metadata } from 'next';
import { ContactForm } from '@/components/ContactForm';
import { PageHeader } from '@/components/PageHeader';
import { formToken } from '@/lib/contact';
import { mailStatus } from '@/lib/email';
import { pageMeta } from '@/lib/seo';
import { storage } from '@/lib/store';

export const metadata: Metadata = pageMeta({
  title: 'Add a component',
  description: 'Built a UI component, or want one generalised so more people can use it? Send it to us. We review every submission and add the good ones to the free collection, with credit to the author.',
  path: '/submit',
});
export const dynamic = 'force-dynamic';

const STEPS = [
  { k: '1. Send it', v: 'Link a repository, a gist or a live demo, or paste the code. Say what it does and what framework it is for.' },
  { k: '2. We review', v: 'We check that it works, that it is accessible, and that the licence lets us share it. If it is tied to one project, we talk about how to generalise it.' },
  { k: '3. It joins the collection', v: 'Accepted components are added to the library with the source, the licence and your name on the page.' },
];

const TEMPLATE = 'Component name:\nLink (repo, gist or demo):\nFramework and styling (e.g. React, Tailwind):\nLicence (MIT, or tell us if it is something else):\nWhat it does, and anything we should generalise:\n';

export default function SubmitPage() {
  const available = storage().durable || mailStatus().contactNotifications;
  return (
    <>
      <PageHeader title="Add a component, or generalise it" lead="Built something useful, or have a component tied to one project that could work for everyone? Send it. We review it and add it to the collection." />
      <section className="mb-8 grid grid-cols-1 gap-4 md:grid-cols-3">
        {STEPS.map((s) => (
          <div key={s.k} className="rounded-2xl border border-border bg-surface p-5">
            <p className="mono-label">{s.k}</p>
            <p className="mt-2 text-[14px] leading-relaxed text-text-secondary">{s.v}</p>
          </div>
        ))}
      </section>
      <div className="max-w-[860px]">
        <ContactForm token={formToken()} available={available} initial={{ subject: 'Component submission', message: TEMPLATE }} />
      </div>
      <p className="mt-4 max-w-[62ch] text-[13px] leading-relaxed text-text-muted">Only submit work you own or have the right to share. We do not promise to publish every submission.</p>
    </>
  );
}
