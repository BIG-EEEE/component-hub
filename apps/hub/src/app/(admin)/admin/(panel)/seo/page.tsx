import { requireAdmin } from '@/lib/auth';
import { analyticsStatus } from '@/lib/integrations';
import { readAudit, readInstalls } from '@/lib/store';
import { catalog } from '@hub/registry';
import type { Audit } from '@/lib/audit';
import { areaData, kpiOf, loadTraffic } from '@/lib/admin-traffic';
import { LineChart } from '@/components/admin/viz/LineChart';
import { RankedList } from '@/components/admin/viz/RankedList';
import { DemoBanner, Empty, PageHead, Panel, Stat } from '@/components/admin/ui';

export const metadata = { title: 'SEO Analytics' };

const n = (v: number) => Math.round(v).toLocaleString('en-GB');
const delta = (cur: number, prev: number) => (prev > 0 ? `${cur >= prev ? '+' : ''}${(((cur - prev) / prev) * 100).toFixed(0)}% vs the 28 days before` : undefined);

export default async function SeoAnalytics() {
  await requireAdmin();
  const status = analyticsStatus();

  if (!status.connected) {
    return (<>
      <PageHead title="SEO Analytics" lead="Who visits the site and where they come from." />
      <Empty title="Website analytics is not connected" text={`Nothing is shown until real data is connected. Missing: ${status.missing.join(', ')}. Plausible counts visits without cookies; the steps are in docs/admin-setup.md.`} href="/admin/integrations" cta="See what is needed" />
    </>);
  }

  const t = await loadTraffic();
  if (!t) return null;
  const visitors = kpiOf(t.days, (d) => d.visitors), visits = kpiOf(t.days, (d) => d.visits), views = kpiOf(t.days, (d) => d.pageviews);
  const bounce = kpiOf(t.days.filter((d) => d.visits > 0), (d) => d.bounce, 'avg');
  const src = 'Source: Plausible, last 28 days.';
  const audit = readAudit<Audit>();
  // Installs: one anonymous tick per install through the install command, per component per day.
  const since = new Date(Date.now() - 27 * 86_400_000).toISOString().slice(0, 10);
  const names = new Map(catalog.map((c) => [c.slug, c.title]));
  const installRows = Object.entries(readInstalls()).map(([slug, days]) => ({ label: names.get(slug) ?? slug, value: Object.entries(days).filter(([d]) => d >= since).reduce((a, [, n]) => a + n, 0) })).filter((r) => r.value > 0);
  const installTotal = installRows.reduce((a, r) => a + r.value, 0);

  return (
    <>
      <DemoBanner />
      <PageHead title="SEO Analytics" lead="Visitors, page views and where they come from." />
      {t.error && <p role="alert" className="mb-3 rounded-xl border border-border bg-surface px-4 py-2.5 text-[13px]">Plausible answered with an error: {t.error}.</p>}

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Stat label="Visitors" value={n(visitors.value)} hint={delta(visitors.value, visitors.previous)} source={src} />
        <Stat label="Sessions" value={n(visits.value)} hint={delta(visits.value, visits.previous)} source={src} />
        <Stat label="Page views" value={n(views.value)} hint={delta(views.value, views.previous)} source={src} />
        <Stat label="Bounce rate" value={Math.round(bounce.value) + '%'} source={src} />
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-3">
        <Panel flush title="Visitors" source="Source: Plausible, daily." className="lg:col-span-2"><LineChart ranges={areaData(t.days, (d) => d.visitors)} unit="visitors" defaultRange="28D" color="var(--viz-1)" /></Panel>
        <Panel title="Traffic sources" source={src}><RankedList rows={t.sources} kind="source" tone="accent" empty="No visits recorded yet." /></Panel>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-3">
        <Panel title="Countries" source={src}><RankedList rows={t.countries} kind="country" tone="accent" empty="No visits recorded yet." /></Panel>
        <Panel title="Top pages" source="Source: Plausible, page views, last 28 days."><RankedList rows={t.pages} kind="text" tone="accent" empty="No page views recorded yet." /></Panel>
        <Panel title="Devices" source={src}><RankedList rows={t.devices} kind="text" tone="accent" empty="No visits recorded yet." /></Panel>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-3">
        <Panel title="Component installs" source={'Installs through the install command, last 28 days: ' + n(installTotal) + '. Counted anonymously: which component and which day, never who.'} className="lg:col-span-1"><RankedList rows={installRows} tone="accent" empty="No installs counted yet." /></Panel>
      </div>

      {audit && (
        <section className="mt-3 rounded-2xl border border-border bg-surface p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-[14px] font-medium tracking-[-0.01em]">SEO health</h2>
            <p className="text-[12px] text-text-secondary">{audit.counts.high} high, {audit.counts.medium} medium, {audit.counts.low} low findings</p>
          </div>
          <div className="mt-3 flex items-center gap-4">
            <p className="tnum text-[32px] font-semibold leading-none tracking-[-0.03em]">{audit.score}<span className="text-[14px] text-text-muted"> / 100</span></p>
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-hover" role="img" aria-label={'SEO score ' + audit.score + ' out of 100'}><div className="h-full rounded-full bg-[var(--viz-1)]" style={{ width: audit.score + '%' }} /></div>
          </div>
          <p className="mt-2 truncate text-[11px] text-text-muted">Source: last technical audit, {audit.pages} pages and {audit.linksChecked} links.</p>
        </section>
      )}
    </>
  );
}
