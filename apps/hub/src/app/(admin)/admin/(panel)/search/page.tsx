import Link from 'next/link';
import { requireAdmin } from '@/lib/auth';
import { gscQuery, gscStatus, rangeDates, type GscDimension, type GscRow } from '@/lib/integrations';
import { AreaChart, BarList, RangePicker } from '@/components/admin/Charts';
import { Card, Empty, PageHead, Stat } from '@/components/admin/ui';

export const metadata = { title: 'Search Performance' };

const n = (v: number) => Math.round(v).toLocaleString('en-GB');
const safe = async (dim: GscDimension[], d: { startDate: string; endDate: string }, limit: number): Promise<{ rows: GscRow[]; error?: string }> => {
  try { return { rows: await gscQuery({ startDate: d.startDate, endDate: d.endDate, dimensions: dim, rowLimit: limit }) }; } catch (e) { return { rows: [], error: (e as Error).message }; }
};

export default async function Search({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  await requireAdmin();
  const d = rangeDates((await searchParams).range ?? '28d');
  const gsc = gscStatus();
  const src = `Source: Google Search Console, ${d.startDate} to ${d.endDate} (the last ${d.days} days, ending two days ago because Google reports with a delay).`;

  if (!gsc.connected) {
    return (<>
      <PageHead title="Search Performance" lead="Clicks, impressions, CTR and position from Google Search Console." />
      <Empty title="Search Console is not connected" text={`Nothing is shown until real data is connected. Missing: ${gsc.missing.join(', ')}. The steps are in docs/admin-setup.md.`} href="/admin/integrations" cta="See what is needed" />
    </>);
  }

  const [total, byDate, queries, pages, countries, devices] = await Promise.all([safe([], d, 1), safe(['date'], d, 100), safe(['query'], d, 15), safe(['page'], d, 15), safe(['country'], d, 10), safe(['device'], d, 5)]);
  const t = total.rows[0];
  const err = [total, byDate, queries, pages].find((r) => r.error)?.error;
  const exp = (type: string) => <Link href={`/api/admin/export?type=${type}&range=${d.key}`} className="text-[13px] text-text-muted hover:text-text-primary">Export CSV</Link>;

  return (
    <>
      <PageHead title="Search Performance" lead="How the site shows up in Google search, straight from Search Console." actions={<RangePicker base="/admin/search" current={d.key} />} />
      {err && <p role="alert" className="mb-4 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-[13px]">Search Console answered with an error: {err}. Check the service account has access to the property.</p>}
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <Stat label="Clicks" value={t ? n(t.clicks) : null} source={src} />
        <Stat label="Impressions" value={t ? n(t.impressions) : null} source={src} />
        <Stat label="Average CTR" value={t ? (t.ctr * 100).toFixed(1) + '%' : null} source={src} />
        <Stat label="Average position" value={t ? t.position.toFixed(1) : null} source={src} />
      </div>
      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card title="Clicks per day" source={src} action={exp('dates')}><AreaChart label="Clicks per day" points={byDate.rows.map((r) => ({ x: r.keys[0]!, y: r.clicks }))} /></Card>
        <Card title="Impressions per day" source={src}><AreaChart label="Impressions per day" points={byDate.rows.map((r) => ({ x: r.keys[0]!, y: r.impressions }))} /></Card>
        <Card title="Top queries" source={src} action={exp('queries')}><BarList rows={queries.rows.map((r) => ({ label: r.keys[0]!, value: r.clicks, sub: `${n(r.impressions)} impr · pos ${r.position.toFixed(1)}` }))} /></Card>
        <Card title="Top landing pages" source={src} action={exp('pages')}><BarList rows={pages.rows.map((r) => ({ label: r.keys[0]!.replace(/^https?:\/\/[^/]+/, '') || '/', value: r.clicks, sub: `${(r.ctr * 100).toFixed(1)}% CTR` }))} /></Card>
        <Card title="Countries" source={src} action={exp('countries')}><BarList rows={countries.rows.map((r) => ({ label: r.keys[0]!.toUpperCase(), value: r.clicks, sub: `${n(r.impressions)} impr` }))} /></Card>
        <Card title="Devices" source={src} action={exp('devices')}><BarList rows={devices.rows.map((r) => ({ label: r.keys[0]!.toLowerCase(), value: r.clicks, sub: `${n(r.impressions)} impr` }))} /></Card>
      </div>
    </>
  );
}
