import Link from 'next/link';
import { requireAdmin } from '@/lib/auth';
import { readAudit } from '@/lib/store';
import type { Audit, Severity } from '@/lib/audit';
import { RunButton } from '@/components/admin/Actions';
import { Card, Empty, PageHead, when } from '@/components/admin/ui';
import { cn } from '@/lib/cn';

export const metadata = { title: 'Technical SEO' };

const SEV: Record<Severity, string> = { high: 'bg-red-500/15 text-red-600 dark:text-red-400', medium: 'bg-amber-500/15 text-amber-600 dark:text-amber-400', low: 'bg-sky-500/15 text-sky-600 dark:text-sky-400' };

export default async function Technical({ searchParams }: { searchParams: Promise<{ severity?: string }> }) {
  await requireAdmin();
  const audit = readAudit<Audit>();
  const sev = (await searchParams).severity;
  const shown = audit ? audit.findings.filter((f) => !sev || f.severity === sev).sort((a, b) => ['high', 'medium', 'low'].indexOf(a.severity) - ['high', 'medium', 'low'].indexOf(b.severity)) : [];

  return (
    <>
      <PageHead title="Technical SEO" lead="An audit of this site's own public pages: what a search engine reads in the HTML, and what it cannot read." actions={<RunButton url="/api/admin/audit" label={audit ? 'Run again' : 'Run the audit'} working="Crawling the site…" />} />

      {!audit ? (
        <Empty title="No audit yet" text="Run the audit to crawl every page in the sitemap and check titles, descriptions, canonicals, headings, images, structured data, links and robots rules. It takes about half a minute." />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            <div className="rounded-2xl border border-border bg-surface p-5"><p className="text-[13px] text-text-muted">Score</p><p className="tnum mt-2 text-[28px] font-semibold leading-none">{audit.score}<span className="text-[15px] text-text-muted"> / 100</span></p><p className="mt-3 text-[12px] text-text-muted">100 − 6 per high, 3 per medium, 1 per low</p></div>
            {(['high', 'medium', 'low'] as const).map((k) => (
              <Link key={k} href={sev === k ? '/admin/technical' : `/admin/technical?severity=${k}`} className={cn('press rounded-2xl border bg-surface p-5 hover-fine:border-border-hover', sev === k ? 'border-text-primary' : 'border-border')}>
                <p className="text-[13px] capitalize text-text-muted">{k} severity</p><p className="tnum mt-2 text-[28px] font-semibold leading-none">{audit.counts[k]}</p><p className="mt-3 text-[12px] text-text-muted">{sev === k ? 'Showing only these. Tap to clear.' : 'Tap to filter'}</p>
              </Link>
            ))}
          </div>
          <p className="mt-3 text-[12px] text-text-muted">Automated, from the server HTML of {audit.pages} pages and {audit.linksChecked} internal links on {audit.origin}, crawled {when(audit.ranAt)}.</p>

          <div className="mt-6">
            {shown.length === 0 ? <Empty title={sev ? 'Nothing at this severity' : 'No problems found'} text="Every automated check passed for the pages that were crawled." /> : (
              <div className="overflow-hidden rounded-2xl border border-border">
                <ul className="divide-y divide-border">
                  {shown.map((f, i) => (
                    <li key={i} className="grid gap-1 bg-surface p-4 sm:grid-cols-[88px_minmax(0,1fr)] sm:gap-4">
                      <span className={cn('inline-flex h-6 w-fit items-center rounded-full px-2.5 text-[12px] font-medium capitalize', SEV[f.severity])}>{f.severity}</span>
                      <div className="min-w-0">
                        <p className="text-[14px] font-medium">{f.check} <code className="ml-1 break-all font-mono text-[12px] font-normal text-text-muted">{f.url}</code></p>
                        <p className="mt-0.5 text-[13px] text-text-secondary">{f.message}</p>
                        <p className="mt-1 text-[13px] text-text-muted"><b className="font-medium text-text-secondary">Fix:</b> {f.fix}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 xl:grid-cols-2">
            <Card title="Checks that passed" source="Automated.">
              <ul className="flex flex-wrap gap-2">{audit.passed.map((p) => <li key={p} className="rounded-full bg-emerald-500/10 px-3 py-1 text-[12px] text-emerald-700 dark:text-emerald-400">{p}</li>)}</ul>
            </Card>
            <Card title="Needs external tools" source="These cannot be measured from inside the server, so they are not scored.">
              <ul className="space-y-3">{audit.external.map((e) => <li key={e.check}><p className="text-[14px] font-medium">{e.check}</p><p className="text-[13px] text-text-muted">{e.why}</p></li>)}</ul>
            </Card>
          </div>
        </>
      )}
    </>
  );
}
