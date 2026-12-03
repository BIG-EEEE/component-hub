import Link from 'next/link';
import { headers } from 'next/headers';
import { requireAdmin } from '@/lib/auth';
import { getChecks, resolveOrigin } from '@/lib/health';
import { analyticsStatus, gscQuery, gscStatus, plausibleQuery, rangeDates, type GscRow } from '@/lib/integrations';
import { mailStatus } from '@/lib/email';
import { ClearHealthButton } from '@/components/admin/Actions';
import { listMessages, messageCounts, readAudit, readHealth, storage } from '@/lib/store';
import type { Audit } from '@/lib/audit';
import { Card, DemoBanner, Empty, PageHead, Panel, StateBadge, Stat, when } from '@/components/admin/ui';
import { BarChart } from '@/components/admin/viz/BarChart';
import { SeoGauge } from '@/components/admin/viz/SeoGauge';
import { groupedData, loadTraffic } from '@/lib/admin-traffic';
import { site } from '@/site.config';

const n = (v: number) => Math.round(v).toLocaleString('en-GB');

export default async function Overview() {
  await requireAdmin();
  const origin = resolveOrigin((await headers()).get('host'), site.url);
  const { checks, at } = await getChecks(origin);
  const gsc = gscStatus(), analytics = analyticsStatus(), mail = mailStatus(), store = storage();
  const audit = readAudit<Audit>();
  const d = rangeDates('28d');
  const range = `${d.startDate} to ${d.endDate}`;

  let search: GscRow | null = null, searchError = '';
  if (gsc.connected) { try { search = (await gscQuery({ startDate: d.startDate, endDate: d.endDate, dimensions: [], rowLimit: 1 }))[0] ?? { keys: [], clicks: 0, impressions: 0, ctr: 0, position: 0 }; } catch (e) { searchError = (e as Error).message; } }

  let traffic: { visitors: number; visits: number; pageviews: number } | null = null, trafficError = '';
  if (analytics.connected) {
    try { const r = (await plausibleQuery({ metrics: ['visitors', 'visits', 'pageviews'], range: [d.startDate, d.endDate], limit: 1 })).results[0]?.metrics ?? [0, 0, 0]; traffic = { visitors: r[0]!, visits: r[1]!, pageviews: r[2]! }; }
    catch (e) { trafficError = (e as Error).message; }
  }

  const series = analytics.connected ? await loadTraffic() : null;

  const byId = Object.fromEntries(checks.map((c) => [c.id, c]));
  const counts = messageCounts();
  const recent = listMessages({ status: 'all' }).slice(0, 5);
  const hist = readHealth();
  // An event counts as recovered once a later check of the same service passed, so an old blip is not shown as a live problem.
  const events = hist.filter((h) => h.state === 'down' || h.state === 'degraded').slice(0, 6)
    .map((e) => ({ ...e, recoveredAt: hist.filter((h) => h.id === e.id && h.state === 'operational' && h.checkedAt > e.checkedAt).at(-1)?.checkedAt }));
  const open = events.filter((e) => !e.recoveredAt).length;
  const searchSrc = `Source: Google Search Console, ${range}`;
  const trafficSrc = `Source: Plausible, ${range}`;

  return (
    <>
      <PageHead title="Overview" lead={`How ${site.name} is doing in search, who is visiting, and whether everything is up. Every figure names its source and its dates.`} />

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <Stat label="Search clicks" value={search ? n(search.clicks) : null} source={gsc.connected ? (searchError ? 'Search Console: ' + searchError : searchSrc) : 'Search Console is not connected'} />
        <Stat label="Search impressions" value={search ? n(search.impressions) : null} source={gsc.connected ? searchSrc : 'Search Console is not connected'} />
        <Stat label="Average CTR" value={search ? (search.ctr * 100).toFixed(1) + '%' : null} source={gsc.connected ? searchSrc : 'Search Console is not connected'} />
        <Stat label="Average position" value={search ? search.position.toFixed(1) : null} source={gsc.connected ? searchSrc : 'Search Console is not connected'} />
      </div>
      {!gsc.connected && <div className="mt-4"><Empty title="Search performance is not connected" text="Connect Google Search Console to see clicks, impressions, CTR, average position and the queries that bring people here. Nothing is shown until real data is connected." href="/admin/integrations" cta="Set up Search Console" /></div>}

      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Stat label="Visitors" value={traffic ? n(traffic.visitors) : null} source={analytics.connected ? (trafficError ? 'Plausible: ' + trafficError : trafficSrc) : 'Analytics is not connected'} />
        <Stat label="Sessions" value={traffic ? n(traffic.visits) : null} source={analytics.connected ? trafficSrc : 'Analytics is not connected'} />
        <Stat label="Page views" value={traffic ? n(traffic.pageviews) : null} source={analytics.connected ? trafficSrc : 'Analytics is not connected'} />
      </div>
      {!analytics.connected && <div className="mt-4"><Empty title="Website analytics is not connected" text="Connect Plausible to count visitors, sessions and page views without cookies." href="/admin/integrations" cta="Set up analytics" /></div>}
      {series && <div className="mt-4"><Panel flush title="Traffic" source="Source: Plausible. Last 7 days by day; longer ranges by week." className="h-[320px]"><BarChart ranges={groupedData(series.days)} series={[{ name: 'Visitors', color: 'var(--viz-1)' }, { name: 'Sessions', color: 'var(--viz-2)' }, { name: 'Page views', color: 'var(--viz-3)' }]} defaultRange="28D" /></Panel></div>}

      <div className="mt-8 grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Card title="Technical health" source={`Checked ${when(new Date(at).toISOString())}, from this server. Sitemap, robots.txt and the endpoints are measured now; the score comes from the last audit.`}
          action={<Link href="/admin/health" className="text-[13px] text-text-muted hover:text-text-primary">Open site health</Link>}>
          <ul className="divide-y divide-border">
            {[
              ['Sitemap', byId.sitemap?.state ?? 'unchecked', byId.sitemap?.detail],
              ['robots.txt', byId.robots?.state ?? 'unchecked', byId.robots?.detail],
              ['Website', byId.app?.state ?? 'unchecked', byId.app?.detail],
              ['MCP server', byId.mcp?.state ?? 'unchecked', byId.mcp?.detail],
              ['Message storage', byId.storage?.state ?? 'unchecked', byId.storage?.detail],
              ['Search Console', gsc.connected ? (byId.gsc?.state ?? 'unchecked') : 'unconfigured', gsc.connected ? byId.gsc?.detail : 'Not connected.'],
              ['Analytics', analytics.connected ? (byId.analytics?.state ?? 'unchecked') : 'unconfigured', analytics.connected ? byId.analytics?.detail : 'Not connected.'],
            ].map(([label, state, detail]) => (
              <li key={label} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2.5">
                <span className="text-[14px]">{label}</span>
                <span className="flex min-w-0 items-center gap-3"><span className="hidden truncate text-[12px] text-text-muted sm:block">{detail}</span><StateBadge state={state as string} /></span>
              </li>
            ))}
          </ul>
        </Card>

        <Card title="SEO health" action={<Link href="/admin/technical" className="text-[13px] text-text-muted hover:text-text-primary">Open audit</Link>}
          source={audit ? `From ${audit.pages} pages and ${audit.linksChecked} links crawled ${when(audit.ranAt)}. Score = 100 minus 6 per high, 3 per medium, 1 per low finding.` : 'No audit has been run yet.'}>
          {audit ? (
            <div className="min-h-[320px]"><SeoGauge score={audit.score} high={audit.counts.high} medium={audit.counts.medium} low={audit.counts.low} /></div>
          ) : <Empty title="Not audited yet" text="Run the technical audit to get a score based on real checks of your pages." href="/admin/technical" cta="Run the audit" />}
        </Card>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card title="Recent messages" source={`${counts.unread} unread, ${counts.total} in total. Storage: ${store.durable ? 'persistent' : 'not persistent'}.`} action={<Link href="/admin/messages" className="text-[13px] text-text-muted hover:text-text-primary">All messages</Link>}>
          {recent.length === 0 ? <p className="text-[13px] text-text-muted">No messages yet.{!mail.contactNotifications && ' E-mail notifications are off, so new messages appear here only.'}</p> : (
            <ul className="divide-y divide-border">
              {recent.map((m) => (
                <li key={m.id}><Link href={`/admin/messages?open=${m.id}`} className="flex items-center justify-between gap-3 py-2.5 text-[14px] hover:text-text-primary">
                  <span className="min-w-0"><span className="block truncate font-medium">{m.subject}</span><span className="block truncate text-[12px] text-text-muted">{m.name} · {when(m.createdAt)}</span></span>
                  {m.status === 'unread' && <span className="size-2 shrink-0 rounded-full bg-red-500" aria-label="Unread" />}
                </Link></li>
              ))}
            </ul>
          )}
        </Card>
        <Card title="Recent health events" action={events.length > 0 ? <ClearHealthButton /> : undefined} source="Checks that found a problem, newest first. A problem that a later check found fixed is marked Recovered. This list is kept only as long as the storage allows.">
          {events.length === 0 ? <p className="text-[13px] text-text-muted">No problems recorded.</p> : (
            <>
              {open === 0 && <p className="mb-2 text-[13px] text-emerald-600 dark:text-emerald-400">Everything is working now. These problems have all recovered.</p>}
              <ul className="divide-y divide-border">{events.map((e, i) => (
                <li key={i} className="flex items-center justify-between gap-3 py-2.5 text-[14px]">
                  <span className={e.recoveredAt ? 'text-text-secondary' : ''}>{e.label}</span>
                  <span className="flex items-center gap-3"><span className="text-[12px] text-text-muted">{when(e.checkedAt)}</span>
                    {e.recoveredAt ? <span className="text-[12px] text-emerald-600 dark:text-emerald-400">Recovered {when(e.recoveredAt)}</span> : <StateBadge state={e.state} />}</span>
                </li>))}</ul>
            </>
          )}
        </Card>
      </div>
    </>
  );
}
