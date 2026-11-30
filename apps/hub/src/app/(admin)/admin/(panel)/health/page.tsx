import { headers } from 'next/headers';
import { requireAdmin } from '@/lib/auth';
import { getChecks, resolveOrigin } from '@/lib/health';
import { readHealth } from '@/lib/store';
import { ClearHealthButton, RunButton } from '@/components/admin/Actions';
import { Card, PageHead, StateBadge, when } from '@/components/admin/ui';
import { site } from '@/site.config';

export const metadata = { title: 'Site Health' };

export default async function Health() {
  await requireAdmin();
  const origin = resolveOrigin((await headers()).get('host'), site.url);
  const { checks, at } = await getChecks(origin);
  const history = readHealth().slice(0, 40);
  const worst = checks.some((c) => c.state === 'down') ? 'down' : checks.some((c) => c.state === 'degraded') ? 'degraded' : 'operational';

  return (
    <>
      <PageHead title="Site Health" lead="Every line below comes from a real request or measurement made from this server just now. Nothing is shown as working unless it was checked." actions={<RunButton url="/api/admin/health" label="Run checks now" working="Checking…" />} />
      <div className="mb-4 flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-surface px-5 py-4">
        <StateBadge state={worst} /><span className="text-[13px] text-text-muted">{worst === 'operational' ? 'Everything that was checked is working.' : 'Something that was checked needs attention.'} Checked {when(new Date(at).toISOString())} against {origin}.</span>
      </div>
      <div className="overflow-hidden rounded-2xl border border-border">
        <ul className="divide-y divide-border">
          {checks.map((c) => (
            <li key={c.id} className="grid gap-1 bg-surface px-5 py-3.5 sm:grid-cols-[200px_minmax(0,1fr)_auto] sm:items-center sm:gap-4">
              <span className="text-[14px] font-medium">{c.label}</span>
              <span className="text-[13px] text-text-muted">{c.detail}</span>
              <span className="flex items-center gap-3 sm:justify-end"><span className="tnum text-[12px] text-text-muted">{c.latencyMs === null ? '' : c.latencyMs + ' ms'}</span><StateBadge state={c.state} /></span>
            </li>
          ))}
        </ul>
      </div>
      <Card className="mt-4" title="Recent check history" action={history.length > 0 ? <ClearHealthButton /> : undefined} source="Each manual or page-triggered run is kept. On a host without persistent storage this list resets.">
        {history.length === 0 ? <p className="text-[13px] text-text-muted">No history yet.</p> : (
          <ul className="grid grid-cols-1 gap-x-8 sm:grid-cols-2">
            {history.map((h, i) => <li key={i} className="flex items-center justify-between gap-3 border-b border-border py-2 text-[13px] last:border-0"><span className="truncate">{h.label}</span><span className="flex items-center gap-3"><span className="text-[12px] text-text-muted">{when(h.checkedAt)}</span><StateBadge state={h.state} /></span></li>)}
          </ul>
        )}
      </Card>
    </>
  );
}
