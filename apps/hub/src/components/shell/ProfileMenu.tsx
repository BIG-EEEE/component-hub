'use client';
import { BadgeCheck, Bookmark, FolderKanban, Info, Mail, MessagesSquare, Plus, ToggleLeft } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useSaved } from '@/lib/collections';
import { cn } from '@/lib/cn';
import { site } from '@/site.config';

/** The owner's photo in a ring. The ring is the same on the button and in the menu header. */
export function Avatar({ size, ring = false, className }: { size: number; ring?: boolean; className?: string }) {
  const img = (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/profile.jpg" alt={site.owner} width={size} height={size} className="size-full rounded-full object-cover" draggable={false} />
  );
  if (!ring) return <span className={cn('block shrink-0 overflow-hidden rounded-full', className)} style={{ width: size, height: size }}>{img}</span>;
  return (
    <span className={cn('block shrink-0 rounded-full p-[2.5px]', className)} style={{ width: size, height: size, background: 'conic-gradient(from 200deg, #f9a8d4, #fb923c, #fbbf24, #f9a8d4)' }}>
      <span className="block size-full rounded-full bg-panel p-[2px]">{img}</span>
    </span>
  );
}

const item = 'press flex h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-[14px] text-text-primary outline-none focus-visible:bg-surface-hover hover-fine:bg-surface-hover';

/** Buy Me a Coffee's mark on its brand yellow. */
const CoffeeMark = () => (
  <span className="grid size-[22px] place-items-center rounded-md" style={{ background: '#FFDD00' }}>
    <span aria-hidden className="size-3.5 bg-black" style={{ maskImage: 'url(/clients/buymeacoffee.svg)', WebkitMaskImage: 'url(/clients/buymeacoffee.svg)', maskSize: 'contain', WebkitMaskSize: 'contain', maskRepeat: 'no-repeat', WebkitMaskRepeat: 'no-repeat', maskPosition: 'center', WebkitMaskPosition: 'center' }} />
  </span>
);

function Row({ icon, label, chip, href, external, onClick, disabled }: { icon: ReactNode; label: string; chip?: ReactNode; href?: string; external?: boolean; onClick?: (e: React.MouseEvent) => void; disabled?: boolean }) {
  const body = <><span className="grid size-5 shrink-0 place-items-center text-text-secondary [&>svg]:size-[18px]">{icon}</span><span className="flex-1 truncate">{label}</span>{chip}</>;
  if (disabled) return <div role="menuitem" aria-disabled="true" tabIndex={-1} className={item + ' cursor-default opacity-60'}>{body}</div>;
  if (href && external) return <a role="menuitem" href={href} target="_blank" rel="noreferrer" className={item}>{body}</a>;
  if (href) return <Link role="menuitem" href={href} className={item} onClick={onClick}>{body}</Link>;
  return <button role="menuitem" type="button" className={item} onClick={onClick}>{body}</button>;
}

const chipCls = 'tnum rounded-full bg-surface-hover px-2 py-0.5 text-[12px] text-text-secondary';

/** The avatar button in the top bar and the menu it opens: who you are, your saved list, projects, theme and help. */
export function ProfileMenu({ dark, onToggleTheme }: { dark: boolean; onToggleTheme: (origin?: { x: number; y: number }) => void }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const { saved, ready } = useSaved();

  const close = (focus = false) => { setOpen(false); if (focus) btn.current?.focus(); };

  useEffect(() => {
    if (!open) return;
    root.current?.querySelector<HTMLElement>('[role=menuitem]')?.focus();
    const away = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [open]);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') { e.stopPropagation(); close(true); return; }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp' && e.key !== 'Home' && e.key !== 'End') return;
    const items = [...(root.current?.querySelectorAll<HTMLElement>('[role=menuitem]') ?? [])];
    if (!items.length) return;
    e.preventDefault();
    const i = items.indexOf(document.activeElement as HTMLElement);
    const next = e.key === 'Home' ? 0 : e.key === 'End' ? items.length - 1 : (i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
    items[next].focus();
  };

  return (
    <div ref={root} className="relative" onKeyDown={onKey}>
      <button ref={btn} type="button" aria-haspopup="menu" aria-expanded={open} aria-label={`${site.owner}: open profile menu`} onClick={() => setOpen((o) => !o)}
        className="press block size-9 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-signal">
        <Avatar size={36} />
      </button>
      {open && (
        <div role="menu" aria-label="Profile" className="popup-panel absolute right-0 top-[calc(100%+10px)] z-30 w-[300px] rounded-[22px] p-2">
          <div className="mb-1 flex items-center justify-between gap-3 rounded-2xl border border-border/60 px-4 py-3.5">
            <div className="min-w-0">
              <p className="truncate text-[16px] font-semibold leading-tight">{site.owner}</p>
              <p className="mt-0.5 truncate text-[13px] text-text-muted">{site.ownerHandle}</p>
            </div>
            <Avatar size={52} ring />
          </div>
          <Row icon={<BadgeCheck strokeWidth={1.6} />} label="About me" href="/about" onClick={() => close()} />
          <Row icon={<FolderKanban strokeWidth={1.6} />} label="Projects" href="/projects" onClick={() => close()} />
          <Row icon={<Mail strokeWidth={1.6} />} label="Contact" href="/contact" onClick={() => close()} />
          <Row icon={<Bookmark strokeWidth={1.6} />} label="Collections" href="/collections" onClick={() => close()} chip={ready && saved.length > 0 ? <span className={chipCls}>{saved.length}</span> : undefined} />
          <Row icon={<CoffeeMark />} label="Buy me a coffee" href={site.support || undefined} external={Boolean(site.support)} disabled={!site.support}
            chip={site.support ? <span className={chipCls}>$2</span> : <span className={chipCls}>Soon</span>} />
          <div className="mx-2 my-1.5 h-px bg-border/70" role="separator" />
          <Row icon={<MessagesSquare strokeWidth={1.6} />} label="Community" href={site.github} external chip={<span className="grid size-6 place-items-center rounded-full bg-surface-hover text-text-secondary"><Plus size={14} strokeWidth={1.8} /></span>} />
          <Row icon={<ToggleLeft strokeWidth={1.6} />} label="Theme" onClick={(e) => onToggleTheme({ x: e.clientX, y: e.clientY })} chip={<span className={chipCls}>{dark ? "Dark" : "Light"}</span>} />
          <Row icon={<Info strokeWidth={1.6} />} label="MCP server" href="/mcp" onClick={() => close()} />
        </div>
      )}
    </div>
  );
}
