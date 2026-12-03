import Link from 'next/link';
import { requireAdmin } from '@/lib/auth';
import { gscQuery, gscStatus, rangeDates, type GscDimension, type GscRow } from '@/lib/integrations';
import { loadSearchSeries, searchArea, searchKpi } from '@/lib/admin-traffic';
import { LineChart } from '@/components/admin/viz/LineChart';
import { RankedList } from '@/components/admin/viz/RankedList';
import { DemoBanner, Empty, PageHead, Panel, Stat } from '@/components/admin/ui';

export const metadata = { title: 'Search Performance' };

const n = (v: number) => Math.round(v).toLocaleString('en-GB');
const delta = (cur: number, prev: number) => (prev > 0 ? `${cur >= prev ? '+' : ''}${(((cur - prev) / prev) * 100).toFixed(0)}% vs the 28 days before` : undefined);
const safe = async (dim: GscDimension[], d: { startDate: string; endDate: string }, limit: number): Promise<{ rows: GscRow[]; error?: string }> => {
  try { return { rows: await gscQuery({ startDate: d.startDate, endDate: d.endDate, dimensions: dim, rowLimit: limit }) }; } catch (e) { return { rows: [], error: (e as Error).message }; }
};

export default async function Search() {
  await requireAdmin();
  const d = rangeDates('28d');
  const gsc = gscStatus();
  const src = `Source: Google Search Console, ${d.startDate} to ${d.endDate}.`;

  if (!gsc.connected) {
    return (<>
      <PageHead title="Search Performance" lead="Clicks, impressions, CTR and position from Google Search Console." />
      <Empty title="Search Console is not connected" text={`Nothing is shown until real data is connected. Missing: ${gsc.missing.join(', ')}. The steps are in docs/admin-setup.md.`} href="/admin/integrations" cta="See what is needed" />
    </>);
  }

  const [series, queries, pages, countries, devices] = await Promise.all([loadSearchSeries(), safe(['query'], d, 50), safe(['page'], d, 50), safe(['country'], d, 50), safe(['device'], d, 5)]);
  const days = series?.days ?? [];
  const err = series?.error ?? [queries, pages].find((r) => r.error)?.error;
  const exp = (type: string) => <Link href={`/api/admin/export?type=${type}&range=${d.key}`} className="text-[12px] text-text-muted hover:text-text-primary">Export CSV</Link>;
  const clicks = searchKpi(days, (x) => x.clicks), impressions = searchKpi(days, (x) => x.impressions);
  const ctr = searchKpi(days.filter((x) => x.impressions > 0), (x) => x.ctr * 100, 'avg'), position = searchKpi(days.filter((x) => x.position > 0), (x) => x.position, 'avg');

  return (
    <>
      <DemoBanner />
      <PageHead title="Search Performance" lead="How the site shows up in Google search." />
      {err && <p role="alert" className="mb-3 rounded-xl border border-border bg-surface px-4 py-2.5 text-[13px]">Search Console answered with an error: {err}. Check the service account has access to the property.</p>}

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Stat label="Clicks" value={n(clicks.value)} hint={delta(clicks.value, clicks.previous)} source={src} />
        <Stat label="Impressions" value={n(impressions.value)} hint={delta(impressions.value, impressions.previous)} source={src} />
        <Stat label="Average CTR" value={ctr.value.toFixed(1) + '%'} source={src} />
        <Stat label="Average position" value={position.value.toFixed(1)} hint="Lower is better" source={src} />
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-3">
        <Panel flush title="Clicks" source={src} action={exp('dates')} className="lg:col-span-2"><LineChart ranges={searchArea(days, (x) => x.clicks)} unit="clicks" defaultRange="28D" /></Panel>
        <Panel title="Top queries" source={src} action={exp('queries')}><RankedList rows={queries.rows.map((r) => ({ label: r.keys[0]!, value: r.clicks, sub: `pos ${r.position.toFixed(1)}` }))} empty="No queries in this range." /></Panel>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-3">
        <Panel title="Landing pages" source={src} action={exp('pages')}><RankedList rows={pages.rows.map((r) => ({ label: r.keys[0]!.replace(/^https?:\/\/[^/]+/, '') || '/', value: r.clicks, sub: `${(r.ctr * 100).toFixed(1)}% CTR` }))} empty="No pages in this range." /></Panel>
        <Panel title="Countries" source={src} action={exp('countries')}><RankedList rows={countries.rows.map((r) => ({ label: r.keys[0]!, value: r.clicks, sub: `${n(r.impressions)} impr` }))} kind="country" empty="No countries in this range." /></Panel>
        <Panel title="Devices" source={src} action={exp('devices')}><RankedList rows={devices.rows.map((r) => ({ label: r.keys[0]!.charAt(0) + r.keys[0]!.slice(1).toLowerCase(), value: r.clicks }))} empty="No device data in this range." /></Panel>
      </div>
    </>
  );
}
