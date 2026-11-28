'use client';
import { useState } from 'react';
import { Preview } from './Preview';
import { CopyButton } from './CopyButton';
import { cn } from '@/lib/cn';

type F = { name: string; code: string };

function Segmented<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { id: T; label: string }[]; label: string }) {
  return (
    <div role="tablist" aria-label={label} className="inline-flex rounded-xl bg-surface-hover p-1">
      {options.map((o) => (
        <button key={o.id} role="tab" aria-selected={value === o.id} onClick={() => onChange(o.id)}
          className={cn('press h-7 rounded-lg px-3 text-[13px]', value === o.id ? 'bg-surface text-text-primary' : 'text-text-muted hover:text-text-primary')}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

function CodeBlock({ files }: { files: F[] }) {
  const [i, setI] = useState(0);
  const f = files[i] ?? files[0];
  if (!f) return null;
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-surface">
      <div className="flex items-center justify-between gap-3 border-b border-border px-3 py-2">
        <div className="flex gap-1 overflow-x-auto">
          {files.map((x, n) => (
            <button key={x.name} onClick={() => setI(n)}
              className={cn('press shrink-0 rounded-md px-2.5 py-1 font-mono text-[12px]', n === i ? 'bg-surface-hover text-text-primary' : 'text-text-muted hover:text-text-primary')}>{x.name}</button>
          ))}
        </div>
        <CopyButton text={f.code} />
      </div>
      <pre className="max-h-[560px] overflow-auto p-4 font-mono text-[12px] leading-[1.65] text-text-secondary"><code>{f.code}</code></pre>
    </div>
  );
}

export function DetailTabs({ slug, files, demo }: { slug: string; files: F[]; demo: F | null }) {
  const [tab, setTab] = useState<'preview' | 'usage' | 'code'>('preview');
  return (
    <div>
      <Segmented label="View" value={tab} onChange={setTab} options={[{ id: 'preview', label: 'Preview' }, { id: 'usage', label: 'Usage' }, { id: 'code', label: 'Code' }]} />
      <div className="mt-4">
        {tab === 'preview' && (
          <div className="relative grid min-h-[400px] place-items-center overflow-hidden rounded-2xl border border-border bg-stage p-6">
            <div className="relative grid min-h-[340px] w-full place-items-center"><Preview slug={slug} /></div>
          </div>
        )}
        {tab === 'usage' && (demo ? <CodeBlock files={[demo]} /> : <p className="text-text-muted">No usage example.</p>)}
        {tab === 'code' && <CodeBlock files={files} />}
      </div>
    </div>
  );
}
