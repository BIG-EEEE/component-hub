'use client';
import { Blocks, LayoutDashboard, PlugZap, ChevronsUpDown } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { Mark } from '../Mark';
import { cn } from '@/lib/cn';
import { site } from '@/site.config';

export type SourceCount = { id: string; label: string; count: number; live: boolean };

function Item({ href, icon: Icon, label, active, count, soon }: { href?: string; icon?: any; label: string; active?: boolean; count?: number; soon?: boolean }) {
  const cls = cn('press flex h-8 items-center gap-2.5 rounded-lg px-2.5 text-[14px]',
    active ? 'bg-surface-hover text-text-primary' : 'text-text-secondary hover:bg-surface-hover/60 hover:text-text-primary',
    soon && 'pointer-events-none');
  const body = (<>
    {Icon && <Icon size={16} strokeWidth={1.6} className="shrink-0" />}
    <span className="flex-1 truncate">{label}</span>
    {soon ? <span className="mono-label">soon</span> : count !== undefined && <span className="tnum text-[12px] text-text-muted">{count}</span>}
  </>);
  return href && !soon ? <Link href={href} className={cls} aria-current={active ? 'page' : undefined}>{body}</Link> : <div className={cls}>{body}</div>;
}

function Nav({ sources, onNavigate }: { sources: SourceCount[]; onNavigate?: () => void }) {
  const path = usePathname();
  const params = useSearchParams();
  const src = params.get('source');
  return (
    <nav className="flex flex-1 flex-col gap-5 overflow-y-auto px-3 pb-4" onClick={onNavigate}>
      <div className="flex flex-col gap-0.5">
        <Item href="/" icon={LayoutDashboard} label="Overview" active={path === '/'} />
        <Item href="/components" icon={Blocks} label="Components" active={path.startsWith('/components') && !src} />
      </div>
      <div className="flex flex-col gap-0.5">
        <p className="px-2.5 pb-1 text-[12px] text-text-muted">Sources</p>
        {sources.map((s) => (
          <Item key={s.id} href={`/components?source=${s.id}`} label={s.label} count={s.live ? s.count : undefined} soon={!s.live}
            active={path.startsWith('/components') && src === s.id} />
        ))}
      </div>
      <div className="flex flex-col gap-0.5">
        <p className="px-2.5 pb-1 text-[12px] text-text-muted">Connect</p>
        <Item href="/mcp" icon={PlugZap} label="MCP server" active={path === '/mcp'} />
      </div>
    </nav>
  );
}

export function Sidebar({ sources, onNavigate }: { sources: SourceCount[]; onNavigate?: () => void }) {
  return (
    <div className="flex h-full flex-col">
      <div className="p-3">
        <div className="flex h-10 items-center gap-2.5 rounded-lg px-2">
          <Mark />
          <span className="flex-1 truncate text-[14px] font-medium tracking-[-0.01em]">{site.name}</span>
          <ChevronsUpDown size={14} className="text-text-subtle" strokeWidth={1.6} />
        </div>
      </div>
      <Suspense fallback={<div className="flex-1" />}><Nav sources={sources} onNavigate={onNavigate} /></Suspense>
      <div className="border-t border-border p-3">
        <div className="flex items-center gap-2.5 rounded-lg px-2 py-1.5">
          <span className="grid size-7 place-items-center rounded-full bg-surface-hover text-[12px] font-medium">{site.owner.slice(0, 1)}</span>
          <div className="min-w-0 leading-tight">
            <p className="truncate text-[13px]">{site.owner}</p>
            <p className="truncate text-[12px] text-text-muted">{site.ownerHandle}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
