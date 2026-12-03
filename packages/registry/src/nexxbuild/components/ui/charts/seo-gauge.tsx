'use client';
import { useEffect, useState } from 'react';

/**
 * A semi-circle score meter in three bands with rounded ends and a needle that swings to the score. The band is named in
 * words and listed in a legend, so colour is never the only cue. Flat: no shadows, no gradients. Defaults: red 0 to 49,
 * yellow 50 to 79, green 80 to 100; pass your own bands to change them. Text uses currentColor, so it follows the theme.
 */
export type GaugeBand = { name: string; from: number; to: number; color: string };

const DEFAULT_BANDS: GaugeBand[] = [
  { name: 'Poor', from: 0, to: 49, color: '#d92d20' },
  { name: 'Fair', from: 50, to: 79, color: '#e0a100' },
  { name: 'Good', from: 80, to: 100, color: '#1f8f63' },
];

const CX = 120, CY = 112, R = 92, W = 16;
const pt = (score: number, r: number) => {
  const a = Math.PI * (1 - score / 100);
  return [CX + r * Math.cos(a), CY - r * Math.sin(a)] as const;
};
const arc = (from: number, to: number) => {
  const [x1, y1] = pt(from, R), [x2, y2] = pt(to, R);
  return `M${x1.toFixed(2)} ${y1.toFixed(2)}A${R} ${R} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
};

export function SeoGauge({ score, bands = DEFAULT_BANDS, detail, className = '' }: {
  score: number;
  bands?: GaugeBand[];
  /** A line under the band name, for example "7 high, 0 medium, 3 low findings". */
  detail?: string;
  className?: string;
}) {
  const s = Math.max(0, Math.min(100, Math.round(score)));
  const band = bands.find((b) => s >= b.from && s <= b.to) ?? bands[bands.length - 1]!;
  const [shown, setShown] = useState(0);
  useEffect(() => { const id = requestAnimationFrame(() => setShown(s)); return () => cancelAnimationFrame(id); }, [s]);

  return (
    <div className={`flex w-full flex-col items-center text-current ${className}`}>
      <svg viewBox="0 0 240 176" className="w-full max-w-[340px]" role="img" aria-label={`Score ${s} out of 100, ${band.name}.`}>
        {bands.map((b) => (
          <path key={b.name} d={arc(b.from + (b.from ? 4.6 : 3), b.to - (b.to < 100 ? 4.6 : 3))} fill="none" stroke={b.color} strokeWidth={W} strokeLinecap="round" />
        ))}
        <text x={CX - R} y={CY + 18} textAnchor="middle" fill="currentColor" fillOpacity={0.5} fontSize={9}>0</text>
        <text x={CX + R} y={CY + 18} textAnchor="middle" fill="currentColor" fillOpacity={0.5} fontSize={9}>100</text>
        <g style={{ transform: `rotate(${-90 + shown * 1.8}deg)`, transformOrigin: `${CX}px ${CY}px`, transition: 'transform 900ms cubic-bezier(0.23, 1, 0.32, 1)' }}>
          <path d={`M${CX - 4} ${CY}L${CX} ${CY - (R - W / 2 - 6)}L${CX + 4} ${CY}Z`} fill="currentColor" stroke="currentColor" strokeWidth={3} strokeLinejoin="round" />
        </g>
        <circle cx={CX} cy={CY} r={7} fill="currentColor" />
        <circle cx={CX} cy={CY} r={2.5} fill="white" fillOpacity={0.9} />
        <text x={CX} y={CY + 46} textAnchor="middle" fill="currentColor" fontSize={34} fontWeight={600} letterSpacing={-1}>{s}<tspan fillOpacity={0.5} fontSize={13} fontWeight={400}> / 100</tspan></text>
      </svg>
      <p className="-mt-1 mb-0 text-[15px] font-medium">{band.name}</p>
      {detail && <p className="mb-0 mt-0.5 text-[13px] opacity-70">{detail}</p>}
      <ul className="m-0 mt-3 flex list-none flex-wrap justify-center gap-x-4 gap-y-1 p-0 text-[12px] opacity-60" aria-label="What the colours mean">
        {bands.map((b) => (
          <li key={b.name} className="inline-flex items-center gap-1.5"><span className="inline-block size-2.5 rounded-full" style={{ background: b.color }} aria-hidden />{b.name} {b.from} to {b.to}</li>
        ))}
      </ul>
    </div>
  );
}
