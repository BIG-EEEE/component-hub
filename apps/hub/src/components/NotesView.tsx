'use client';
import { ArrowLeft, Pin, PinOff, Search, SquarePen, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { cn } from '@/lib/cn';

/** Notes in the style of Apple Notes: a searchable list on the left, the note on the right, one line becomes the title.
 *  Stored in this browser only (localStorage key `hub:notes`), like Collections. */
type Note = { id: string; body: string; updated: number; pinned?: boolean };
const KEY = 'hub:notes';

const titleOf = (b: string) => b.split('\n').find((l) => l.trim())?.trim().slice(0, 80) || 'New note';
const snippetOf = (b: string) => b.split('\n').filter((l) => l.trim()).slice(1).join(' ').slice(0, 90) || 'No additional text';
function when(t: number) {
  const d = new Date(t), now = new Date();
  if (d.toDateString() === now.toDateString()) return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
}
const uid = () => Math.random().toString(36).slice(2, 10);

export function NotesView() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [ready, setReady] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const area = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || '[]') as Note[];
      setNotes(raw);
      if (raw.length && window.matchMedia('(min-width: 768px)').matches) setOpenId([...raw].sort((a, b) => b.updated - a.updated)[0].id);
    } catch { /* corrupt value: start empty */ }
    setReady(true);
  }, []);
  useEffect(() => { if (ready) localStorage.setItem(KEY, JSON.stringify(notes)); }, [notes, ready]);

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return notes
      .filter((n) => !s || n.body.toLowerCase().includes(s))
      .sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || b.updated - a.updated);
  }, [notes, q]);
  const current = notes.find((n) => n.id === openId) ?? null;

  const add = () => {
    const n: Note = { id: uid(), body: '', updated: Date.now() };
    setNotes((p) => [n, ...p]); setQ(''); setOpenId(n.id);
    requestAnimationFrame(() => area.current?.focus());
  };
  const edit = (id: string, body: string) => setNotes((p) => p.map((n) => (n.id === id ? { ...n, body, updated: Date.now() } : n)));
  const pin = (id: string) => setNotes((p) => p.map((n) => (n.id === id ? { ...n, pinned: !n.pinned } : n)));
  const del = (id: string) => { setNotes((p) => p.filter((n) => n.id !== id)); setOpenId(null); };

  return (
    <div className="flex h-[calc(100dvh-13rem)] min-h-[440px] overflow-hidden rounded-xl border border-border bg-panel">
      <section className={cn('flex w-full flex-col border-border md:w-[300px] md:shrink-0 md:border-r', current && 'max-md:hidden')}>
        <div className="flex items-center gap-2 p-3">
          <label className="flex h-9 flex-1 items-center gap-2 rounded-lg bg-surface-hover/70 px-2.5 text-text-muted">
            <Search size={15} strokeWidth={1.6} aria-hidden />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search notes" aria-label="Search notes"
              className="w-full bg-transparent text-[14px] text-text-primary outline-none placeholder:text-text-muted" />
          </label>
          <button type="button" onClick={add} aria-label="New note" className="press grid size-9 place-items-center rounded-lg text-text-secondary hover-fine:bg-surface-hover/70 hover-fine:text-text-primary">
            <SquarePen size={17} strokeWidth={1.6} />
          </button>
        </div>
        <ul className="min-h-0 flex-1 overflow-y-auto px-2 pb-2">
          {ready && shown.length === 0 && (
            <li className="px-3 py-10 text-center text-[13px] text-text-muted">{q ? 'No notes match.' : 'No notes yet. Tap the pencil to write one.'}</li>
          )}
          {shown.map((n) => (
            <li key={n.id}>
              <button type="button" onClick={() => setOpenId(n.id)}
                className={cn('press w-full rounded-lg px-3 py-2 text-left', n.id === openId ? 'bg-surface-hover' : 'hover-fine:bg-surface-hover/60')}>
                <span className="flex items-center gap-1.5 text-[14px] font-medium text-text-primary">
                  {n.pinned && <Pin size={12} strokeWidth={1.8} className="shrink-0 text-text-muted" aria-label="Pinned" />}
                  <span className="truncate">{titleOf(n.body)}</span>
                </span>
                <span className="mt-0.5 flex gap-2 text-[12.5px] text-text-muted">
                  <span className="tnum shrink-0">{when(n.updated)}</span>
                  <span className="truncate">{snippetOf(n.body)}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
        <p className="tnum border-t border-border px-3 py-2 text-center text-[12px] text-text-muted">{notes.length} {notes.length === 1 ? 'note' : 'notes'}</p>
      </section>

      <section className={cn('flex min-w-0 flex-1 flex-col', !current && 'max-md:hidden')}>
        {current ? (
          <>
            <div className="flex h-12 items-center gap-1 border-b border-border px-2">
              <button type="button" onClick={() => setOpenId(null)} aria-label="Back to notes" className="press grid size-9 place-items-center rounded-lg text-text-secondary md:hidden">
                <ArrowLeft size={18} strokeWidth={1.6} />
              </button>
              <p className="tnum flex-1 px-2 text-center text-[12px] text-text-muted">{new Date(current.updated).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</p>
              <button type="button" onClick={() => pin(current.id)} aria-label={current.pinned ? 'Unpin note' : 'Pin note'} className="press grid size-9 place-items-center rounded-lg text-text-secondary hover-fine:bg-surface-hover/70">
                {current.pinned ? <PinOff size={16} strokeWidth={1.6} /> : <Pin size={16} strokeWidth={1.6} />}
              </button>
              <button type="button" onClick={() => del(current.id)} aria-label="Delete note" className="press grid size-9 place-items-center rounded-lg text-text-secondary hover-fine:bg-surface-hover/70 hover-fine:text-red-500">
                <Trash2 size={16} strokeWidth={1.6} />
              </button>
            </div>
            <textarea ref={area} value={current.body} onChange={(e) => edit(current.id, e.target.value)} aria-label="Note"
              placeholder="Start typing. The first line is the title."
              className="min-h-0 flex-1 resize-none bg-transparent px-5 py-4 text-[15px] leading-relaxed text-text-primary outline-none placeholder:text-text-muted" />
          </>
        ) : (
          <div className="m-auto px-6 text-center text-[13px] text-text-muted">Pick a note, or tap the pencil to write a new one.</div>
        )}
      </section>
    </div>
  );
}
