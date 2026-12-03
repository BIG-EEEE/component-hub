'use client';
import { ChevronDown, Loader2, Search } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { cn } from '@/lib/cn';

type Option = { slug: string; title: string };
const MAX = 6;

/**
 * "Choose components": a closed button that opens a searchable list only when it is clicked, and hides again on an outside click,
 * on Escape, or on Done. Up to six components. `onClose` fires when it closes, so a caller can save then.
 */
export function ComponentPicker({ options, value, onChange, onClose, className }: { options: Option[]; value: string[]; onChange: (v: string[]) => void; onClose?: () => void; className?: string }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const box = useRef<HTMLDivElement>(null);
  const close = () => { setOpen(false); setQ(''); onClose?.(); };

  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => { if (box.current && !box.current.contains(e.target as Node)) close(); };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    document.addEventListener('pointerdown', down); document.addEventListener('keydown', key);
    return () => { document.removeEventListener('pointerdown', down); document.removeEventListener('keydown', key); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const shown = useMemo(() => { const s = q.trim().toLowerCase(); return options.filter((o) => !s || o.title.toLowerCase().includes(s) || o.slug.includes(s)).slice(0, 60); }, [options, q]);
  const toggle = (slug: string) => onChange(value.includes(slug) ? value.filter((x) => x !== slug) : value.length < MAX ? [...value, slug] : value);
  const names = value.map((s) => options.find((o) => o.slug === s)?.title ?? s);

  return (
    <div ref={box} className={cn('relative', className)}>
      <button type="button" onClick={() => (open ? close() : setOpen(true))} aria-expanded={open} aria-haspopup="listbox" className="inline-flex h-10 w-full items-center justify-between gap-2 rounded-xl border border-border bg-transparent px-3 text-left text-[14px] hover-fine:bg-surface-hover">
        <span className="truncate">{value.length ? names.join(', ') : <span className="text-text-muted">Choose components</span>}</span>
        <span className="inline-flex shrink-0 items-center gap-1.5 text-text-muted">{value.length > 0 && <span className="tnum text-[12px]">{value.length}/{MAX}</span>}<ChevronDown size={15} className={cn('transition-transform', open && 'rotate-180')} /></span>
      </button>
      {open && (
        <div className="absolute left-0 top-full z-30 mt-1.5 w-full min-w-[260px] rounded-xl border border-border bg-surface p-2">
          <div className="relative">
            <Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-text-muted" />
            <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search components" aria-label="Search components" className="h-9 w-full rounded-lg border border-border bg-transparent pl-8 pr-2 text-[13px] outline-none focus:border-text-primary" />
          </div>
          <ul role="listbox" aria-multiselectable className="mt-1.5 max-h-56 overflow-y-auto [scrollbar-width:thin]">
            {shown.map((o) => (
              <li key={o.slug}>
                <label className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-[13px] hover-fine:bg-surface-hover">
                  <input type="checkbox" checked={value.includes(o.slug)} onChange={() => toggle(o.slug)} disabled={!value.includes(o.slug) && value.length >= MAX} className="size-3.5" />
                  <span className="truncate">{o.title}</span>
                </label>
              </li>
            ))}
            {shown.length === 0 && <li className="px-2 py-2 text-[12px] text-text-muted">No component matches.</li>}
          </ul>
          <div className="mt-1.5 flex items-center justify-between border-t border-border pt-2">
            <button type="button" onClick={() => onChange([])} className="text-[12px] text-text-muted hover-fine:text-text-primary">Clear</button>
            <button type="button" onClick={close} className="inline-flex h-8 items-center rounded-full bg-text-primary px-4 text-[13px] font-medium text-surface">Done</button>
          </div>
        </div>
      )}
    </div>
  );
}

/** Which of our components a site uses. Saved when the picker closes. The card shows the first two. */
export function SiteComponents({ id, options, initial }: { id: string; options: Option[]; initial: string[] }) {
  const router = useRouter();
  const [value, setValue] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function save() {
    if (JSON.stringify(value) === JSON.stringify(saved)) return;
    setBusy(true); setError('');
    try {
      const r = await fetch('/api/admin/showcase/' + id, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ components: value }) });
      if (!r.ok) throw new Error();
      setSaved(value); router.refresh();
    } catch { setError('Could not save the components.'); }
    finally { setBusy(false); }
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      <ComponentPicker options={options} value={value} onChange={setValue} onClose={save} className="w-full max-w-[340px]" />
      {busy && <Loader2 size={14} className="animate-spin text-text-muted" />}
      {error && <span role="alert" className="text-[12px] text-red-500">{error}</span>}
    </div>
  );
}

/** Approve, reject (or put back) and delete buttons for one featured site. Delete asks twice. */
export function SiteActions({ id, status }: { id: string; status: 'pending' | 'approved' | 'rejected' }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [sure, setSure] = useState(false);
  const [error, setError] = useState('');

  async function call(method: 'PATCH' | 'DELETE', body?: object) {
    setBusy(true); setError('');
    try {
      const r = await fetch('/api/admin/showcase/' + id, { method, headers: { 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
      if (!r.ok) throw new Error();
      router.refresh();
    } catch { setError('That did not work. Try again.'); setSure(false); }
    finally { setBusy(false); }
  }
  const btn = 'inline-flex h-8 items-center rounded-full border border-border px-3 text-[13px] transition-colors hover-fine:bg-surface-hover disabled:opacity-50';
  return (
    <div className="flex flex-wrap items-center gap-2">
      {status !== 'approved' && <button type="button" disabled={busy} onClick={() => call('PATCH', { status: 'approved' })} className={cn(btn, 'border-text-primary bg-text-primary text-surface hover-fine:bg-text-primary hover-fine:opacity-90')}>Approve</button>}
      {status === 'pending' && <button type="button" disabled={busy} onClick={() => call('PATCH', { status: 'rejected' })} className={btn}>Reject</button>}
      {status === 'approved' && <button type="button" disabled={busy} onClick={() => call('PATCH', { status: 'pending' })} className={btn}>Hide</button>}
      {status === 'rejected' && <button type="button" disabled={busy} onClick={() => call('PATCH', { status: 'pending' })} className={btn}>Put back</button>}
      <button type="button" disabled={busy} onClick={() => (sure ? call('DELETE') : setSure(true))} onBlur={() => setSure(false)} className={cn(btn, sure && 'border-red-500 text-red-500')}>{sure ? 'Delete for good?' : 'Delete'}</button>
      {busy && <Loader2 size={14} className="animate-spin text-text-muted" />}
      {error && <span role="alert" className="text-[12px] text-red-500">{error}</span>}
    </div>
  );
}

/** The owner adds a site: its name, picture and description are read live from the address, and it is approved at once. */
export function AddSiteForm({ options }: { options: Option[] }) {
  const router = useRouter();
  const [url, setUrl] = useState('');
  const [name, setName] = useState('');
  const [chosen, setChosen] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [ok, setOk] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setMessage(''); setOk(false);
    try {
      const r = await fetch('/api/admin/showcase', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ url, name, components: chosen }) });
      const d = await r.json();
      if (d.ok) { setOk(true); setMessage('Added and approved: ' + d.site.name); setUrl(''); setName(''); setChosen([]); router.refresh(); }
      else setMessage(d.errors?.url ?? d.errors?.name ?? d.message ?? 'That did not work.');
    } catch { setMessage('That did not work. Check your connection.'); }
    finally { setBusy(false); }
  }
  const field = 'h-10 w-full rounded-xl border border-border bg-transparent px-3 text-[14px] outline-none placeholder:text-text-muted focus:border-text-primary';
  return (
    <form onSubmit={submit} className="grid gap-3 md:grid-cols-[1.3fr_1fr_1fr_auto] md:items-end">
      <label className="text-[13px]"><span className="mb-1 block text-text-muted">Link of site</span><input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="yourname.com" className={field} required /></label>
      <label className="text-[13px]"><span className="mb-1 block text-text-muted">Name (optional)</span><input value={name} onChange={(e) => setName(e.target.value.slice(0, 60))} placeholder="Read from the site" maxLength={60} className={field} /></label>
      <div className="text-[13px]"><span className="mb-1 block text-text-muted">Components (optional)</span><ComponentPicker options={options} value={chosen} onChange={setChosen} /></div>
      <button type="submit" disabled={busy || !url.trim()} className="press inline-flex h-10 items-center justify-center gap-2 rounded-full bg-text-primary px-5 text-[13px] font-medium text-surface disabled:opacity-50">{busy && <Loader2 size={14} className="animate-spin" />}Read and add</button>
      {message && <p role="status" className={cn('text-[13px] md:col-span-4', ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500')}>{message}</p>}
    </form>
  );
}
