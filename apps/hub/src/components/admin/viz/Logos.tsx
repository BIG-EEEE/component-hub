'use client';
import { Globe, Link2 } from 'lucide-react';
import { useState } from 'react';
import { countryInfo, sourceMeta } from '@/lib/traffic-meta';

const TINTS = ['#4b5563', '#6b7280', '#374151', '#52525b'];
const tint = (s: string) => TINTS[[...s].reduce((a, c) => a + c.charCodeAt(0), 0) % TINTS.length]!;

/** A traffic source's real logo on a plain light chip (so dark marks like GitHub and X stay readable in dark mode). No shadow. Unknown sources get a grey initial. */
export function SourceLogo({ name, size = 28 }: { name: string; size?: number }) {
  const m = sourceMeta(name);
  return (
    <span className="grid shrink-0 place-items-center rounded-lg border border-black/10 bg-white" style={{ width: size, height: size }} aria-hidden>
      {m.logo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={m.logo} alt="" width={Math.round(size * 0.64)} height={Math.round(size * 0.64)} className="object-contain" decoding="async" />
      ) : m.kind === 'direct' ? <Link2 size={Math.round(size * 0.52)} strokeWidth={1.8} className="text-neutral-500" /> : <span className="font-semibold" style={{ color: tint(m.label), fontSize: size * 0.46 }}>{m.label.slice(0, 1).toUpperCase()}</span>}
    </span>
  );
}

export function SourceBadge({ name, size = 28 }: { name: string; size?: number }) {
  const m = sourceMeta(name);
  return <span className="inline-flex min-w-0 items-center gap-2.5"><SourceLogo name={name} size={size} /><span className="truncate">{m.label}</span></span>;
}

/** A round flag from the self-hosted set. If a code has no flag file the globe icon stands in. */
export function Flag({ code, size = 24 }: { code: string; size?: number }) {
  const c = countryInfo(code);
  const [bad, setBad] = useState(false);
  return (
    <span className="relative grid shrink-0 place-items-center overflow-hidden rounded-full border border-black/10 bg-surface-hover dark:border-white/10" style={{ width: size, height: size }} aria-hidden>
      {bad ? <Globe size={Math.round(size * 0.6)} strokeWidth={1.6} className="text-text-muted" /> : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={c.flag} alt="" width={size} height={size} className="size-full object-cover" decoding="async" onError={() => setBad(true)} />
      )}
    </span>
  );
}

export function CountryBadge({ code, size = 24 }: { code: string; size?: number }) {
  const c = countryInfo(code);
  return <span className="inline-flex min-w-0 items-center gap-2.5"><Flag code={code} size={size} /><span className="truncate">{c.name}</span></span>;
}
