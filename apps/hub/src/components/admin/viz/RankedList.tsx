'use client';
import { motion, useReducedMotion } from 'framer-motion';
import { countryInfo, sourceMeta } from '@/lib/traffic-meta';
import { CountryBadge, SourceBadge } from './Logos';

export type RankedRow = { label: string; value: number; sub?: string };

/**
 * A ranked list: logo or flag, name, count, share, and a thin bar. One hue (the skill's rule for ranked parts): ink by default,
 * or `tone="accent"` for the single accent blue. Bars grow in once. `kind` decides what sits next to each name:
 * "source" shows the traffic source's real logo, "country" shows the flag (a Plausible alpha-2 or a Search Console alpha-3 code goes in `label`).
 * Rows with the same display name are merged (Plausible can report "Twitter" and "X" separately).
 */
export function RankedList({ rows, kind = 'text', total, unit = '', empty = 'No data in this range.', limit = 50, tone = 'ink' }: { rows: RankedRow[]; kind?: 'source' | 'country' | 'text'; total?: number; unit?: string; empty?: string; limit?: number; tone?: 'ink' | 'accent' }) {
  const reduce = useReducedMotion();
  const merged = new Map<string, RankedRow & { raw: string }>();
  for (const r of rows) {
    const key = kind === 'source' ? sourceMeta(r.label).label : kind === 'country' ? countryInfo(r.label).code : r.label;
    const prev = merged.get(key);
    merged.set(key, prev ? { ...prev, value: prev.value + r.value } : { ...r, raw: r.label });
  }
  const list = [...merged.values()].sort((a, b) => b.value - a.value).slice(0, limit);
  if (list.length === 0) return <p className="py-6 text-center text-[13px] text-text-muted">{empty}</p>;
  const sum = total ?? [...merged.values()].reduce((a, r) => a + r.value, 0);
  const max = Math.max(1, ...list.map((r) => r.value));
  const bar = tone === 'accent' ? 'bg-[var(--viz-1)]' : 'bg-text-primary';
  const indent = kind === 'text' ? '' : 'ml-[34px]';
  return (
    <ul>
      {list.map((r, i) => {
        const share = sum > 0 ? (r.value / sum) * 100 : 0;
        return (
          <li key={r.raw} className="py-1.5">
            <div className="flex items-center gap-3">
              <span className="min-w-0 flex-1 text-[13px]">
                {kind === 'source' ? <SourceBadge name={r.raw} size={24} /> : kind === 'country' ? <CountryBadge code={r.raw} size={22} /> : <span className="block truncate" title={r.label}>{r.label}</span>}
              </span>
              {r.sub && <span className="hidden shrink-0 text-[11px] text-text-muted sm:block">{r.sub}</span>}
              <span className="tnum shrink-0 text-[13px] font-medium">{Math.round(r.value).toLocaleString('en-GB')}{unit}</span>
              <span className="tnum w-9 shrink-0 text-right text-[11px] text-text-muted">{share < 1 && share > 0 ? '<1' : Math.round(share)}%</span>
            </div>
            <div className={`${indent} mt-1.5 h-[3px] overflow-hidden rounded-full bg-surface-hover`}>
              <motion.div className={`h-full rounded-full ${bar}`} initial={{ width: reduce ? `${(r.value / max) * 100}%` : '0%' }} animate={{ width: `${Math.max(2, (r.value / max) * 100)}%` }} transition={{ duration: reduce ? 0 : 0.6, delay: reduce ? 0 : 0.04 * Math.min(i, 10), ease: [0.23, 1, 0.32, 1] }} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
