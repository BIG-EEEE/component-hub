import { requireAdmin } from '@/lib/auth';
import { AI_REFERRERS, ENGINES, TEST_PROMPTS, aiSourceOf, trainingPolicy } from '@/lib/geo';
import type { GeoAudit, GeoState } from '@/lib/geo-audit';
import { analyticsStatus, gscStatus, plausibleQuery } from '@/lib/integrations';
import { listGeoLog, readGeoAudit } from '@/lib/store';
import { RunButton } from '@/components/admin/Actions';
import { GeoLog } from '@/components/admin/GeoLog';
import { LineChart } from '@/components/admin/viz/LineChart';
import { SourceLogo } from '@/components/admin/viz/Logos';
import { RankedList } from '@/components/admin/viz/RankedList';
import { Card, DemoBanner, Empty, PageHead, Panel, Stat, when } from '@/components/admin/ui';
import { cn } from '@/lib/cn';

export const metadata = { title: 'AI Search & GEO' };

const STATE: Record<GeoState, string> = { pass: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400', warn: 'bg-amber-500/15 text-amber-700 dark:text-amber-400', fail: 'bg-red-500/15 text-red-600 dark:text-red-400' };
const DAY = 86_400_000;
const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
const n = (v: number) => Math.round(v).toLocaleString('en-GB');
type Rows = { metrics: number[]; dimensions: string[] }[];
const ask = async (o: Parameters<typeof plausibleQuery>[0]): Promise<{ rows: Rows; error?: string }> => {
  try { return { rows: (await plausibleQuery(o)).results }; } catch (e) { return { rows: [], error: (e as Error).message }; }
};
const KIND = { search: 'Search engines', user: 'On request', training: 'Training' } as const;

export default async function GeoPage() {
  await requireAdmin();
  const audit = readGeoAudit<GeoAudit>();
  const an = analyticsStatus(), gsc = gscStatus();
  const log = listGeoLog();

  // Real AI referrals, only if analytics is connected. A referrer is a hint: many AI apps send none, so this is a floor, not a total.
  let sources: Rows = [], landing: Rows = [], daily: Rows = [], err: string | undefined;
  const end = Date.now();
  if (an.connected) {
    const [a, b, c] = await Promise.all([
      ask({ metrics: ['visitors'], dimensions: ['visit:source'], range: [iso(end - 27 * DAY), iso(end)], limit: 200 }),
      ask({ metrics: ['visitors'], dimensions: ['visit:source', 'visit:entry_page'], range: [iso(end - 27 * DAY), iso(end)], limit: 300 }),
      ask({ metrics: ['visitors'], dimensions: ['time:day', 'visit:source'], range: [iso(end - 89 * DAY), iso(end)], limit: 3000 }),
    ]);
    err = [a, b, c].find((r) => r.error)?.error;
    sources = a.rows.filter((r) => aiSourceOf(r.dimensions[0] ?? ''));
    landing = b.rows.filter((r) => aiSourceOf(r.dimensions[0] ?? ''));
    daily = c.rows.filter((r) => aiSourceOf(r.dimensions[1] ?? ''));
  }
  const byDay = new Map<string, number>();
  daily.forEach((r) => byDay.set(r.dimensions[0]!.slice(0, 10), (byDay.get(r.dimensions[0]!.slice(0, 10)) ?? 0) + r.metrics[0]!));
  const series: { date: number; value: number }[] = [];
  for (let t = end - 89 * DAY; t <= end; t += DAY) series.push({ date: Date.parse(iso(t) + 'T00:00:00Z'), value: byDay.get(iso(t)) ?? 0 });
  const ranges = { '7D': series.slice(-7), '28D': series.slice(-28), '90D': series };
  const total = series.slice(-28).reduce((a, x) => a + x.value, 0);

  const bySource = new Map<string, number>();
  sources.forEach((r) => { const k = aiSourceOf(r.dimensions[0]!)!; bySource.set(k, (bySource.get(k) ?? 0) + r.metrics[0]!); });
  const byPage = new Map<string, number>();
  landing.forEach((r) => byPage.set(r.dimensions[1]!, (byPage.get(r.dimensions[1]!) ?? 0) + r.metrics[0]!));
  const list = (m: Map<string, number>) => [...m].map(([label, value]) => ({ label, value }));
  const src = 'Source: Plausible, visits whose referrer is a known AI assistant, last 28 days.';
  const counts = audit ? { pass: audit.checks.filter((c) => c.state === 'pass').length, warn: audit.checks.filter((c) => c.state === 'warn').length, fail: audit.checks.filter((c) => c.state === 'fail').length } : null;
  const blocked = audit ? audit.crawlers.filter((c) => c.actual === 'blocked').length : 0;

  return (
    <>
      <DemoBanner />
      <PageHead title="AI Search & GEO" lead="Whether AI search engines and assistants can find and understand this site, and the real visits that came from them. Four kinds of evidence, kept apart." />

      <h2 className="mb-1 text-[16px] font-semibold tracking-[-0.01em]">1. Technical GEO audit</h2>
      <p className="mb-3 text-[13px] text-text-muted">Checks this site's own pages and files. It measures readiness. It does not tell you whether any AI engine mentions you.</p>
      <div className="mb-3 flex justify-end"><RunButton url="/api/admin/geo" label={audit ? 'Run again' : 'Run the audit'} working="Checking…" /></div>
      {!audit ? <Empty title="No audit yet" text="Run the audit to check llms.txt, the AI crawler rules, whether component pages carry their facts in the HTML, structured data, brand consistency and documentation completeness." /> : (
        <>
          <div className="grid grid-cols-3 gap-3">
            <Stat label="Passed" value={String(counts!.pass)} source="Automated checks." />
            <Stat label="Warnings" value={String(counts!.warn)} source="Automated checks." />
            <Stat label="Failed" value={String(counts!.fail)} source="Automated checks." />
          </div>
          <p className="mt-2 text-[12px] text-text-muted">Run {when(audit.ranAt)} against {audit.origin}.</p>
          {(['Discoverability', 'Readiness'] as const).map((g) => (
            <div key={g} className="mt-3 overflow-hidden rounded-2xl border border-border">
              <p className="border-b border-border bg-surface px-4 py-2.5 text-[14px] font-medium">{g === 'Discoverability' ? 'AI discoverability' : 'AI search readiness'}</p>
              <ul className="divide-y divide-border">
                {audit.checks.filter((c) => c.group === g).map((c) => (
                  <li key={c.id} className="grid gap-1 bg-surface px-4 py-3 sm:grid-cols-[72px_minmax(0,1fr)] sm:gap-4">
                    <span className={cn('inline-flex h-6 w-fit items-center rounded-full px-2.5 text-[12px] font-medium capitalize', STATE[c.state])}>{c.state}</span>
                    <div className="min-w-0"><p className="text-[14px] font-medium">{c.name}</p><p className="mt-0.5 text-[13px] text-text-secondary">{c.detail}</p></div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-2">
            <Panel title="Coverage" source="Counted from the catalog and the guides.">
              <ul className="space-y-3">{audit.coverage.map((c) => <li key={c.label}><div className="flex justify-between text-[13px]"><span>{c.label}</span><span className="tnum text-text-muted">{c.have} of {c.of}</span></div><div className="mt-1.5 h-[3px] rounded-full bg-surface-hover"><div className="h-full rounded-full bg-text-primary" style={{ width: (c.of ? (c.have / c.of) * 100 : 0) + '%' }} /></div></li>)}</ul>
            </Panel>
            <Panel title="Which AI bots may read this site" source={`Training crawlers are ${trainingPolicy() === 'block' ? 'blocked' : 'allowed'}: ${blocked} of ${audit.crawlers.length} bots blocked. Set AI_TRAINING_CRAWLERS=allow|block to change it.`}>
              <ul>
                {audit.crawlers.map((c) => (
                  <li key={c.agent} className="flex items-center gap-3 py-2">
                    <SourceLogo name={c.operator} size={28} />
                    <div className="min-w-0 flex-1"><p className="truncate text-[13px] font-medium">{c.agent}</p><p className="truncate text-[11px] text-text-muted" title={c.purpose}>{c.operator} · {(KIND as Record<string, string>)[c.kind] ?? c.kind}</p></div>
                    <span className={cn('shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-medium capitalize', c.actual === 'blocked' ? 'border-text-primary bg-text-primary text-surface' : c.actual === 'unknown' ? 'border-dashed border-border text-text-muted' : 'border-border text-text-secondary')}>{c.actual}</span>
                  </li>
                ))}
              </ul>
            </Panel>
          </div>
        </>
      )}

      <h2 className="mb-1 mt-9 text-[16px] font-semibold tracking-[-0.01em]">2. AI referral traffic</h2>
      <p className="mb-3 text-[13px] text-text-muted">Real visits whose referrer is one of {AI_REFERRERS.map((r) => r.label).join(', ')}. Many AI apps send no referrer, so this is a minimum.</p>
      {!an.connected ? <Empty title="Analytics is not connected" text={`There is no referral data to show, and none is invented. Missing: ${an.missing.join(', ')}.`} href="/admin/integrations" cta="Open Integrations" /> : (
        <>
          {err && <p role="alert" className="mb-3 rounded-xl border border-border bg-surface px-4 py-2.5 text-[13px]">Plausible answered with an error: {err}.</p>}
          <div className="grid grid-cols-2 gap-3"><Stat label="AI-referred visitors" value={n(total)} source={src} /><Stat label="AI sources seen" value={String(bySource.size)} source={src} /></div>
          <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-3">
            <Panel flush title="AI-referred visitors" source="Source: Plausible, daily." className="lg:col-span-2"><LineChart ranges={ranges} unit="visitors" defaultRange="28D" /></Panel>
            <Panel title="Which assistants" source={src}><RankedList rows={list(bySource)} kind="source" empty="No visits from AI assistants in this range." /></Panel>
          </div>
          <div className="mt-3"><Panel title="Pages they land on" source={src} className="max-h-[300px] lg:h-[300px]"><RankedList rows={list(byPage)} empty="No visits from AI assistants in this range." /></Panel></div>
        </>
      )}

      <h2 className="mb-1 mt-9 text-[16px] font-semibold tracking-[-0.01em]">3. Search Console performance</h2>
      <p className="mb-3 text-[13px] text-text-muted">Google Search Console covers Google Search. It does not report AI Overviews or AI Mode separately from web search.</p>
      <Empty title={gsc.connected ? 'Connected' : 'Search Console is not connected'} text={gsc.connected ? 'Open Search Performance for clicks, impressions, queries and pages.' : `Missing: ${gsc.missing.join(', ')}.`} href={gsc.connected ? '/admin/search' : '/admin/integrations'} cta={gsc.connected ? 'Open Search Performance' : 'Open Integrations'} />

      <h2 className="mb-1 mt-9 text-[16px] font-semibold tracking-[-0.01em]">4. Third-party AI visibility data</h2>
      <Empty title="No provider connected" text="No AI visibility provider is connected, so this site shows no citation counts, rankings or visibility scores. Use the manual log below for results you check yourself." />

      <h2 className="mb-1 mt-9 text-[16px] font-semibold tracking-[-0.01em]">Manual AI visibility log</h2>
      <p className="mb-3 max-w-[70ch] text-[13px] text-text-muted">Once a month, ask each engine the prompts below in a fresh session, look at the answer, and record exactly what you saw. Only results a person checked are stored.</p>
      <Card><GeoLog entries={log} engines={ENGINES} prompts={TEST_PROMPTS} /></Card>
    </>
  );
}
