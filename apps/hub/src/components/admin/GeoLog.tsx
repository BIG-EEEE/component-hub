'use client';
import { Bot, Check, ChevronDown, Sparkles, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/cn';

type Entry = { id: string; date: string; engine: string; prompt: string; outcome: 'cited' | 'mentioned' | 'not-found'; note: string; by: string };
const OUTCOME: Record<Entry['outcome'], { label: string; cls: string }> = {
  cited: { label: 'Cited with a link', cls: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400' },
  mentioned: { label: 'Mentioned, no link', cls: 'bg-sky-500/15 text-sky-700 dark:text-sky-400' },
  'not-found': { label: 'Not found', cls: 'bg-surface-hover text-text-muted' },
};
const CUSTOM = '__custom__';
const field = 'h-10 w-full min-w-0 rounded-lg border border-border bg-surface px-3 text-[14px] outline-none focus-visible:ring-2 focus-visible:ring-signal';

const LOGOS: Record<string, string> = { ChatGPT: '/ai/openai.svg', Perplexity: '/ai/perplexity.svg', 'Google AI Overviews': '/ai/google.svg', 'Google AI Mode': '/ai/google.svg', Gemini: '/ai/googlegemini.svg', Claude: '/ai/claude.svg' };
const Logo = ({ name }: { name: string }) => LOGOS[name]
  ? <span aria-hidden className="block size-4 shrink-0 bg-current" style={{ maskImage: 'url(' + LOGOS[name] + ')', WebkitMaskImage: 'url(' + LOGOS[name] + ')', maskSize: 'contain', WebkitMaskSize: 'contain', maskRepeat: 'no-repeat', WebkitMaskRepeat: 'no-repeat', maskPosition: 'center', WebkitMaskPosition: 'center' }} />
  : name === 'Microsoft Copilot' ? <Sparkles size={16} strokeWidth={1.6} className="shrink-0" /> : <Bot size={16} strokeWidth={1.6} className="shrink-0" />;

/** A styled listbox: the page's own colours and radius, a logo per engine, arrow keys, Escape to close. */
function Picker<T extends string>({ label, value, options, onChange, render }: { label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; render?: (o: { value: T; label: string }) => React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [up, setUp] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => { if (!open) return; const off = (e: MouseEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); }; document.addEventListener('mousedown', off); return () => document.removeEventListener('mousedown', off); }, [open]);
  const cur = options.find((o) => o.value === value) ?? options[0]!;
  const pick = (o: { value: T }) => { onChange(o.value); setOpen(false); };
  const key = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') { setOpen(false); return; }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!open) { const r = root.current!.getBoundingClientRect(); setUp(window.innerHeight - r.bottom < Math.min(352, options.length * 40 + 16) && r.top > window.innerHeight - r.bottom); setOpen(true); setActive(options.indexOf(cur)); return; } setActive((a) => (a + (e.key === 'ArrowDown' ? 1 : options.length - 1)) % options.length); }
    if ((e.key === 'Enter' || e.key === ' ') && open) { e.preventDefault(); pick(options[active]!); }
  };
  return (
    <div ref={root} className="relative" onKeyDown={key}>
      <span className="text-[13px] text-text-muted">{label}</span>
      <button type="button" role="combobox" aria-haspopup="listbox" aria-expanded={open} aria-label={label} onClick={() => { if (!open) { const r = root.current!.getBoundingClientRect(); const need = Math.min(352, options.length * 40 + 16); setUp(window.innerHeight - r.bottom < need && r.top > window.innerHeight - r.bottom); } setOpen((o) => !o); setActive(options.indexOf(cur)); }} className={cn(field, 'mt-1 flex items-center gap-2 text-left')}>
        <span className="flex min-w-0 flex-1 items-center gap-2">{render ? render(cur) : cur.label}</span>
        <ChevronDown size={15} strokeWidth={1.6} className={cn('shrink-0 text-text-muted transition-transform duration-200', open && 'rotate-180')} />
      </button>
      {open && (
        <ul role="listbox" aria-label={label} className={cn('popup-panel absolute left-0 right-0 z-20 max-h-[22rem] overflow-y-auto rounded-xl p-1.5', up ? 'bottom-full mb-1.5' : 'mt-1.5')}>
          {options.map((o, i) => (
            <li key={o.value} role="option" aria-selected={o.value === value} onMouseEnter={() => setActive(i)} onClick={() => pick(o)} className={cn('flex h-10 cursor-pointer items-center gap-2.5 rounded-lg px-2.5 text-[14px]', i === active && 'bg-surface-hover')}>
              <span className="flex min-w-0 flex-1 items-center gap-2.5">{render ? render(o) : o.label}</span>
              {o.value === value && <Check size={15} strokeWidth={1.8} className="shrink-0 text-text-muted" />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** The manual AI visibility log: a person asks an engine a question, looks at the answer, and records what they saw. */
export function GeoLog({ entries, engines, prompts }: { entries: Entry[]; engines: readonly string[]; prompts: string[] }) {
  const router = useRouter();
  const [prompt, setPrompt] = useState(prompts[0] ?? '');
  const [custom, setCustom] = useState(false);
  const [engine, setEngine] = useState(engines[0] ?? '');
  const [outcome, setOutcome] = useState<Entry['outcome']>('not-found');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const save = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setMsg(null);
    const res = await fetch('/api/admin/geo/log', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ prompt, engine, outcome, note }) });
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    setBusy(false);
    if (res.ok) { setNote(''); setMsg({ ok: true, text: 'Recorded.' }); router.refresh(); } else setMsg({ ok: false, text: data.error ?? 'Could not save.' });
  };
  const remove = async (id: string) => { await fetch('/api/admin/geo/log', { method: 'DELETE', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id }) }); router.refresh(); };

  return (
    <div>
      <form onSubmit={save} className="grid gap-3 md:grid-cols-2">
        <div className="md:col-span-2">
          <Picker label="Prompt you asked" value={custom ? CUSTOM : prompt} options={[...prompts.map((p) => ({ value: p, label: p })), { value: CUSTOM, label: 'Something else…' }]} onChange={(v) => { if (v === CUSTOM) { setCustom(true); setPrompt(''); } else { setCustom(false); setPrompt(v); } }} />
          {custom && <input aria-label="Your own prompt" value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="Type the exact question you asked" className={cn(field, 'mt-2')} maxLength={300} required autoFocus />}
        </div>
        <Picker label="Engine" value={engine} options={engines.map((x) => ({ value: x, label: x }))} onChange={setEngine} render={(o) => <><Logo name={o.label} /><span className="truncate">{o.label}</span></>} />
        <Picker label="What you saw" value={outcome} options={(Object.keys(OUTCOME) as Entry['outcome'][]).map((k) => ({ value: k, label: OUTCOME[k].label }))} onChange={setOutcome} />
        <label className="md:col-span-2 text-[13px] text-text-muted">Note (optional: what it said, which competitors appeared)
          <input value={note} onChange={(e) => setNote(e.target.value)} className={cn(field, 'mt-1')} maxLength={600} />
        </label>
        <div className="md:col-span-2 flex items-center gap-3">
          <button type="submit" disabled={busy} className="press inline-flex h-10 items-center rounded-lg bg-accent px-4 text-[13px] font-medium text-on-accent outline-none focus-visible:ring-2 focus-visible:ring-signal">{busy ? 'Saving…' : 'Record result'}</button>
          {msg && <span role="status" className={cn('text-[13px]', msg.ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500')}>{msg.text}</span>}
        </div>
      </form>

      {entries.length > 0 && (
        <ul className="mt-5 divide-y divide-border rounded-xl border border-border">
          {entries.map((x) => (
            <li key={x.id} className="flex items-start justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2 text-[14px]"><span className={cn('inline-flex h-6 items-center rounded-full px-2.5 text-[12px] font-medium', OUTCOME[x.outcome].cls)}>{OUTCOME[x.outcome].label}</span><span className="inline-flex items-center gap-1.5 font-medium"><Logo name={x.engine} />{x.engine}</span><span className="text-[12px] text-text-muted">{x.date}</span></p>
                <p className="mt-1 text-[13px] text-text-secondary">{x.prompt}</p>
                {x.note && <p className="mt-0.5 text-[13px] text-text-muted">{x.note}</p>}
              </div>
              <button type="button" onClick={() => remove(x.id)} aria-label="Delete this entry" className="press grid size-8 shrink-0 place-items-center rounded-lg text-text-muted outline-none hover-fine:bg-surface-hover hover-fine:text-red-500 focus-visible:ring-2 focus-visible:ring-signal"><Trash2 size={15} strokeWidth={1.6} /></button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
