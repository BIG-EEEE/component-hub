import Link from 'next/link';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { demoOn } from '@/lib/demo-data';

/** Page title and one line of context, with room for actions on the right. Same rhythm as the public pages. */
export function PageHead({ title, lead, actions }: { title: string; lead?: string; actions?: ReactNode }) {
  return (
    <div className="mb-7 flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-[28px] font-semibold leading-tight tracking-[-0.03em]">{title}</h1>
        {lead && <p className="mt-1.5 max-w-[68ch] text-[14px] leading-relaxed text-text-secondary">{lead}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ title, source, children, className, action }: { title?: string; source?: string; children: ReactNode; className?: string; action?: ReactNode }) {
  return (
    <section className={cn('rounded-2xl border border-border bg-surface p-5', className)}>
      {(title || action) && <div className="mb-4 flex items-center justify-between gap-3"><h2 className="text-[15px] font-medium tracking-[-0.01em]">{title}</h2>{action}</div>}
      {children}
      {source && <p className="mt-4 text-[12px] text-text-muted">{source}</p>}
    </section>
  );
}

/**
 * A fixed-height box. Every Panel is the same height, so boxes side by side always line up. When there is more than fits, the content
 * scrolls inside the box (no scrollbar, smooth, soft fade at the edges) instead of growing the box. `flush` is for a chart that fills it.
 */
export function Panel({ title, action, source, children, className, flush }: { title?: string; action?: ReactNode; source?: string; children: ReactNode; className?: string; flush?: boolean }) {
  return (
    <section className={cn('flex min-w-0 flex-col rounded-2xl border border-border bg-surface p-4', flush ? 'h-[340px] lg:h-[400px]' : 'max-h-[400px] lg:h-[400px]', className)}>
      {(title || action) && <div className="mb-1 flex shrink-0 items-center justify-between gap-3"><h2 className="text-[14px] font-medium tracking-[-0.01em]">{title}</h2>{action}</div>}
      {flush ? <div className="min-h-0 flex-1">{children}</div> : <div className="no-scrollbar scroll-fade -mx-1 min-h-0 flex-1 overflow-y-auto overscroll-contain px-1 [scroll-behavior:smooth]">{children}</div>}
      {source && <p className="mt-1 shrink-0 truncate text-[11px] text-text-muted" title={source}>{source}</p>}
    </section>
  );
}

/** Shown only in development when demo numbers are on, so invented data can never be mistaken for real data. */
export function DemoBanner() {
  if (!demoOn()) return null;
  return <p role="status" className="mb-4 rounded-xl border border-border bg-surface px-4 py-2 text-[12px] text-text-secondary">Demo data: invented numbers so the charts can be reviewed. This exists only in development, never on the live site.</p>;
}

/** One number with what it is and where it came from. `value` is null when there is nothing real to show. */
export function Stat({ label, value, hint, source }: { label: string; value: string | null; hint?: string; source: string }) {
  return (
    <div className="rounded-2xl border border-border bg-surface p-5">
      <p className="text-[13px] text-text-muted">{label}</p>
      <p className="tnum mt-2 text-[28px] font-semibold leading-none tracking-[-0.03em]">{value ?? '—'}</p>
      {hint && <p className="mt-1.5 text-[12px] text-text-secondary">{hint}</p>}
      <p className="mt-3 text-[12px] text-text-muted">{source}</p>
    </div>
  );
}

const STATES: Record<string, { label: string; dot: string; text: string }> = {
  operational: { label: 'Operational', dot: 'bg-emerald-500', text: 'text-emerald-600 dark:text-emerald-400' },
  degraded: { label: 'Degraded', dot: 'bg-amber-500', text: 'text-amber-600 dark:text-amber-400' },
  down: { label: 'Down', dot: 'bg-red-500', text: 'text-red-600 dark:text-red-400' },
  unconfigured: { label: 'Not connected', dot: 'bg-text-subtle', text: 'text-text-muted' },
  unchecked: { label: 'Configured, not tested', dot: 'bg-sky-500', text: 'text-sky-600 dark:text-sky-400' },
};
export function StateBadge({ state }: { state: string }) {
  const s = STATES[state] ?? STATES.unconfigured!;
  return <span className={cn('inline-flex items-center gap-1.5 text-[13px] font-medium', s.text)}><span className={cn('size-2 rounded-full', s.dot)} aria-hidden />{s.label}</span>;
}

export function Empty({ title, text, href, cta }: { title: string; text: string; href?: string; cta?: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-border px-6 py-10 text-center">
      <p className="text-[15px] font-medium">{title}</p>
      <p className="mx-auto mt-1.5 max-w-[52ch] text-[13px] leading-relaxed text-text-muted">{text}</p>
      {href && cta && <Link href={href} className="press mt-4 inline-flex h-9 items-center rounded-full border border-border px-4 text-[13px] text-text-secondary hover-fine:border-border-hover hover-fine:text-text-primary">{cta}</Link>}
    </div>
  );
}

export const when = (iso: string) => new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
