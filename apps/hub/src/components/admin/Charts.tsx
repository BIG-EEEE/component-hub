import Link from 'next/link';
import { cn } from '@/lib/cn';

/** 7, 28 or 90 days. Plain links, so the chosen range is in the address and survives a refresh. */
export function RangePicker({ base, current }: { base: string; current: string }) {
  return (
    <div role="tablist" aria-label="Date range" className="inline-flex rounded-full border border-border p-0.5">
      {(['7d', '28d', '90d'] as const).map((k) => (
        <Link key={k} role="tab" aria-selected={current === k} href={`${base}?range=${k}`} className={cn('press inline-flex h-8 items-center rounded-full px-3.5 text-[13px]', current === k ? 'bg-accent text-on-accent' : 'text-text-secondary hover-fine:text-text-primary')}>
          {k === '7d' ? '7 days' : k === '28d' ? '28 days' : '90 days'}
        </Link>
      ))}
    </div>
  );
}

/** An area chart for one series over time. Plain SVG that scales with its container; x labels are the first, middle and last. */
export function AreaChart({ points, label, format = (n: number) => n.toLocaleString('en-GB') }: { points: { x: string; y: number }[]; label: string; format?: (n: number) => string }) {
  if (points.length < 2) return <p className="py-10 text-center text-[13px] text-text-muted">Not enough data in this range to draw a chart.</p>;
  const W = 640, H = 200, PAD = { l: 8, r: 8, t: 12, b: 24 };
  const max = Math.max(1, ...points.map((p) => p.y));
  const x = (i: number) => PAD.l + (i / (points.length - 1)) * (W - PAD.l - PAD.r);
  const y = (v: number) => PAD.t + (1 - v / max) * (H - PAD.t - PAD.b);
  const line = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.y).toFixed(1)}`).join(' ');
  const area = `${line} L${x(points.length - 1).toFixed(1)},${H - PAD.b} L${PAD.l},${H - PAD.b} Z`;
  const ticks = [0, Math.floor((points.length - 1) / 2), points.length - 1];
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${label}, from ${points[0]!.x} to ${points.at(-1)!.x}, peak ${format(max)}`} className="h-auto w-full">
        {[0.25, 0.5, 0.75].map((t) => <line key={t} x1={PAD.l} x2={W - PAD.r} y1={PAD.t + t * (H - PAD.t - PAD.b)} y2={PAD.t + t * (H - PAD.t - PAD.b)} className="stroke-border" strokeWidth="1" />)}
        <path d={area} className="fill-text-primary/10" />
        <path d={line} fill="none" className="stroke-text-primary" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        {ticks.map((i) => <text key={i} x={x(i)} y={H - 6} textAnchor={i === 0 ? 'start' : i === points.length - 1 ? 'end' : 'middle'} className="fill-text-muted text-[11px]">{points[i]!.x.slice(5)}</text>)}
      </svg>
      <figcaption className="mt-1 text-[12px] text-text-muted">{label}. Peak {format(max)} in a day.</figcaption>
    </figure>
  );
}

/** A ranked list with a bar behind each row, for top queries, pages, countries and devices. */
export function BarList({ rows, empty = 'No data in this range.' }: { rows: { label: string; value: number; sub?: string }[]; empty?: string }) {
  if (rows.length === 0) return <p className="text-[13px] text-text-muted">{empty}</p>;
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="space-y-1">
      {rows.map((r) => (
        <li key={r.label} className="relative overflow-hidden rounded-lg">
          <span className="absolute inset-y-0 left-0 bg-text-primary/[0.07]" style={{ width: `${Math.max(2, (r.value / max) * 100)}%` }} aria-hidden />
          <span className="relative flex items-center justify-between gap-3 px-3 py-1.5 text-[13px]"><span className="min-w-0 truncate" title={r.label}>{r.label}</span><span className="tnum flex shrink-0 items-center gap-3">{r.sub && <span className="text-text-muted">{r.sub}</span>}<span className="font-medium">{r.value.toLocaleString('en-GB')}</span></span></span>
        </li>
      ))}
    </ul>
  );
}
