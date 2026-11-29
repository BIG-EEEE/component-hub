'use client';
import { RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { StatusIsland, type IslandTask } from '@hub/registry/status-island';
import { StateBadge } from '@/components/admin/ui';

type Service = { id: string; name: string; state: string; latencyMs: number | null; checkedAt: string };
export type PublicStatus = { overall: string; services: Service[]; checkedAt: string };

const toTasks = (services: Service[]): IslandTask[] => services.map((s) => ({
  id: s.id, label: s.name,
  detail: s.state === 'operational' ? `${s.latencyMs ?? 0} ms` : s.state === 'degraded' ? 'Slow to answer' : 'Not answering',
  status: s.state === 'operational' ? 'done' : 'error',
}));

const HEADLINE: Record<string, string> = { operational: 'All systems operational', degraded: 'Some services are slow', down: 'A service is not answering' };

/** Live status. The Status Island shows each service while it is being re-checked, then settles to what the check found. */
export function StatusBoard({ initial }: { initial: PublicStatus }) {
  const [data, setData] = useState(initial);
  const [tasks, setTasks] = useState<IslandTask[]>(() => toTasks(initial.services));
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const running = useRef(false);

  const refresh = useCallback(async () => {
    if (running.current) return;
    running.current = true; setBusy(true); setFailed(false);
    setTasks(data.services.map((s) => ({ id: s.id, label: s.name, detail: 'Checking…', status: 'running' as const })));
    try {
      const res = await fetch('/api/status', { cache: 'no-store' });
      if (!res.ok) throw new Error('status ' + res.status);
      const next = (await res.json()) as PublicStatus;
      setData(next); setTasks(toTasks(next.services));
    } catch {
      setFailed(true);
      setTasks(data.services.map((s) => ({ id: s.id, label: s.name, detail: 'Could not re-check', status: 'error' as const })));
    } finally { running.current = false; setBusy(false); }
  }, [data.services]);

  useEffect(() => { const t = setInterval(() => { void refresh(); }, 60_000); return () => clearInterval(t); }, [refresh]);

  const when = new Date(data.checkedAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  return (
    <div>
      <div className="rounded-2xl border border-border bg-stage px-4 py-14 sm:py-16">
        <div className="mx-auto flex min-h-[96px] max-w-md items-start justify-center">
          <StatusIsland tasks={tasks} onDismiss={() => undefined} dismissAfter={3_600_000} />
        </div>
        <p className="mt-6 text-center text-[13px] text-text-muted">Tap the island to see every check.</p>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[20px] font-semibold tracking-[-0.03em]">{failed ? 'Could not re-check just now' : HEADLINE[data.overall] ?? 'Status'}</h2>
        <button type="button" onClick={() => void refresh()} disabled={busy} className="press inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-surface px-3 text-[13px] text-text-secondary outline-none hover-fine:border-border-hover hover-fine:text-text-primary focus-visible:ring-2 focus-visible:ring-signal disabled:opacity-60"><RefreshCw size={14} strokeWidth={1.6} className={busy ? 'animate-spin' : ''} /> Check again</button>
      </div>
      <p className="mt-1 text-[13px] text-text-muted">Last checked at {when}. Each line below is a real request made by the server, not a cached promise.</p>

      <ul className="mt-5 divide-y divide-border overflow-hidden rounded-2xl border border-border">
        {data.services.map((s) => (
          <li key={s.id} className="flex items-center justify-between gap-3 bg-surface px-5 py-3.5">
            <span className="text-[14px] font-medium">{s.name}</span>
            <span className="flex items-center gap-4"><span className="tnum hidden text-[12px] text-text-muted sm:block">{s.latencyMs === null ? '' : s.latencyMs + ' ms'}</span><StateBadge state={s.state} /></span>
          </li>
        ))}
      </ul>
    </div>
  );
}
