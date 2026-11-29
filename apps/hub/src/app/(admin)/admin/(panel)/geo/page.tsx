import { requireAdmin } from '@/lib/auth';
import { AI_REFERRERS, ENGINES, TEST_PROMPTS, aiSourceOf, trainingPolicy } from '@/lib/geo';
import type { GeoAudit, GeoState } from '@/lib/geo-audit';
import { analyticsStatus, gscStatus, plausibleQuery, rangeDates } from '@/lib/integrations';
import { listGeoLog, readGeoAudit } from '@/lib/store';
import { RunButton } from '@/components/admin/Actions';
import { AreaChart, BarList, RangePicker } from '@/components/admin/Charts';
import { GeoLog } from '@/components/admin/GeoLog';
import { Card, Empty, PageHead, Stat, when } from '@/components/admin/ui';
import { cn } from '@/lib/cn';

export const metadata = { title: 'AI Search & GEO' };

const STATE: Record<GeoState, string> = { pass: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400', warn: 'bg-amber-500/15 text-amber-700 dark:text-amber-400', fail: 'bg-red-500/15 text-red-600 dark:text-red-400' };
const n = (v: number) => Math.round(v).toLocaleString('en-GB');
type Rows = { metrics: number[]; dimensions: string[] }[];
const ask = async (o: Parameters<typeof plausibleQuery>[0]): Promise<{ rows: Rows; error?: string }> => {
  try { return { rows: (await plausibleQuery(o)).results }; } catch (e) { return { rows: [], error: (e as Error).message }; }
};

export default async function GeoPage({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  await requireAdmin();
  const audit = readGeoAudit<GeoAudit>();
  const d = rangeDates((await searchParams).range ?? '28d');
  const an = analyticsStatus(), gsc = gscStatus();
  const log = listGeoLog();

  // Real AI referrals, only if analytics is connected. A referrer is a hint: many AI apps send none, so this is a floor, not a total.
  let sources: Rows = [], landing: Rows = [], daily: Rows = [], err: string | undefined;
  if (an.connected) {
    const range: [string, string] = [d.startDate, d.endDate];
    const [a, b, c] = await Promise.all([
      ask({ metrics: ['visitors'], dimensions: ['visit:source'], range, limit: 200 }),
      ask({ metrics: ['visitors'], dimensions: ['visit:source', 'visit:entry_page'], range, limit: 300 }),
      ask({ metrics: ['visitors'], dimensions: ['time:day', 'visit:source'], range, limit: 1000 }),
    ]);
    err = [a, b, c].find((r) => r.error)?.error;
    sources = a.rows.filter((r) => aiSourceOf(r.dimensions[0] ?? ''));
    landing = b.rows.filter((r) => aiSourceOf(r.dimensions[0] ?? ''));
    daily = c.rows.filter((r) => aiSourceOf(r.dimensions[1] ?? ''));
  }
  const byDay = new Map<string, number>();
  daily.forEach((r) => byDay.set(r.dimensions[0]!.slice(0, 10), (byDay.get(r.dimensions[0]!.slice(0, 10)) ?? 0) + r.metrics[0]!));
  const total = sources.reduce((a, r) => a + r.metrics[0]!, 0);
  const bySource = new Map<string, number>();
  sources.forEach((r) => { const k = aiSourceOf(r.dimensions[0]!)!; bySource.set(k, (bySource.get(k) ?? 0) + r.metrics[0]!); });
  const byPage = new Map<string, number>();
  landing.forEach((r) => byPage.set(r.dimensions[1]!, (byPage.get(r.dimensions[1]!) ?? 0) + r.metrics[0]!));
  const top = (m: Map<string, number>) => [...m].sort((x, y) => y[1] - x[1]).slice(0, 10).map(([label, value]) => ({ label, value }));
  const src = `Source: Plausible, ${d.startDate} to ${d.endDate}, visits whose referrer is a known AI assistant.`;
  const counts = audit ? { pass: audit.checks.filter((c) => c.state === 'pass').length, warn: audit.checks.filter((c) => c.state === 'warn').length, fail: audit.checks.filter((c) => c.state === 'fail').length } : null;

  return (
    <>
      <PageHead title="AI Search & GEO" lead="Whether AI search engines and assistants can find and understand this site, and the real visits that came from them. Four kinds of evidence, kept apart." />

      <h2 className="mb-1 text-[16px] font-semibold tracking-[-0.01em]">1. Technical GEO audit</h2>
      <p className="mb-4 text-[13px] text-text-muted">Checks this site's own pages and files. It measures readiness. It does not tell you whether any AI engine mentions you.</p>
      <div className="mb-4 flex justify-end"><RunButton url="/api/admin/geo" label={audit ? 'Run again' : 'Run the audit'} working="Checking…" /></div>
      {!audit ? <Empty title="No audit yet" text="Run the audit to check llms.txt, the AI crawler rules, whether component pages carry their facts in the HTML, structured data, brand consistency and documentation completeness." /> : (
        <>
          <div className="grid grid-cols-3 gap-4">
            <Stat label="Passed" value={String(counts!.pass)} source="Automated checks." />
            <Stat label="Warnings" value={String(counts!.warn)} source="Automated checks." />
            <Stat label="Failed" value={String(counts!.fail)} source="Automated checks." />
          </div>
          <p className="mt-3 text-[12px] text-text-muted">Run {when(audit.ranAt)} against {audit.origin}.</p>
          {(['Discoverability', 'Readiness'] as const).map((g) => (
            <div key={g} className="mt-4 overflow-hidden rounded-2xl border border-border">
              <p className="border-b border-border bg-surface px-4 py-3 text-[14px] font-medium">{g === 'Discoverability' ? 'AI discoverability' : 'AI search readiness'}</p>
              <ul className="divide-y divide-border">
                {audit.checks.filter((c) => c.group === g).map((c) => (
                  <li key={c.id} className="grid gap-1 bg-surface p-4 sm:grid-cols-[72px_minmax(0,1fr)] sm:gap-4">
                    <span className={cn('inline-flex h-6 w-fit items-center rounded-full px-2.5 text-[12px] font-medium capitalize', STATE[c.state])}>{c.state}</span>
                    <div className="min-w-0"><p className="text-[14px] font-medium">{c.name}</p><p className="mt-0.5 text-[13px] text-text-secondary">{c.detail}</p></div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-2">
            <Card title="Coverage" source="Counted from the catalog and the guides.">
              <ul className="space-y-3">{audit.coverage.map((c) => <li key={c.label}><div className="flex justify-between text-[13px]"><span>{c.label}</span><span className="tnum text-text-muted">{c.have} of {c.of}</span></div><div className="mt-1 h-1.5 rounded-full bg-surface-hover"><div className="h-full rounded-full bg-text-primary" style={{ width: (c.of ? (c.have / c.of) * 100 : 0) + '%' }} /></div></li>)}</ul>
            </Card>
            <Card title="Crawler policy" source={`Training crawlers are ${trainingPolicy() === 'block' ? 'blocked' : 'allowed'}. Change it with AI_TRAINING_CRAWLERS=allow|block. The reasons are in docs/geo-strategy.md.`}>
              <ul className="divide-y divide-border">
                {audit.crawlers.map((c) => (
                  <li key={c.agent} className="py-2.5">
                    <p className="flex flex-wrap items-center gap-2 text-[13px]"><span className="font-medium">{c.agent}</span><span className="text-text-muted">{c.operator}, {c.kind}</span><span className={cn('ml-auto rounded-full px-2 py-0.5 text-[11px] font-medium', c.actual === c.intended ? STATE.pass : STATE.fail)}>{c.actual}</span></p>
                    <p className="mt-0.5 text-[12px] text-text-muted">{c.purpose}</p>
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        </>
      )}

      <h2 className="mb-1 mt-10 text-[16px] font-semibold tracking-[-0.01em]">2. AI referral traffic</h2>
      <p className="mb-4 text-[13px] text-text-muted">Real visits whose referrer is one of {AI_REFERRERS.map((r) => r.label).join(', ')}. Many AI apps send no referrer, so this is a minimum.</p>
      {!an.connected ? <Empty title="Analytics is not connected" text={`There is no referral data to show, and none is invented. Missing: ${an.missing.join(', ')}.`} href="/admin/integrations" cta="Open Integrations" /> : (
        <>
          <div className="mb-4 flex justify-end"><RangePicker base="/admin/geo" current={d.key} /></div>
          {err && <p role="alert" className="mb-4 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-[13px]">Plausible answered with an error: {err}.</p>}
          <div className="grid grid-cols-2 gap-4 xl:grid-cols-4"><Stat label="AI-referred visitors" value={n(total)} source={src} /><Stat label="AI sources seen" value={String(bySource.size)} source={src} /></div>
          <div className="mt-4"><Card title="AI-referred visitors per day" source={src}><AreaChart label="AI-referred visitors per day" points={[...byDay].sort((a, b) => a[0].localeCompare(b[0])).map(([x, y]) => ({ x, y }))} /></Card></div>
          <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-2">
            <Card title="Referral sources" source={src}><BarList rows={top(bySource)} empty="No visits from AI assistants in this range." /></Card>
            <Card title="Landing pages" source={src}><BarList rows={top(byPage)} empty="No visits from AI assistants in this range." /></Card>
          </div>
        </>
      )}

      <h2 className="mb-1 mt-10 text-[16px] font-semibold tracking-[-0.01em]">3. Search Console performance</h2>
      <p className="mb-4 text-[13px] text-text-muted">Google Search Console covers Google Search. It does not report AI Overviews or AI Mode separately from web search.</p>
      <Empty title={gsc.connected ? 'Connected' : 'Search Console is not connected'} text={gsc.connected ? 'Open Search Performance for clicks, impressions, queries and pages.' : `Missing: ${gsc.missing.join(', ')}.`} href={gsc.connected ? '/admin/search' : '/admin/integrations'} cta={gsc.connected ? 'Open Search Performance' : 'Open Integrations'} />

      <h2 className="mb-1 mt-10 text-[16px] font-semibold tracking-[-0.01em]">4. Third-party AI visibility data</h2>
      <Empty title="No provider connected" text="No AI visibility provider is connected, so this site shows no citation counts, rankings or visibility scores. Use the manual log below for results you check yourself." />

      <h2 className="mb-1 mt-10 text-[16px] font-semibold tracking-[-0.01em]">Manual AI visibility log</h2>
      <p className="mb-4 max-w-[70ch] text-[13px] text-text-muted">Once a month, ask each engine the prompts below in a fresh session, look at the answer, and record exactly what you saw. Only results a person checked are stored.</p>
      <Card><GeoLog entries={log} engines={ENGINES} prompts={TEST_PROMPTS} /></Card>
    </>
  );
}
