import { requireAdmin } from '@/lib/auth';
import { analyticsStatus, plausibleQuery, rangeDates } from '@/lib/integrations';
import { AreaChart, BarList, RangePicker } from '@/components/admin/Charts';
import { Card, Empty, PageHead, Stat } from '@/components/admin/ui';

export const metadata = { title: 'SEO Analytics' };

const n = (v: number) => Math.round(v).toLocaleString('en-GB');
type Rows = { metrics: number[]; dimensions: string[] }[];
const ask = async (o: Parameters<typeof plausibleQuery>[0]): Promise<{ rows: Rows; error?: string }> => {
  try { return { rows: (await plausibleQuery(o)).results }; } catch (e) { return { rows: [], error: (e as Error).message }; }
};

export default async function SeoAnalytics({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  await requireAdmin();
  const d = rangeDates((await searchParams).range ?? '28d');
  const status = analyticsStatus();
  const src = `Source: Plausible, ${d.startDate} to ${d.endDate}.`;

  if (!status.connected) {
    return (<>
      <PageHead title="SEO Analytics" lead="Who visits the site and where they come from." />
      <Empty title="Website analytics is not connected" text={`Nothing is shown until real data is connected. Missing: ${status.missing.join(', ')}. Plausible counts visits without cookies; the steps are in docs/admin-setup.md.`} href="/admin/integrations" cta="See what is needed" />
    </>);
  }

  const range: [string, string] = [d.startDate, d.endDate];
  const [total, series, pages, sources, devices, countries] = await Promise.all([
    ask({ metrics: ['visitors', 'visits', 'pageviews', 'bounce_rate'], range, limit: 1 }),
    ask({ metrics: ['visitors'], dimensions: ['time:day'], range, limit: 100 }),
    ask({ metrics: ['pageviews'], dimensions: ['event:page'], range, limit: 12 }),
    ask({ metrics: ['visitors'], dimensions: ['visit:source'], range, limit: 10 }),
    ask({ metrics: ['visitors'], dimensions: ['visit:device'], range, limit: 5 }),
    ask({ metrics: ['visitors'], dimensions: ['visit:country_name'], range, limit: 10 }),
  ]);
  const t = total.rows[0]?.metrics;
  const err = [total, series].find((r) => r.error)?.error;
  const list = (r: { rows: Rows }) => r.rows.map((x) => ({ label: x.dimensions[0] || '(none)', value: x.metrics[0]! }));

  return (
    <>
      <PageHead title="SEO Analytics" lead="Visitors, page views and where they come from. Organic search appears under sources." actions={<RangePicker base="/admin/seo" current={d.key} />} />
      {err && <p role="alert" className="mb-4 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-[13px]">Plausible answered with an error: {err}.</p>}
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <Stat label="Visitors" value={t ? n(t[0]!) : null} source={src} />
        <Stat label="Sessions" value={t ? n(t[1]!) : null} source={src} />
        <Stat label="Page views" value={t ? n(t[2]!) : null} source={src} />
        <Stat label="Bounce rate" value={t ? Math.round(t[3]!) + '%' : null} source={src} />
      </div>
      <div className="mt-4"><Card title="Visitors per day" source={src}><AreaChart label="Visitors per day" points={series.rows.map((r) => ({ x: r.dimensions[0]!.slice(0, 10), y: r.metrics[0]! }))} /></Card></div>
      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card title="Top pages" source={src}><BarList rows={list(pages)} /></Card>
        <Card title="Traffic sources" source={src}><BarList rows={list(sources)} /></Card>
        <Card title="Devices" source={src}><BarList rows={list(devices)} /></Card>
        <Card title="Countries" source={src}><BarList rows={list(countries)} /></Card>
      </div>
    </>
  );
}
