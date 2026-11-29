'use client';
import { Maximize2, Monitor, RotateCcw, Smartphone, Tablet, X } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { Preview } from './Preview';
import { CopyButton } from './CopyButton';
import { cn } from '@/lib/cn';

type F = { name: string; code: string; html?: string };
export type Install = { url: string; deps: string[]; targets: string[] };

const MANAGERS = {
  npm: { run: 'npx shadcn@latest add', add: 'npm install' },
  pnpm: { run: 'pnpm dlx shadcn@latest add', add: 'pnpm add' },
  yarn: { run: 'yarn dlx shadcn@latest add', add: 'yarn add' },
  bun: { run: 'bunx --bun shadcn@latest add', add: 'bun add' },
} as const;
type Manager = keyof typeof MANAGERS;

function Segmented<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { id: T; label: ReactNode; aria?: string }[]; label: string }) {
  return (
    <div role="tablist" aria-label={label} className="inline-flex rounded-xl bg-surface-hover p-1">
      {options.map((o) => (
        <button key={o.id} role="tab" aria-selected={value === o.id} aria-label={o.aria} onClick={() => onChange(o.id)}
          className={cn('press inline-flex h-7 items-center gap-1.5 rounded-lg px-3 text-[13px]', value === o.id ? 'bg-surface text-text-primary' : 'text-text-muted hover:text-text-primary')}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

function CodeBlock({ files }: { files: F[] }) {
  const [i, setI] = useState(0);
  const f = files[i] ?? files[0];
  if (!f) return <p className="text-text-muted">No source available.</p>;
  const all = files.map((x) => '// ' + x.name + '\n' + x.code).join('\n\n');
  return (
    <div className="overflow-hidden rounded-2xl border border-card-border bg-card">
      <div className="flex items-center justify-between gap-3 border-b border-border px-3 py-2">
        <div className="flex gap-1 overflow-x-auto" role="tablist" aria-label="Files">
          {files.map((x, n) => (
            <button key={x.name} role="tab" aria-selected={n === i} onClick={() => setI(n)}
              className={cn('press shrink-0 rounded-md px-2.5 py-1 font-mono text-[12px]', n === i ? 'bg-surface-hover text-text-primary' : 'text-text-muted hover:text-text-primary')}>{x.name}</button>
          ))}
        </div>
        <div className="flex shrink-0 gap-2">
          {files.length > 1 && <CopyButton text={all} label="Copy all" />}
          <CopyButton text={f.code} label={files.length > 1 ? 'Copy file' : 'Copy'} />
        </div>
      </div>
      <div className="max-h-[560px] overflow-auto">
        {f.html
          ? <div className="code-block" dangerouslySetInnerHTML={{ __html: f.html }} />
          : <pre className="p-4 font-mono text-[12.5px] leading-[1.65] text-text-secondary"><code>{f.code}</code></pre>}
      </div>
    </div>
  );
}

function Cmd({ text }: { text: string }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl bg-stage px-4 py-3">
      <code className="min-w-0 overflow-x-auto whitespace-nowrap font-mono text-[12.5px] text-text-secondary">{text}</code>
      <CopyButton text={text} />
    </div>
  );
}

function Installation({ install }: { install: Install }) {
  const [pm, setPm] = useState<Manager>('npm');
  const m = MANAGERS[pm];
  const deps = install.deps.length ? m.add + ' ' + install.deps.join(' ') : null;
  return (
    <div className="space-y-6 rounded-2xl border border-card-border bg-card p-5">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-[15px] font-semibold">Command line</h3>
        <Segmented label="Package manager" value={pm} onChange={setPm} options={(Object.keys(MANAGERS) as Manager[]).map((k) => ({ id: k, label: k }))} />
      </div>
      <div className="space-y-2">
        <p className="text-[13px] text-text-muted">Adds the component and its helper files through the shadcn CLI.</p>
        <Cmd text={m.run + ' ' + install.url} />
      </div>
      <div className="border-t border-border pt-5">
        <h3 className="mb-3 text-[15px] font-semibold">Manual</h3>
        <ol className="space-y-4 text-[14px]">
          <li className="space-y-2"><p><span className="text-text-muted">1.</span> Install the dependencies.</p>{deps ? <Cmd text={deps} /> : <p className="text-[13px] text-text-muted">None beyond React and Tailwind.</p>}</li>
          <li className="space-y-2"><p><span className="text-text-muted">2.</span> Copy the files from the Code tab into your project:</p>
            <ul className="space-y-1 font-mono text-[12.5px] text-text-secondary">{install.targets.map((t) => <li key={t}>{t}</li>)}</ul></li>
          <li><p><span className="text-text-muted">3.</span> Make sure your project defines the design tokens the component uses (<span className="font-mono text-[12.5px]">--bg</span>, <span className="font-mono text-[12.5px]">--surface</span>, <span className="font-mono text-[12.5px]">--border</span>, <span className="font-mono text-[12.5px]">--text-primary</span> and the rest of the set), or swap the classes for your own.</p></li>
        </ol>
      </div>
    </div>
  );
}

/** Tablet and phone render the component in an iframe of that width, so its media queries respond like a real device. */
const VIEWPORTS = { full: '100%', tablet: '768px', mobile: '390px' } as const;
type Viewport = keyof typeof VIEWPORTS;
/** Full-page heroes size themselves from the viewport, so they always render in their own frame. */
const FRAMED = new Set(['face-morph-hero']);

export function DetailTabs({ slug, files, demo, install }: { slug: string; files: F[]; demo: F | null; install: Install }) {
  const [tab, setTab] = useState<'preview' | 'usage' | 'code' | 'install'>('preview');
  const [vp, setVp] = useState<Viewport>('full');
  const [run, setRun] = useState(0);
  // Full page: the component gets the whole viewport as its stage, so scrims, sheets and dialogs cover the entire site, not one box.
  const [page, setPage] = useState(false);
  useEffect(() => {
    if (!page) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.querySelector('[role="dialog"]')) setPage(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [page]);
  return (
    <div>
      <Segmented label="View" value={tab} onChange={setTab} options={[{ id: 'preview', label: 'Preview' }, { id: 'usage', label: 'Usage' }, { id: 'code', label: 'Code' }, { id: 'install', label: 'Installation' }]} />
      <div className="mt-4">
        {tab === 'preview' && (
          <div className="overflow-hidden rounded-2xl border border-border bg-stage">
            <div className="flex items-center justify-between gap-3 border-b border-border px-3 py-2">
              <Segmented label="Viewport" value={vp} onChange={setVp} options={[
                { id: 'full', aria: 'Full width', label: <Monitor size={15} strokeWidth={1.6} /> },
                { id: 'tablet', aria: 'Tablet width', label: <Tablet size={15} strokeWidth={1.6} /> },
                { id: 'mobile', aria: 'Phone width', label: <Smartphone size={15} strokeWidth={1.6} /> },
              ]} />
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => setPage(true)} className="press inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 text-[12px] text-text-secondary hover:border-border-hover hover:text-text-primary">
                  <Maximize2 size={13} strokeWidth={1.6} /> <span className="whitespace-nowrap max-sm:sr-only">Full page</span>
                </button>
                <button type="button" onClick={() => setRun((n) => n + 1)} className="press inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 text-[12px] text-text-secondary hover:border-border-hover hover:text-text-primary">
                  <RotateCcw size={13} strokeWidth={1.6} /> <span className="whitespace-nowrap">Reset</span>
                </button>
              </div>
            </div>
            <div className="flex min-h-[380px] justify-center overflow-x-auto px-0 py-6 sm:p-6">
              {page ? (
                <div className="fixed inset-0 z-[60] bg-stage" role="region" aria-label="Component on the full page">
                  <div key={run} className="relative grid size-full place-items-center overflow-auto p-6"><Preview slug={slug} /></div>
                  <button type="button" onClick={() => setPage(false)} aria-label="Close full page" className="press fixed right-4 top-4 z-[70] grid size-10 place-items-center rounded-full border border-border bg-panel text-text-secondary hover-fine:text-text-primary">
                    <X size={18} strokeWidth={1.6} />
                  </button>
                </div>
              ) : vp === 'full' && !FRAMED.has(slug) ? (
                <div key={run} className="relative grid min-h-[340px] w-max min-w-full place-items-center"><Preview slug={slug} /></div>
              ) : (
                <iframe
                  key={vp + run}
                  title={'Preview at ' + vp + ' width'}
                  src={'/preview/' + slug}
                  loading="lazy"
                  className={(FRAMED.has(slug) ? 'h-[640px]' : 'h-[460px]') + ' rounded-xl border border-border bg-stage'}
                  style={{ width: VIEWPORTS[vp], maxWidth: '100%' }}
                />
              )}
            </div>
          </div>
        )}
        {tab === 'usage' && (demo ? <CodeBlock files={[demo]} /> : <p className="text-text-muted">No usage example.</p>)}
        {tab === 'code' && <CodeBlock files={files} />}
        {tab === 'install' && <Installation install={install} />}
      </div>
    </div>
  );
}
