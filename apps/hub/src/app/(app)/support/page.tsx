import type { Metadata } from 'next';
import { ArrowUpRight, Coffee, Gift, Repeat, Store } from 'lucide-react';
import Link from 'next/link';
import { CopyButton } from '@/components/CopyButton';
import { PageHeader } from '@/components/PageHeader';
import { pageMeta } from '@/lib/seo';
import { site } from '@/site.config';

export const metadata: Metadata = pageMeta({
  title: 'Support NexxBuild',
  description: 'NexxBuild keeps a curated library of UI components free for every developer. Buy us a coffee through Buy Me a Coffee to help us maintain it and build more.',
  path: '/support',
});

const cta = 'press inline-flex h-11 items-center justify-center gap-2 rounded-full px-6 text-[14px] font-medium outline-none focus-visible:ring-2 focus-visible:ring-signal';
const card = 'rounded-2xl border border-border bg-surface p-5 sm:p-6';
const EXT = { target: '_blank', rel: 'noopener noreferrer' } as const;

const IMPACT = [
  { k: 'Maintenance', v: 'Keeping every component working as React, Next.js and Tailwind CSS move on.' },
  { k: 'Hosting', v: 'Paying for the servers, domain and e-mail that keep the library fast and free to use.' },
  { k: 'New components', v: 'Curating and building more components that do not look machine-made.' },
  { k: 'Documentation', v: 'Clearer install steps, guides and examples for every component.' },
];

const FAQ = [
  { q: 'Is NexxBuild free to use?', a: 'Yes. Every component, its source and the MCP server are free. Supporting us is optional and unlocks nothing: nobody is locked out of anything.' },
  { q: 'Where does the money go?', a: 'To keeping the library running and growing: hosting, maintenance, new components and documentation.' },
  { q: 'Who handles the payment?', a: 'Buy Me a Coffee. You pay on their site, so NexxBuild never sees or stores your card or bank details.' },
  { q: 'Can I give regularly?', a: 'Memberships are not set up yet. When they are, this page will list the real options and link to them.' },
  { q: 'Can I buy something instead?', a: 'The shop is not open yet. When it is, its products will appear here and on our Buy Me a Coffee page.' },
];

export default function SupportPage() {
  const { url, membershipUrl, shopUrl } = site.support;
  return (
    <>
      <PageHeader title="Help us build something developers can rely on." lead="NexxBuild is built around the idea that great developer resources should be accessible to everyone. Your support helps us maintain the platform, improve existing components and build more tools for the developer community." />
      <div className="-mt-2 mb-10 flex flex-wrap gap-3">
        <a href={url} {...EXT} className={`${cta} bg-accent text-on-accent`}><Coffee size={17} strokeWidth={1.8} />Support NexxBuild<ArrowUpRight size={15} strokeWidth={1.8} /></a>
        <Link href="/components" className={`${cta} border border-border hover-fine:bg-surface-hover`}>Explore the platform</Link>
      </div>

      {/* Donations */}
      <section aria-labelledby="donate" className="mb-6 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className={card}>
          <p className="mono-label flex items-center gap-2"><Gift size={14} strokeWidth={1.6} />Donations</p>
          <h2 id="donate" className="mt-2 text-[22px] font-semibold tracking-[-0.02em]">Make a one-time contribution</h2>
          <p className="mt-2 max-w-[60ch] text-[14.5px] leading-relaxed text-text-secondary">A coffee is a simple way to say the library helped you. Choose any amount on Buy Me a Coffee; it takes under a minute and you do not need an account on our side.</p>
          <ol className="mt-5 space-y-3 text-[14px] text-text-secondary">
            <li className="flex gap-3"><span className="grid size-6 shrink-0 place-items-center rounded-full bg-surface-hover text-[12px] font-medium text-text-primary">1</span>Open our Buy Me a Coffee page with the button or the QR code.</li>
            <li className="flex gap-3"><span className="grid size-6 shrink-0 place-items-center rounded-full bg-surface-hover text-[12px] font-medium text-text-primary">2</span>Pick how many coffees you would like to give and add a message if you want.</li>
            <li className="flex gap-3"><span className="grid size-6 shrink-0 place-items-center rounded-full bg-surface-hover text-[12px] font-medium text-text-primary">3</span>Pay on Buy Me a Coffee. They handle the payment, not us.</li>
          </ol>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <a href={url} {...EXT} className={`${cta} bg-accent text-on-accent`}>Buy us a coffee<ArrowUpRight size={15} strokeWidth={1.8} /></a>
          </div>
          <div className="mt-5 flex items-center gap-2 rounded-xl border border-border bg-bg p-2 pl-3">
            <code className="min-w-0 flex-1 truncate font-mono text-[12.5px] text-text-secondary">{url}</code>
            <CopyButton text={url} label="Copy link" />
          </div>
        </div>

        <div className={`${card} flex flex-col items-center text-center`}>
          <a href={url} {...EXT} aria-label="Open our Buy Me a Coffee page" className="press block rounded-2xl bg-white p-3 outline-none focus-visible:ring-2 focus-visible:ring-signal">
            {/* The official Buy Me a Coffee QR code, unchanged apart from being resized. White tile so it scans in dark mode too. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/support/buymeacoffee-qr.png" alt="QR code that opens the NexxBuild page on Buy Me a Coffee" width={900} height={900} className="size-[220px] sm:size-[260px]" loading="lazy" decoding="async" />
          </a>
          <p className="mt-4 text-[13px] leading-relaxed text-text-muted">Scan with your phone camera to open our Buy Me a Coffee page.</p>
        </div>
      </section>

      {/* Memberships */}
      <section aria-labelledby="members" className={`${card} mb-6`}>
        <p className="mono-label flex items-center gap-2"><Repeat size={14} strokeWidth={1.6} />Memberships</p>
        <h2 id="members" className="mt-2 text-[22px] font-semibold tracking-[-0.02em]">Become a recurring supporter</h2>
        <p className="mt-2 max-w-[62ch] text-[14.5px] leading-relaxed text-text-secondary">A small monthly membership gives us steady support to plan ahead. Billing is handled by Buy Me a Coffee, and you can cancel there at any time.</p>
        {membershipUrl ? (
          <a href={membershipUrl} {...EXT} className={`${cta} mt-5 bg-accent text-on-accent`}>Join a membership<ArrowUpRight size={15} strokeWidth={1.8} /></a>
        ) : (
          <div className="mt-5 rounded-xl border border-dashed border-border p-5 text-[14px] text-text-muted"><b className="font-medium text-text-secondary">Coming soon.</b> We have not opened memberships yet. When we do, the real options will be listed here.</div>
        )}
      </section>

      {/* Shop */}
      <section aria-labelledby="shop" className={`${card} mb-10`}>
        <p className="mono-label flex items-center gap-2"><Store size={14} strokeWidth={1.6} />Shop</p>
        <h2 id="shop" className="mt-2 text-[22px] font-semibold tracking-[-0.02em]">Discover and buy what we make</h2>
        <p className="mt-2 max-w-[62ch] text-[14.5px] leading-relaxed text-text-secondary">Digital products from NexxBuild will be sold through the Buy Me a Coffee shop, so checkout stays on their secure site.</p>
        {shopUrl ? (
          <a href={shopUrl} {...EXT} className={`${cta} mt-5 bg-accent text-on-accent`}>Visit the shop<ArrowUpRight size={15} strokeWidth={1.8} /></a>
        ) : (
          <div className="mt-5 rounded-xl border border-dashed border-border p-5 text-[14px] text-text-muted"><b className="font-medium text-text-secondary">Coming soon.</b> There are no products yet. You can follow us on <a href={url} {...EXT} className="text-text-secondary underline underline-offset-2 hover-fine:text-text-primary">Buy Me a Coffee</a> to hear when the shop opens.</div>
        )}
      </section>

      {/* Impact */}
      <section aria-labelledby="impact" className="mb-10">
        <h2 id="impact" className="mb-4 text-[18px] font-semibold tracking-[-0.02em]">What your support pays for</h2>
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {IMPACT.map((i) => <li key={i.k} className={card}><p className="mono-label">{i.k}</p><p className="mt-2 text-[14px] leading-relaxed text-text-secondary">{i.v}</p></li>)}
        </ul>
      </section>

      {/* FAQ */}
      <section aria-labelledby="faq" className="mb-10 max-w-[760px]">
        <h2 id="faq" className="mb-4 text-[18px] font-semibold tracking-[-0.02em]">Questions</h2>
        <div className="divide-y divide-border rounded-2xl border border-border bg-surface">
          {FAQ.map((f) => (
            <details key={f.q} className="group px-5 py-4">
              <summary className="flex min-h-8 cursor-pointer list-none items-center justify-between gap-4 text-[15px] font-medium outline-none focus-visible:ring-2 focus-visible:ring-signal">{f.q}<span aria-hidden className="text-text-muted transition-transform duration-200 group-open:rotate-45">+</span></summary>
              <p className="mt-2 text-[14px] leading-relaxed text-text-secondary">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-surface p-6 text-center sm:p-10">
        <h2 className="text-[22px] font-semibold tracking-[-0.02em]">Keep the library free for everyone.</h2>
        <p className="mx-auto mt-2 max-w-[52ch] text-[14.5px] leading-relaxed text-text-secondary">Every coffee helps us keep curating components that make products look and feel designed.</p>
        <a href={url} {...EXT} className={`${cta} mt-6 bg-accent text-on-accent`}><Coffee size={17} strokeWidth={1.8} />Support NexxBuild<ArrowUpRight size={15} strokeWidth={1.8} /></a>
      </section>
    </>
  );
}
