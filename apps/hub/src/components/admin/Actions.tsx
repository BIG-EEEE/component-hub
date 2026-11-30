'use client';
import { Archive, ArchiveRestore, Eye, EyeOff, Loader2, Play, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/cn';

const btn = 'press inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-surface px-3 text-[13px] text-text-secondary outline-none hover-fine:border-border-hover hover-fine:text-text-primary focus-visible:ring-2 focus-visible:ring-signal disabled:opacity-50';

async function call(url: string, method: string, body?: unknown) {
  const res = await fetch(url, { method, headers: body ? { 'content-type': 'application/json' } : undefined, body: body ? JSON.stringify(body) : undefined });
  const data = (await res.json().catch(() => ({}))) as { error?: string };
  return { ok: res.ok, error: data.error };
}

/** A button that POSTs to an admin endpoint, shows that it is working, then refreshes the page's data. */
export function RunButton({ url, label, working }: { url: string; label: string; working: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  return (
    <span className="inline-flex flex-col items-end gap-1">
      <button type="button" disabled={busy} className={btn} onClick={async () => { setBusy(true); setErr(''); const r = await call(url, 'POST'); setBusy(false); if (r.ok) router.refresh(); else setErr(r.error ?? 'It did not run.'); }}>
        {busy ? <Loader2 size={14} className="animate-spin" /> : <Play size={14} strokeWidth={1.6} />}{busy ? working : label}
      </button>
      {err && <span role="alert" className="text-[12px] text-red-500">{err}</span>}
    </span>
  );
}

/** Forgets the recorded health history. Asks once, inline. */
export function ClearHealthButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [sure, setSure] = useState(false);
  const clear = async () => { setBusy(true); const r = await call('/api/admin/health', 'DELETE'); setBusy(false); setSure(false); if (r.ok) router.refresh(); };
  return sure ? (
    <span className="inline-flex items-center gap-2 text-[13px]">Clear the history?
      <button type="button" disabled={busy} className={cn(btn, 'h-8 border-red-500/40 text-red-500')} onClick={clear}>Yes, clear</button>
      <button type="button" className={cn(btn, 'h-8')} onClick={() => setSure(false)}>Cancel</button>
    </span>
  ) : <button type="button" className={cn(btn, 'h-8')} onClick={() => setSure(true)}><Trash2 size={13} strokeWidth={1.6} />Clear history</button>;
}

/** Marks a message read the first time an admin opens it. */
export function AutoRead({ id, unread }: { id: string; unread: boolean }) {
  const router = useRouter();
  const done = useRef(false);
  useEffect(() => {
    if (!unread || done.current) return;
    done.current = true;
    void call(`/api/admin/messages/${id}`, 'PATCH', { status: 'read' }).then((r) => r.ok && router.refresh());
  }, [id, unread, router]);
  return null;
}

/** Mark read or unread, archive, delete. Delete asks once, inline. */
export function MessageActions({ id, status }: { id: string; status: 'unread' | 'read' | 'archived' }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [sure, setSure] = useState(false);
  const act = async (method: string, body?: unknown, then?: () => void) => { setBusy(true); const r = await call(`/api/admin/messages/${id}`, method, body); setBusy(false); if (r.ok) { then ? then() : router.refresh(); } };
  return (
    <div className="flex flex-wrap items-center gap-2">
      {status === 'unread'
        ? <button type="button" disabled={busy} className={btn} onClick={() => act('PATCH', { status: 'read' })}><Eye size={14} strokeWidth={1.6} /> Mark as read</button>
        : <button type="button" disabled={busy || status === 'archived'} className={btn} onClick={() => act('PATCH', { status: 'unread' })}><EyeOff size={14} strokeWidth={1.6} /> Mark as unread</button>}
      {status === 'archived'
        ? <button type="button" disabled={busy} className={btn} onClick={() => act('PATCH', { status: 'read' })}><ArchiveRestore size={14} strokeWidth={1.6} /> Restore</button>
        : <button type="button" disabled={busy} className={btn} onClick={() => act('PATCH', { status: 'archived' })}><Archive size={14} strokeWidth={1.6} /> Archive</button>}
      {sure ? (
        <span className="inline-flex items-center gap-2 text-[13px]">Delete forever?
          <button type="button" disabled={busy} className={cn(btn, 'border-red-500/40 text-red-500')} onClick={() => act('DELETE', undefined, () => router.push('/admin/messages'))}>Yes, delete</button>
          <button type="button" className={btn} onClick={() => setSure(false)}>Cancel</button>
        </span>
      ) : <button type="button" disabled={busy} className={cn(btn, 'hover-fine:text-red-500')} onClick={() => setSure(true)}><Trash2 size={14} strokeWidth={1.6} /> Delete</button>}
    </div>
  );
}

/** Registers or removes an admin e-mail (owner only; the API enforces it). */
export function AdminsManager({ removable, canManage }: { removable: string[]; canManage: boolean }) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const add = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setMsg(null);
    const r = await call('/api/admin/admins', 'POST', { email });
    setBusy(false);
    if (r.ok) { setEmail(''); setMsg({ ok: true, text: 'Registered. They can now sign in with a code.' }); router.refresh(); } else setMsg({ ok: false, text: r.error ?? 'Could not register that address.' });
  };
  const remove = async (target: string) => { setBusy(true); const r = await call('/api/admin/admins', 'DELETE', { email: target }); setBusy(false); if (r.ok) router.refresh(); else setMsg({ ok: false, text: r.error ?? 'Could not remove.' }); };
  if (!canManage) return <p className="text-[13px] text-text-muted">Only the owner can register or remove admins.</p>;
  return (
    <div>
      <form onSubmit={add} className="flex flex-wrap gap-2">
        <label htmlFor="new-admin" className="sr-only">E-mail to register</label>
        <input id="new-admin" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" className="h-10 min-w-0 flex-1 rounded-lg border border-border bg-surface px-3 text-[14px] outline-none placeholder:text-text-subtle focus:border-text-primary sm:max-w-sm" />
        <button type="submit" disabled={busy || !email.includes('@')} className={cn(btn, 'h-10 bg-accent text-on-accent hover-fine:text-on-accent')}>Register</button>
      </form>
      {msg && <p role="status" className={cn('mt-2 text-[13px]', msg.ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500')}>{msg.text}</p>}
      {removable.length > 0 && (
        <ul className="mt-4 divide-y divide-border rounded-xl border border-border">
          {removable.map((a) => <li key={a} className="flex items-center justify-between gap-3 px-3 py-2 text-[14px]"><span className="truncate">{a}</span><button type="button" disabled={busy} className={cn(btn, 'h-8 hover-fine:text-red-500')} onClick={() => remove(a)}>Remove</button></li>)}
        </ul>
      )}
    </div>
  );
}
