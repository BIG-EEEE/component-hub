'use client';
import type { ReactNode } from 'react';

/**
 * A ranked list: an optional picture (a logo or a flag), the name, the count, the share, and a thin bar. One hue, as ranked
 * parts should be: pass `color` for an accent or leave it for the current text colour. Bars grow in once. Put a fixed height
 * on the wrapper and it scrolls inside, with no scrollbar and a soft fade at the edges instead of a hard cut.
 */
export type RankedRow = { label: string; value: number; sub?: string; image?: string; icon?: ReactNode };

const nf = new Intl.NumberFormat('en-GB');

export function RankedList({ rows, color, unit = '', empty = 'No data in this range.', className = '', maxHeight }: {
  rows: RankedRow[];
  color?: string;
  unit?: string;
  empty?: string;
  className?: string;
  /** For example 320. The list scrolls inside this height. */
  maxHeight?: number;
}) {
  const list = [...rows].sort((a, b) => b.value - a.value);
  if (list.length === 0) return <p className={`py-6 text-center text-[13px] opacity-60 ${className}`}>{empty}</p>;
  const sum = list.reduce((a, r) => a + r.value, 0);
  const max = Math.max(1, ...list.map((r) => r.value));
  const hasPic = list.some((r) => r.image || r.icon);
  const fade = 'linear-gradient(to bottom, transparent 0, #000 10px, #000 calc(100% - 26px), transparent 100%)';

  return (
    <div className={`w-full text-current ${className}`}>
      <style>{'@keyframes rl-grow{from{transform:scaleX(0)}to{transform:scaleX(1)}}.rl-scroll{scrollbar-width:none;scroll-behavior:smooth}.rl-scroll::-webkit-scrollbar{display:none}@media (prefers-reduced-motion:reduce){.rl-bar{animation:none!important}}'}</style>
      <ul className="rl-scroll m-0 list-none overflow-y-auto p-0" style={maxHeight ? { maxHeight, paddingTop: 10, paddingBottom: 26, WebkitMaskImage: fade, maskImage: fade } : undefined}>
        {list.map((r, i) => {
          const share = sum > 0 ? (r.value / sum) * 100 : 0;
          return (
            <li key={r.label} className="py-1.5">
              <div className="flex items-center gap-3">
                <span className="flex min-w-0 flex-1 items-center gap-2.5 text-[13px]">
                  {r.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={r.image} alt="" width={24} height={24} className="size-6 shrink-0 rounded-md bg-white object-contain p-0.5 ring-1 ring-black/10" />
                  ) : r.icon ? <span className="grid size-6 shrink-0 place-items-center">{r.icon}</span> : null}
                  <span className="truncate" title={r.label}>{r.label}</span>
                </span>
                {r.sub && <span className="hidden shrink-0 text-[11px] opacity-50 sm:block">{r.sub}</span>}
                <span className="shrink-0 text-[13px] font-medium tabular-nums">{nf.format(Math.round(r.value))}{unit}</span>
                <span className="w-9 shrink-0 text-right text-[11px] tabular-nums opacity-50">{share < 1 && share > 0 ? '<1' : Math.round(share)}%</span>
              </div>
              <div className="mt-1.5 h-[3px] overflow-hidden rounded-full bg-black/10 dark:bg-white/10" style={{ marginLeft: hasPic ? 34 : 0 }}>
                <div className="rl-bar h-full origin-left rounded-full" style={{ width: `${Math.max(2, (r.value / max) * 100)}%`, background: color ?? 'currentColor', animation: `rl-grow .6s cubic-bezier(.23,1,.32,1) ${Math.min(i, 10) * 40}ms both` }} />
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
