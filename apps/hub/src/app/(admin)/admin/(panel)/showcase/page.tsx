import Link from 'next/link';
import { catalog } from '@hub/registry';
import { requireAdmin } from '@/lib/auth';
import { listSites, siteCounts, type SiteStatus } from '@/lib/store';
import { AddSiteForm, SiteActions, SiteComponents } from '@/components/admin/ShowcaseAdmin';
import { Card, Empty, PageHead, when } from '@/components/admin/ui';
import { cn } from '@/lib/cn';

export const metadata = { title: 'Featured sites' };

const TABS: { key: SiteStatus | 'all'; label: string }[] = [{ key: 'pending', label: 'Waiting' }, { key: 'approved', label: 'Approved' }, { key: 'rejected', label: 'Rejected' }, { key: 'all', label: 'All' }];
const title = new Map(catalog.map((c) => [c.slug, c.title]));

export default async function FeaturedSites({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireAdmin();
  const s = (await searchParams).status;
  const status = (TABS.some((t) => t.key === s) ? s : 'pending') as SiteStatus | 'all';
  const sites = listSites(status);
  const counts = siteCounts();
  const options = catalog.map((c) => ({ slug: c.slug, title: c.title })).sort((a, b) => a.title.localeCompare(b.title));
  const count = (k: string) => (k === 'pending' ? counts.pending : k === 'approved' ? counts.approved : k === 'rejected' ? counts.rejected : counts.pending + counts.approved + counts.rejected);

  return (
    <>
      <PageHead title="Featured sites" lead="Websites people say use our components. Nothing shows on the public site until you approve it. Each one was read live for its name, picture and description." />

      <Card title="Add a site yourself" source="It is read like any other and approved straight away. Only real domains and vercel.app addresses are accepted.">
        <AddSiteForm options={options} />
      </Card>

      <div role="tablist" aria-label="Status" className="mb-3 mt-6 flex flex-wrap gap-1.5">
        {TABS.map((t) => (
          <Link key={t.key} role="tab" aria-selected={status === t.key} href={t.key === 'pending' ? '/admin/showcase' : '/admin/showcase?status=' + t.key} className={cn('inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[13px]', status === t.key ? 'border-text-primary bg-text-primary text-surface' : 'border-border text-text-secondary hover-fine:bg-surface-hover')}>
            {t.label}<span className="tnum opacity-70">{count(t.key)}</span>
          </Link>
        ))}
      </div>

      {sites.length === 0 ? (
        <Empty title={status === 'pending' ? 'Nothing is waiting' : 'No sites here'} text={status === 'pending' ? 'When someone sends a site from the Feature your website page it appears here for you to approve.' : 'Nothing with this status yet.'} />
      ) : (
        <ul className="space-y-3">
          {sites.map((x) => (
            <li key={x.id} className="rounded-2xl border border-border bg-surface p-4">
              <div className="flex flex-col gap-4 sm:flex-row">
                <div className="grid aspect-[1.91/1] w-full shrink-0 place-items-center overflow-hidden rounded-xl bg-stage sm:w-[200px]">
                  {x.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={'/api/admin/showcase/img/' + x.image} alt="" className="size-full object-cover" />
                  ) : x.icon ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={'/api/admin/showcase/img/' + x.icon} alt="" className="size-10 object-contain" />
                  ) : <span className="text-[24px] font-semibold text-text-muted">{x.name.slice(0, 1).toUpperCase()}</span>}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-[15px] font-medium">{x.name}</p>
                    <span className={cn('rounded-full px-2 py-0.5 text-[11.5px]', x.status === 'approved' ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400' : x.status === 'rejected' ? 'bg-red-500/15 text-red-600 dark:text-red-400' : 'bg-amber-500/15 text-amber-700 dark:text-amber-400')}>{x.status === 'pending' ? 'waiting' : x.status}</span>
                    <span className="rounded-full bg-surface-hover px-2 py-0.5 text-[11.5px] text-text-muted">{x.source === 'admin' ? 'added by you' : 'sent by a visitor'}</span>
                  </div>
                  <a href={x.url} target="_blank" rel="noopener noreferrer" className="mt-0.5 block truncate text-[13px] text-text-secondary underline underline-offset-4 hover:text-text-primary">{x.url}</a>
                  {x.description && <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-text-secondary">{x.description}</p>}
                  <p className="mt-1.5 text-[12px] text-text-muted">
                    Sent {when(x.createdAt)}
                  </p>
                  <div className="mt-3 space-y-2.5">
                    <div><p className="mb-1 text-[12px] text-text-muted">Components used (the card shows the first two)</p><SiteComponents id={x.id} options={options} initial={x.components} /></div>
                    <SiteActions id={x.id} status={x.status} />
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
