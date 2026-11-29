import type { Metadata } from 'next';
import { PageHeader } from '@/components/PageHeader';
import { pageMeta } from '@/lib/seo';
import { site } from '@/site.config';

export const metadata: Metadata = pageMeta({ title: 'Privacy', description: `What ${site.name} collects, why, who can see it and how long it is kept. In short: almost nothing, and only what the contact form and the admin sign-in need.`, path: '/privacy' });

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="mb-8"><h2 className="mb-2 text-[17px] font-semibold tracking-[-0.02em]">{title}</h2><div className="space-y-2 text-[14px] leading-relaxed text-text-secondary">{children}</div></section>
);

export default function Privacy() {
  return (
    <>
      <PageHeader title="Privacy" lead={`${site.name} is a free library. It collects as little as it can. This page says what, why, and for how long.`} />
      <div className="max-w-[72ch]">
        <Section title="Browsing the library">
          <p>You do not need an account. Your saved components and collections are kept in your own browser (local storage) and are never sent to the server. Your light or dark choice is kept in a cookie called <code className="font-mono text-[13px]">theme</code> so the page can load in the right colours.</p>
          <p>The site is hosted on Vercel, which, like any host, receives your IP address and browser details when you load a page, in its standard server logs.</p>
        </Section>
        <Section title="The contact form">
          <p>If you send a message we receive the name, e-mail address, subject and message you type, the time you sent it, and a one-way scrambled form of your IP address that we use only to spot abuse (it cannot be turned back into your address).</p>
          <p>Messages go to a private inbox that only the site&rsquo;s administrators can open. If e-mail notifications are switched on, the message is also e-mailed to the owner through Resend, which therefore handles it for that purpose. We use your address only to reply to you. Messages are kept until an administrator deletes them. To have yours deleted, ask through GitHub or the contact page.</p>
        </Section>
        <Section title="Visitor statistics">
          <p>When statistics are switched on they come from Plausible, which does not use cookies and does not collect personal data or follow you across sites. It counts visits, pages, countries, devices and where visitors came from, in aggregate. Search statistics come from Google Search Console and describe searches, not people.</p>
        </Section>
        <Section title="Administrators">
          <p>Administrators sign in with a one-time code sent to their registered e-mail address. A sign-in sets a cookie that lasts at most eight hours and is used for nothing else. Visitors never see or receive it.</p>
        </Section>
        <Section title="What we do not do">
          <p>We do not sell or share your information, show ads, or build profiles. Questions or deletion requests: use the contact page.</p>
        </Section>
      </div>
    </>
  );
}
