import type { Metadata } from 'next';
import { ShieldCheck, TrendingUp, Link2 } from 'lucide-react';
import { FeatureSiteForm } from '@/components/FeatureSiteForm';
import { NoSitesYet, SiteCard } from '@/components/SiteCard';
import { PageHeader } from '@/components/PageHeader';
import { publicSite } from '@/lib/showcase';
import { listSites } from '@/lib/store';
import { pageMeta } from '@/lib/seo';

export const metadata: Metadata = pageMeta({
  title: 'Feature a website',
  description: 'Using our components on your site? Show us, and you might get free traffic from us. Approved sites are featured on this page.',
  path: '/feature',
});
// New approvals must show at once, so this page is built when it is asked for.
export const dynamic = 'force-dynamic';

const WHY = [
  { icon: TrendingUp, title: 'Free traffic', text: 'Approved sites are shown to everyone who browses our components.' },
  { icon: ShieldCheck, title: 'Checked by us', text: 'We review every site before it appears, so the list stays clean.' },
  { icon: Link2, title: 'Just a link', text: 'Add your link and we bring in your site name, picture and description.' },
];

export default function FeaturePage() {
  const sites = listSites('approved').slice(0, 40).map(publicSite);
  return (
    <>
      <PageHeader title="Feature a website" lead="Using our components? Show us and get free traffic from us." />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <FeatureSiteForm />
        <ul className="grid gap-3" aria-label="Why feature your website">
          {WHY.map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex gap-4 rounded-2xl border border-border bg-surface p-5">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-surface-hover"><Icon size={18} strokeWidth={1.7} /></span>
              <div className="min-w-0">
                <p className="text-[14px] font-medium">{title}</p>
                <p className="mt-1 text-[13px] leading-relaxed text-text-secondary">{text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <section aria-labelledby="all-sites" className="mt-8 rounded-2xl border border-dashed border-border p-4 sm:p-6">
        <h2 id="all-sites" className="mb-4 text-[16px] font-semibold tracking-[-0.01em]">View all sites using our components</h2>
        {sites.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {sites.map((s) => <SiteCard key={s.id} site={s} />)}
          </div>
        ) : <NoSitesYet />}
      </section>
    </>
  );
}
