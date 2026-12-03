'use client';
import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/cn';

/**
 * Grouped bars: one cluster per day (or per week on the longer ranges), one thin bar per series in its own colour.
 * Flat and compact: hairline grid, rounded tops, a legend, a readout line for the hovered cluster, a small range switch.
 * No shadows, no gradients. Series names are in the legend and in the readout, so colour is never the only cue.
 */
export type Group = { date: number; label: string; values: number[] };
export type Series = { name: string; color: string };

const nf = new Intl.NumberFormat('en-GB');
const compact = new Intl.NumberFormat('en-GB', { notation: 'compact', maximumFractionDigits: 1 });
const fmtAxis = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const PAD = { l: 34, r: 4, t: 8, b: 20 };

function niceMax(max: number) {
  const raw = Math.max(1, max) / 3, p = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / p;
  const step = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
  return { step, top: step * 3 };
}

export function BarChart({ ranges, series, defaultRange }: { ranges: Record<string, Group[]>; series: Series[]; defaultRange?: string }) {
  const keys = Object.keys(ranges);
  const [range, setRange] = useState(defaultRange && keys.includes(defaultRange) ? defaultRange : keys[0]!);
  const groups = ranges[range] ?? [];
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 600, h: 220 });
  const [hover, setHover] = useState<number | null>(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => setSize({ w: Math.max(160, el.clientWidth), h: Math.max(120, el.clientHeight) });
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => setHover(null), [range]);

  const { w, h } = size;
  const n = groups.length;
  const { step, top } = niceMax(Math.max(0, ...groups.flatMap((g) => g.values)));
  const plotW = w - PAD.l - PAD.r, plotH = h - PAD.t - PAD.b;
  const slot = n ? plotW / n : plotW;
  const k = series.length;
  const bw = Math.max(2, Math.min(30, (slot * 0.74) / k - 1.5));
  const clusterW = bw * k + 1.5 * (k - 1);
  const y = (v: number) => PAD.t + (1 - v / top) * plotH;
  const at = hover !== null ? groups[hover] : null;
  const move = (clientX: number, left: number) => { if (n) setHover(Math.max(0, Math.min(n - 1, Math.floor((clientX - left - PAD.l) / slot)))); };

  return (
    <div className="flex h-full min-h-0 flex-col text-text-primary">
      <div className="mb-1.5 flex shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <ul className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[12px] text-text-secondary" aria-label="Legend">
          {series.map((s, i) => (
            <li key={s.name} className="inline-flex items-center gap-1.5">
              <span className="inline-block size-2.5 rounded-[3px]" style={{ background: s.color }} aria-hidden />
              <span>{s.name}</span>
              <span className="tnum font-medium text-text-primary">{nf.format(at ? at.values[i]! : groups.reduce((a, g) => a + g.values[i]!, 0))}</span>
            </li>
          ))}
          <li className="tnum text-text-muted" aria-live="polite">{at ? at.label : 'in the last ' + range.replace('D', ' days')}</li>
        </ul>
        <div role="tablist" aria-label="Range" className="flex shrink-0 gap-0.5 rounded-lg bg-surface-hover p-0.5">
          {keys.map((key) => <button key={key} role="tab" aria-selected={range === key} type="button" onClick={() => setRange(key)} className={cn('rounded-md px-2 py-0.5 text-[11px] transition-colors', range === key ? 'bg-surface text-text-primary' : 'text-text-muted hover:text-text-primary')}>{key}</button>)}
        </div>
      </div>
      <div ref={box} className="min-h-0 flex-1">
        {n < 1 ? <p className="py-8 text-center text-[13px] text-text-muted">No data in this range.</p> : (
          <svg width={w} height={h} role="img" tabIndex={0} aria-label={`${series.map((s) => s.name).join(', ')} by ${range === '7D' ? 'day' : 'week'}, ${fmtAxis.format(groups[0]!.date)} to ${fmtAxis.format(groups[n - 1]!.date)}. Use the left and right arrow keys to read each one.`} className="block touch-pan-y outline-none focus-visible:ring-2 focus-visible:ring-text-primary/30"
            onPointerMove={(e) => move(e.clientX, e.currentTarget.getBoundingClientRect().left)} onPointerLeave={() => setHover(null)}
            onKeyDown={(e) => { if (e.key === 'ArrowLeft') { e.preventDefault(); setHover((v) => Math.max(0, (v ?? n) - 1)); } else if (e.key === 'ArrowRight') { e.preventDefault(); setHover((v) => Math.min(n - 1, (v ?? -1) + 1)); } else if (e.key === 'Escape') setHover(null); }} onBlur={() => setHover(null)}>
            {[0, 1, 2, 3].map((t) => <g key={t}>
              <line x1={PAD.l} x2={w - PAD.r} y1={y(t * step)} y2={y(t * step)} stroke="currentColor" strokeOpacity={t === 0 ? 0.18 : 0.08} />
              <text x={PAD.l - 6} y={y(t * step) + 3.5} textAnchor="end" className="fill-text-muted text-[10px]">{compact.format(t * step)}</text>
            </g>)}
            {[0, Math.floor((n - 1) / 2), n - 1].map((i) => <text key={i} x={PAD.l + slot * i + slot / 2} y={h - 5} textAnchor={i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'} className="fill-text-muted text-[10px]">{fmtAxis.format(groups[i]!.date)}</text>)}
            <g key={range}>
              {groups.map((g, i) => g.values.map((v, j) => {
                const bh = Math.max(v > 0 ? 2 : 0, y(0) - y(v));
                const bx = PAD.l + slot * i + (slot - clusterW) / 2 + j * (bw + 1.5);
                return <rect key={i + '-' + j} x={bx} y={y(0) - bh} width={bw} height={bh} rx={Math.min(7, bw / 2)} fill={series[j]!.color} fillOpacity={hover === null || hover === i ? 1 : 0.35} className="admin-bar-grow" style={{ transformOrigin: `${bx + bw / 2}px ${y(0)}px`, animationDelay: `${Math.min(i, 30) * 12}ms` }} />;
              }))}
            </g>
          </svg>
        )}
      </div>
    </div>
  );
}
