'use client';
import { useEffect, useRef, useState } from 'react';

/**
 * Grouped bars: one cluster per period, one thin rounded bar per series in its own colour. Flat and compact: hairline grid,
 * a legend with totals, a readout for the hovered cluster, and a small range switch. No shadows, no gradients, no chart
 * library. Series names sit in the legend and the readout, so colour is never the only cue. Text and grid use currentColor,
 * so it follows whatever text colour and theme you place it in.
 */
export type BarGroup = { label: string; axisLabel?: string; values: number[] };
export type BarSeries = { name: string; color: string };

const nf = new Intl.NumberFormat('en-GB');
const compact = new Intl.NumberFormat('en-GB', { notation: 'compact', maximumFractionDigits: 1 });
const PAD = { l: 34, r: 4, t: 8, b: 20 };

function niceMax(max: number) {
  const raw = Math.max(1, max) / 3, p = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / p;
  const step = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
  return { step, top: step * 3 };
}

export function GroupedBars({ ranges, series, defaultRange, height = 300, className = '' }: {
  /** One entry per range tab, for example { '7D': [...], '28D': [...] }. A single entry hides the tabs. */
  ranges: Record<string, BarGroup[]>;
  series: BarSeries[];
  defaultRange?: string;
  height?: number;
  className?: string;
}) {
  const keys = Object.keys(ranges);
  const [range, setRange] = useState(defaultRange && keys.includes(defaultRange) ? defaultRange : keys[0]!);
  const groups = ranges[range] ?? [];
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(600);
  const [hover, setHover] = useState<number | null>(null);
  const h = height;

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => setW(Math.max(160, el.clientWidth));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => setHover(null), [range]);

  const n = groups.length;
  const k = series.length;
  const { step, top } = niceMax(Math.max(0, ...groups.flatMap((g) => g.values)));
  const plotW = w - PAD.l - PAD.r, plotH = h - PAD.t - PAD.b;
  const slot = n ? plotW / n : plotW;
  const bw = Math.max(2, Math.min(30, (slot * 0.74) / k - 1.5));
  const clusterW = bw * k + 1.5 * (k - 1);
  const y = (v: number) => PAD.t + (1 - v / top) * plotH;
  const at = hover !== null ? groups[hover] : null;
  const move = (clientX: number, left: number) => { if (n) setHover(Math.max(0, Math.min(n - 1, Math.floor((clientX - left - PAD.l) / slot)))); };

  return (
    <div className={`w-full text-current ${className}`}>
      <style>{'@keyframes gb-grow{from{transform:scaleY(0)}to{transform:scaleY(1)}}@media (prefers-reduced-motion:reduce){.gb-bar{animation:none!important}}'}</style>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <ul className="m-0 flex list-none flex-wrap items-center gap-x-3.5 gap-y-1 p-0 text-[12px]" aria-label="Legend">
          {series.map((s, i) => (
            <li key={s.name} className="inline-flex items-center gap-1.5">
              <span className="inline-block size-2.5 rounded-[3px]" style={{ background: s.color }} aria-hidden />
              <span className="opacity-70">{s.name}</span>
              <span className="font-medium tabular-nums">{nf.format(at ? at.values[i]! : groups.reduce((a, g) => a + g.values[i]!, 0))}</span>
            </li>
          ))}
          <li className="tabular-nums opacity-50" aria-live="polite">{at ? at.label : 'in this range'}</li>
        </ul>
        {keys.length > 1 && (
          <div role="tablist" aria-label="Range" className="flex shrink-0 gap-0.5 rounded-lg bg-black/10 p-0.5 dark:bg-white/10">
            {keys.map((key) => (
              <button key={key} role="tab" aria-selected={range === key} type="button" onClick={() => setRange(key)} className={`rounded-md px-2 py-0.5 text-[11px] transition-colors ${range === key ? 'bg-white text-neutral-900 dark:bg-neutral-800 dark:text-white' : 'opacity-60 hover:opacity-100'}`}>{key}</button>
            ))}
          </div>
        )}
      </div>
      <div ref={box} style={{ height: h }}>
        {n < 1 ? <p className="py-8 text-center text-[13px] opacity-60">No data in this range.</p> : (
          <svg width={w} height={h} role="img" tabIndex={0} aria-label={`${series.map((s) => s.name).join(', ')} by period. Use the left and right arrow keys to read each one.`} className="block touch-pan-y outline-none"
            onPointerMove={(e) => move(e.clientX, e.currentTarget.getBoundingClientRect().left)} onPointerLeave={() => setHover(null)}
            onKeyDown={(e) => { if (e.key === 'ArrowLeft') { e.preventDefault(); setHover((v) => Math.max(0, (v ?? n) - 1)); } else if (e.key === 'ArrowRight') { e.preventDefault(); setHover((v) => Math.min(n - 1, (v ?? -1) + 1)); } else if (e.key === 'Escape') setHover(null); }} onBlur={() => setHover(null)}>
            {[0, 1, 2, 3].map((t) => (
              <g key={t}>
                <line x1={PAD.l} x2={w - PAD.r} y1={y(t * step)} y2={y(t * step)} stroke="currentColor" strokeOpacity={t === 0 ? 0.18 : 0.08} />
                <text x={PAD.l - 6} y={y(t * step) + 3.5} textAnchor="end" fill="currentColor" fillOpacity={0.5} fontSize={10}>{compact.format(t * step)}</text>
              </g>
            ))}
            {[0, Math.floor((n - 1) / 2), n - 1].map((i) => (
              <text key={i} x={PAD.l + slot * i + slot / 2} y={h - 5} textAnchor={i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'} fill="currentColor" fillOpacity={0.5} fontSize={10}>{groups[i]!.axisLabel ?? groups[i]!.label}</text>
            ))}
            <g key={range}>
              {groups.map((g, i) => g.values.map((v, j) => {
                const bh = Math.max(v > 0 ? 2 : 0, y(0) - y(v));
                const bx = PAD.l + slot * i + (slot - clusterW) / 2 + j * (bw + 1.5);
                return <rect key={i + '-' + j} className="gb-bar" x={bx} y={y(0) - bh} width={bw} height={bh} rx={Math.min(7, bw / 2)} fill={series[j]!.color} fillOpacity={hover === null || hover === i ? 1 : 0.35} style={{ transformOrigin: `${bx + bw / 2}px ${y(0)}px`, animation: `gb-grow .6s cubic-bezier(.23,1,.32,1) ${Math.min(i, 30) * 12}ms both` }} />;
              }))}
            </g>
          </svg>
        )}
      </div>
    </div>
  );
}
