'use client';
import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/cn';

/**
 * One line over time. Flat and compact: hairline grid, a smooth monotone curve, a readout line instead of a floating tooltip,
 * and a small range switch. Ink-coloured by default; pass `color` (a CSS colour or var) for an accent. No shadows, no gradient.
 * The curve uses the same monotone-cubic idea as the chart libraries, but none of their styling.
 */
export type Pt = { date: number; value: number };

const fmtDay = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
const fmtAxis = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const nf = new Intl.NumberFormat('en-GB');
const compact = new Intl.NumberFormat('en-GB', { notation: 'compact', maximumFractionDigits: 1 });
const PAD = { l: 34, r: 6, t: 8, b: 20 };
const r2 = (n: number) => Math.round(n * 100) / 100;

/** Smooth path through the points that never overshoots (Fritsch-Carlson monotone cubic). */
function monotone(x: number[], y: number[]): string {
  const n = x.length;
  const d: number[] = [], m: number[] = new Array(n).fill(0);
  for (let i = 0; i < n - 1; i++) d.push((y[i + 1]! - y[i]!) / (x[i + 1]! - x[i]!));
  m[0] = d[0]!; m[n - 1] = d[n - 2]!;
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1]! * d[i]! <= 0 ? 0 : (d[i - 1]! + d[i]!) / 2;
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; }
    const a = m[i]! / d[i]!, b = m[i + 1]! / d[i]!, s = a * a + b * b;
    if (s > 9) { const t = 3 / Math.sqrt(s); m[i] = t * a * d[i]!; m[i + 1] = t * b * d[i]!; }
  }
  let path = `M${r2(x[0]!)} ${r2(y[0]!)}`;
  for (let i = 0; i < n - 1; i++) {
    const dx = (x[i + 1]! - x[i]!) / 3;
    path += `C${r2(x[i]! + dx)} ${r2(y[i]! + m[i]! * dx)} ${r2(x[i + 1]! - dx)} ${r2(y[i + 1]! - m[i + 1]! * dx)} ${r2(x[i + 1]!)} ${r2(y[i + 1]!)}`;
  }
  return path;
}

/** A tick step that gives about three round gridlines. */
function niceMax(max: number) {
  const raw = Math.max(1, max) / 3, p = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / p;
  const step = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
  return { step, top: step * 3 };
}

export function LineChart({ ranges, unit = 'visitors', defaultRange, color }: { ranges: Record<string, Pt[]>; unit?: string; defaultRange?: string; color?: string }) {
  const keys = Object.keys(ranges);
  const [range, setRange] = useState(defaultRange && keys.includes(defaultRange) ? defaultRange : keys[Math.min(1, keys.length - 1)]!);
  const pts = ranges[range] ?? [];
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 600, h: 220 });
  const [hover, setHover] = useState<number | null>(null);
  const stroke = color ?? 'currentColor';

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
  const n = pts.length;
  const { step, top } = niceMax(Math.max(0, ...pts.map((p) => p.value)));
  const x = (i: number) => PAD.l + (n < 2 ? 0 : (i / (n - 1)) * (w - PAD.l - PAD.r));
  const y = (v: number) => PAD.t + (1 - v / top) * (h - PAD.t - PAD.b);
  const xs = pts.map((_, i) => x(i)), ys = pts.map((p) => y(p.value));
  const line = n > 1 ? monotone(xs, ys) : '';
  const area = n > 1 ? `${line}L${r2(xs[n - 1]!)} ${r2(y(0))}L${r2(xs[0]!)} ${r2(y(0))}Z` : '';
  const total = pts.reduce((a, p) => a + p.value, 0);
  const at = hover !== null ? pts[hover] : null;
  const move = (clientX: number, left: number) => {
    if (n < 2) return;
    setHover(Math.max(0, Math.min(n - 1, Math.round(((clientX - left - PAD.l) / (w - PAD.l - PAD.r)) * (n - 1)))));
  };

  return (
    <div className="flex h-full min-h-0 flex-col text-text-primary">
      <div className="mb-1.5 flex shrink-0 items-center justify-between gap-2">
        <p className="tnum min-w-0 truncate text-[12px] text-text-secondary" aria-live="polite">
          {at ? <><span className="text-text-muted">{fmtDay.format(at.date)}</span> <span className="font-medium text-text-primary">{nf.format(at.value)}</span> {unit}</> : <><span className="font-medium text-text-primary">{nf.format(total)}</span> {unit}<span className="text-text-muted"> in the last {range.replace('D', ' days')}</span></>}
        </p>
        <div role="tablist" aria-label="Range" className="flex shrink-0 gap-0.5 rounded-lg bg-surface-hover p-0.5">
          {keys.map((k) => <button key={k} role="tab" aria-selected={range === k} type="button" onClick={() => setRange(k)} className={cn('rounded-md px-2 py-0.5 text-[11px] transition-colors', range === k ? 'bg-surface text-text-primary' : 'text-text-muted hover:text-text-primary')}>{k}</button>)}
        </div>
      </div>
      <div ref={box} className="min-h-0 flex-1">
        {n < 2 ? <p className="py-8 text-center text-[13px] text-text-muted">Not enough data in this range to draw a line.</p> : (
          <svg width={w} height={h} role="img" tabIndex={0} aria-label={`${unit} per day, ${fmtAxis.format(pts[0]!.date)} to ${fmtAxis.format(pts[n - 1]!.date)}. Use the left and right arrow keys to read each day.`} className="block touch-pan-y outline-none focus-visible:ring-2 focus-visible:ring-text-primary/30"
            onPointerMove={(e) => move(e.clientX, e.currentTarget.getBoundingClientRect().left)} onPointerLeave={() => setHover(null)}
            onKeyDown={(e) => { if (e.key === 'ArrowLeft') { e.preventDefault(); setHover((v) => Math.max(0, (v ?? n) - 1)); } else if (e.key === 'ArrowRight') { e.preventDefault(); setHover((v) => Math.min(n - 1, (v ?? -1) + 1)); } else if (e.key === 'Escape') setHover(null); }} onBlur={() => setHover(null)}>
            {[0, 1, 2, 3].map((t) => <g key={t}>
              <line x1={PAD.l} x2={w - PAD.r} y1={y(t * step)} y2={y(t * step)} stroke="currentColor" strokeOpacity={t === 0 ? 0.18 : 0.08} />
              <text x={PAD.l - 6} y={y(t * step) + 3.5} textAnchor="end" className="fill-text-muted text-[10px]">{compact.format(t * step)}</text>
            </g>)}
            {[0, Math.floor((n - 1) / 2), n - 1].map((i) => <text key={i} x={x(i)} y={h - 5} textAnchor={i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'} className="fill-text-muted text-[10px]">{fmtAxis.format(pts[i]!.date)}</text>)}
            <path key={range + 'a'} d={area} fill={stroke} fillOpacity={0.07} stroke="none" />
            <path key={range} d={line} fill="none" stroke={stroke} strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} className="admin-line-draw" />
            {hover !== null && <g pointerEvents="none">
              <line x1={x(hover)} x2={x(hover)} y1={PAD.t} y2={y(0)} stroke="currentColor" strokeOpacity={0.25} />
              <circle cx={x(hover)} cy={y(pts[hover]!.value)} r={5} className="fill-surface" />
              <circle cx={x(hover)} cy={y(pts[hover]!.value)} r={3.2} fill={stroke} />
            </g>}
          </svg>
        )}
      </div>
    </div>
  );
}
