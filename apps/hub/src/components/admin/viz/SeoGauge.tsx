'use client';
import { useEffect, useState } from 'react';

/**
 * The SEO health meter: a semi-circle in three bands (red 0 to 49, yellow 50 to 79, green 80 to 100) with a needle that
 * swings to the score. The band is also named in words, and the legend lists the ranges, so colour is never the only cue.
 * Flat: no shadows, no gradients.
 */
const CX = 120, CY = 112, R = 92, W = 16;
const BANDS = [
  { name: 'Poor', from: 0, to: 49, color: 'var(--gauge-red)', range: '0 to 49' },
  { name: 'Fair', from: 50, to: 79, color: 'var(--gauge-yellow)', range: '50 to 79' },
  { name: 'Good', from: 80, to: 100, color: 'var(--gauge-green)', range: '80 to 100' },
] as const;

const pt = (score: number, r: number) => {
  const a = Math.PI * (1 - score / 100); // 0 = left end of the arc, 100 = right end
  return [CX + r * Math.cos(a), CY - r * Math.sin(a)] as const;
};
const arc = (from: number, to: number) => {
  const [x1, y1] = pt(from, R), [x2, y2] = pt(to, R);
  return `M${x1.toFixed(2)} ${y1.toFixed(2)}A${R} ${R} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
};

export function SeoGauge({ score, high, medium, low }: { score: number; high: number; medium: number; low: number }) {
  const s = Math.max(0, Math.min(100, Math.round(score)));
  const band = BANDS.find((b) => s >= b.from && s <= b.to)!;
  const [shown, setShown] = useState(0);
  useEffect(() => { const id = requestAnimationFrame(() => setShown(s)); return () => cancelAnimationFrame(id); }, [s]);

  return (
    <div className="flex h-full flex-col items-center justify-center text-text-primary">
      <svg viewBox="0 0 240 176" className="w-full max-w-[340px]" role="img" aria-label={`SEO score ${s} out of 100, ${band.name}.`}>
        {/* the three bands, with a small gap between them */}
        {BANDS.map((b) => <path key={b.name} d={arc(b.from + (b.from ? 4.6 : 3), b.to - (b.to < 100 ? 4.6 : 3))} fill="none" stroke={b.color} strokeWidth={W} strokeLinecap="round" />)}
        <text x={CX - R} y={CY + 18} textAnchor="middle" className="fill-text-muted text-[9px]">0</text>
        <text x={CX + R} y={CY + 18} textAnchor="middle" className="fill-text-muted text-[9px]">100</text>
        {/* the needle */}
        <g style={{ transform: `rotate(${-90 + shown * 1.8}deg)`, transformOrigin: `${CX}px ${CY}px`, transition: 'transform 900ms cubic-bezier(0.23, 1, 0.32, 1)' }}>
          <path d={`M${CX - 4} ${CY}L${CX} ${CY - (R - W / 2 - 6)}L${CX + 4} ${CY}Z`} fill="currentColor" stroke="currentColor" strokeWidth={3} strokeLinejoin="round" />
        </g>
        <circle cx={CX} cy={CY} r={7} fill="currentColor" />
        <circle cx={CX} cy={CY} r={2.5} className="fill-surface" />
        <text x={CX} y={CY + 46} textAnchor="middle" className="fill-text-primary text-[34px] font-semibold tracking-tight">{s}<tspan className="fill-text-muted text-[13px] font-normal"> / 100</tspan></text>
      </svg>
      <p className="-mt-1 text-[15px] font-medium">{band.name}</p>
      <p className="mt-0.5 text-[13px] text-text-secondary">{high} high, {medium} medium, {low} low findings</p>
      <ul className="mt-3 flex flex-wrap justify-center gap-x-4 gap-y-1 text-[12px] text-text-muted" aria-label="What the colours mean">
        {BANDS.map((b) => <li key={b.name} className="inline-flex items-center gap-1.5"><span className="inline-block size-2.5 rounded-full" style={{ background: b.color }} aria-hidden />{b.name} {b.range}</li>)}
      </ul>
    </div>
  );
}
