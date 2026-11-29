'use client';
import { CornerDownLeft, Search } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';

export type PaletteItem = { id: string; label: string; hint: string; href: string };

/** ⌘K / Ctrl+K. Opens instantly: no animation on a keyboard-initiated action (it is used hundreds of times a day). */
export function CommandPalette({ items }: { items: PaletteItem[] }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [i, setI] = useState(0);
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setOpen((o) => !o); }
      if (e.key === 'Escape') setOpen(false);
    };
    const onOpen = () => setOpen(true);
    window.addEventListener('keydown', onKey);
    window.addEventListener('open-palette', onOpen);
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('open-palette', onOpen); };
  }, []);
  useEffect(() => { if (open) { setQ(''); setI(0); requestAnimationFrame(() => input.current?.focus()); } }, [open]);

  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    return (s ? items.filter((x) => (x.label + ' ' + x.hint).toLowerCase().includes(s)) : items).slice(0, 9);
  }, [q, items]);
  useEffect(() => setI(0), [q]);

  const go = (it?: PaletteItem) => { if (!it) return; setOpen(false); router.push(it.href); };
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-start justify-center glass-scrim px-4 pt-[14vh]" onMouseDown={() => setOpen(false)}>
      <div role="dialog" aria-label="Search" onMouseDown={(e) => e.stopPropagation()}
        className="w-[min(720px,calc(100vw-2rem))] popup-panel overflow-hidden rounded-2xl">
        <div className="flex items-center gap-2.5 border-b border-border px-4">
          <Search size={16} className="text-text-muted" strokeWidth={1.6} />
          <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search components, pages…"
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') { e.preventDefault(); setI((x) => Math.min(x + 1, results.length - 1)); }
              if (e.key === 'ArrowUp') { e.preventDefault(); setI((x) => Math.max(x - 1, 0)); }
              if (e.key === 'Enter') go(results[i]);
            }}
            className="h-12 flex-1 bg-transparent text-[14px] outline-none placeholder:text-text-subtle" />
          <kbd className="mono-label rounded border border-border px-1.5 py-0.5">esc</kbd>
        </div>
        <ul className="no-scrollbar max-h-[min(460px,60dvh)] overflow-y-auto p-1.5">
          {results.length === 0 && <li className="px-3 py-8 text-center text-[13px] text-text-muted">Nothing matches “{q}”.</li>}
          {results.map((r, n) => (
            <li key={r.id}>
              <button onMouseEnter={() => setI(n)} onClick={() => go(r)}
                className={'flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-[14px] ' + (n === i ? 'bg-surface-hover' : '')}>
                <span>{r.label}</span>
                <span className="flex items-center gap-2 text-[12px] text-text-muted">{r.hint}{n === i && <CornerDownLeft size={12} />}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
