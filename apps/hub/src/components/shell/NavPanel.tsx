'use client';
import { Activity, Bookmark, Briefcase, Cable, ChevronDown, Handshake, House, PanelLeft, Palette, Plus, Shapes, Telescope, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState, type ReactNode } from 'react';
import { Mark } from '../Mark';
import { Avatar } from './ProfileMenu';
import { cn } from '@/lib/cn';
import { site } from '@/site.config';

export type SourceCount = { id: string; label: string; count: number; live: boolean };
export type CategoryCount = { name: string; count: number };

const row = 'press relative flex h-10 w-full shrink-0 items-center gap-3 rounded-lg px-2.5 text-[14px] outline-none';
const idle = 'text-text-secondary hover-fine:bg-surface-hover/70 hover-fine:text-text-primary';
const on = 'bg-surface-hover font-medium text-text-primary';

function Count({ n }: { n: number | string }) {
  return <span className="tnum rounded-md px-1.5 text-[12px] text-text-muted">{n}</span>;
}

function Brand({ collapsed }: { collapsed: boolean }) {
  const [first, ...rest] = site.name.split(' ');
  return (
    <div className="flex h-14 shrink-0 items-center gap-2.5 px-4">
      <Mark size={28} />
      {!collapsed && (
        <div className="flex items-center gap-2 whitespace-nowrap text-[15px] font-semibold tracking-tight">
          <span>{first}</span>
          {rest.length > 0 && <><span className="h-4 w-px bg-border" aria-hidden /><span className="font-medium text-text-muted">{rest.join(' ')}</span></>}
        </div>
      )}
    </div>
  );
}

function Group({ icon, label, active, collapsed, defaultOpen, count, children }: { icon: ReactNode; label: string; active: boolean; collapsed: boolean; defaultOpen: boolean; count?: number; children: ReactNode }) {
  const [open, setOpen] = useState(defaultOpen);
  useEffect(() => { if (active) setOpen(true); }, [active]);
  return (
    <div>
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} title={collapsed ? label : undefined} className={cn(row, active ? on : idle, collapsed && 'justify-center px-0')}>
        <span className="shrink-0 [&>svg]:size-[18px]">{icon}</span>
        {!collapsed && <><span className="flex-1 truncate text-left">{label}</span>{count !== undefined && <Count n={count} />}<ChevronDown size={15} strokeWidth={1.6} className={cn('shrink-0 text-text-muted transition-transform duration-200', open && 'rotate-180')} /></>}
      </button>
      {open && !collapsed && <div className="ml-[19px] mt-0.5 space-y-0.5 border-l border-border py-0.5 pl-3">{children}</div>}
    </div>
  );
}

function Child({ href, label, count, active, soon }: { href?: string; label: string; count?: number; active?: boolean; soon?: boolean }) {
  const cls = cn('press relative flex h-9 w-full shrink-0 items-center gap-2 rounded-lg px-2.5 text-[13px] outline-none', active ? on : idle, soon && 'pointer-events-none text-text-muted');
  const body = <><span className="flex-1 truncate">{label}</span>{soon ? <span className="text-[12px] text-text-muted">Soon</span> : count !== undefined && <Count n={count} />}</>;
  return href && !soon ? <Link href={href} className={cls} aria-current={active ? 'page' : undefined}>{body}</Link> : <div className={cls}>{body}</div>;
}

type NavProps = { sources: SourceCount[]; categories: CategoryCount[]; collapsed: boolean; onNavigate?: () => void };

/** The sidebar links. `source` and `category` come from the URL's query; on the server (before the browser reports them) they are null, so the links are still in the static HTML. */
function NavInner({ sources, categories, collapsed, onNavigate, path, source, category, topic }: NavProps & { path: string; source: string | null; category: string | null; topic: string | null }) {
  const inComponents = path.startsWith('/components');
  const total = categories.reduce((a, c) => a + c.count, 0);
  const flat = (href: string, icon: ReactNode, label: string, active: boolean) => (
    <Link href={href} title={collapsed ? label : undefined} aria-current={active ? 'page' : undefined} className={cn(row, active ? on : idle, collapsed && 'justify-center px-0')}>
      <span className="shrink-0 [&>svg]:size-[18px]">{icon}</span>{!collapsed && <span className="flex-1 truncate">{label}</span>}
    </Link>
  );
  return (
    <nav className="flex flex-1 flex-col gap-1.5 overflow-y-auto px-3 py-3 [scrollbar-width:none]" onClick={(e) => { if (onNavigate && (e.target as HTMLElement).closest('a')) onNavigate(); }}>
      {flat('/', <House strokeWidth={1.6} />, 'Dashboard', path === '/')}
      <Group icon={<Shapes strokeWidth={1.6} />} label="Components" active={inComponents && !source} collapsed={collapsed} defaultOpen={inComponents} count={total}>
        <Child href="/components" label="All components" count={total} active={path === '/components' && !category && !source} />
        {categories.map((c) => <Child key={c.name} href={`/components?category=${encodeURIComponent(c.name)}`} label={c.name} count={c.count} active={inComponents && category === c.name} />)}
      </Group>

      {!collapsed ? <p className="mt-4 px-2.5 pb-1 text-[12px] text-text-muted">Sources</p> : <div className="mx-2.5 my-2 h-px bg-border" />}
      {!collapsed && (
        <div className="space-y-1">
          {sources.map((s) => <Child key={s.id} href={`/components?source=${s.id}`} label={s.label} count={s.live ? s.count : undefined} soon={!s.live} active={inComponents && source === s.id} />)}
        </div>
      )}

      {!collapsed ? <p className="mt-4 px-2.5 pb-1 text-[12px] text-text-muted">Resources</p> : <div className="mx-2.5 my-2 h-px bg-border" />}
      {flat('/collections', <Bookmark strokeWidth={1.6} />, 'Collections', path === '/collections')}
      {flat('/themes', <Palette strokeWidth={1.6} />, 'Themes', path === '/themes')}
      {flat('/icons', <Shapes strokeWidth={1.6} />, 'Icons', path === '/icons')}
      {flat('/references', <Telescope strokeWidth={1.6} />, 'References', path === '/references')}
      {flat('/mcp', <Cable strokeWidth={1.6} />, 'MCP server', path === '/mcp')}
      {flat('/status', <Activity strokeWidth={1.6} />, 'Status', path === '/status')}

      {!collapsed ? <p className="mt-4 px-2.5 pb-1 text-[12px] text-text-muted">Work with us</p> : <div className="mx-2.5 my-2 h-px bg-border" />}
      {flat('/contact?topic=hire', <Briefcase strokeWidth={1.6} />, 'Hire us', path === '/contact' && topic === 'hire')}
      {flat('/contact?topic=work', <Handshake strokeWidth={1.6} />, 'Work with us', path === '/contact' && topic === 'work')}
      {flat('/feature', <Plus strokeWidth={1.6} />, 'Feature a website', path === '/feature')}
    </nav>
  );
}

function Nav(props: NavProps) {
  const params = useSearchParams();
  return <NavInner {...props} path={usePathname()} source={params.get('source')} category={params.get('category')} topic={params.get('topic')} />;
}
/** Shown until the query string is known: same links, rendered on the server so crawlers and no-JS visitors get them. */
function NavFallback(props: NavProps) {
  return <NavInner {...props} path={usePathname()} source={null} category={null} topic={null} />;
}

/** The sidebar, after Keel AI: brand, grouped navigation with counts, the signed-in person and the collapse control. */
export function NavPanel({ sources, categories, collapsed, onToggle, onNavigate, mobile }: { sources: SourceCount[]; categories: CategoryCount[]; collapsed: boolean; onToggle: () => void; onNavigate?: () => void; mobile?: boolean }) {
  return (
    <div className="flex h-full flex-col">
      <Brand collapsed={collapsed} />
      <Suspense fallback={<NavFallback sources={sources} categories={categories} collapsed={collapsed} onNavigate={onNavigate} />}><Nav sources={sources} categories={categories} collapsed={collapsed} onNavigate={onNavigate} /></Suspense>
      <div className="border-t border-border p-2">
        <div className={cn('flex h-12 items-center gap-3 rounded-lg px-1.5', collapsed && 'justify-center px-0')}>
          <Avatar size={32} />
          {!collapsed && <span className="min-w-0"><span className="block truncate text-[14px] font-medium">{site.owner}</span><span className="block truncate text-[12px] text-text-muted">{site.ownerHandle}</span></span>}
        </div>
        <button type="button" onClick={onToggle} title={mobile ? 'Close' : collapsed ? 'Expand sidebar (Ctrl B)' : 'Collapse sidebar (Ctrl B)'} aria-label={mobile ? 'Close navigation' : collapsed ? 'Expand sidebar' : 'Collapse sidebar'} className={cn(row, idle, collapsed && 'justify-center px-0')}>
          <span className="shrink-0">{mobile ? <X size={18} strokeWidth={1.6} /> : <PanelLeft size={18} strokeWidth={1.6} />}</span>
          {!collapsed && <><span className="flex-1 text-left">{mobile ? 'Close' : 'Collapse'}</span>{!mobile && <kbd className="mono-label rounded border border-border px-1.5 py-px">Ctrl B</kbd>}</>}
        </button>
      </div>
    </div>
  );
}
