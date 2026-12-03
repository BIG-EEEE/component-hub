'use client';
import { Activity, Globe, Inbox, LayoutDashboard, ListChecks, LogOut, PanelLeft, Plug, Search, Settings, Sparkles, TrendingUp, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { ThemeToggle } from '@hub/registry/motion/theme-toggle';
import { Mark } from '@/components/Mark';
import { cn } from '@/lib/cn';
import { site } from '@/site.config';

const EXPANDED = 248;
const COLLAPSED = 68;
const row = 'press relative flex h-9 w-full items-center gap-3 rounded-lg px-2.5 text-[14px] outline-none';
const idle = 'text-text-secondary hover-fine:bg-surface-hover/70 hover-fine:text-text-primary';
const on = 'bg-surface-hover font-medium text-text-primary';

const NAV = [
  { group: null, items: [{ href: '/admin', label: 'Overview', icon: LayoutDashboard }] },
  { group: 'Search', items: [
    { href: '/admin/seo', label: 'SEO Analytics', icon: TrendingUp },
    { href: '/admin/search', label: 'Search Performance', icon: Search },
    { href: '/admin/technical', label: 'Technical SEO', icon: ListChecks },
    { href: '/admin/geo', label: 'AI Search & GEO', icon: Sparkles },
  ] },
  { group: 'Operations', items: [
    { href: '/admin/health', label: 'Site Health', icon: Activity },
    { href: '/admin/messages', label: 'Contact Messages', icon: Inbox, badge: true },
    { href: '/admin/showcase', label: 'Featured sites', icon: Globe, badge: 'pending' },
  ] },
  { group: 'Configuration', items: [
    { href: '/admin/integrations', label: 'Integrations', icon: Plug },
    { href: '/admin/settings', label: 'Settings', icon: Settings },
  ] },
] as const;

function Nav({ collapsed, unread, pending, onNavigate }: { collapsed: boolean; unread: number; pending: number; onNavigate?: () => void }) {
  const path = usePathname();
  const active = (href: string) => (href === '/admin' ? path === '/admin' : path.startsWith(href));
  return (
    <nav aria-label="Admin" className="flex flex-1 flex-col gap-1 overflow-y-auto p-2 [scrollbar-width:none]" onClick={(e) => { if (onNavigate && (e.target as HTMLElement).closest('a')) onNavigate(); }}>
      {NAV.map((g, gi) => (
        <div key={gi} className="flex flex-col gap-1">
          {g.group && (!collapsed ? <p className="mt-4 px-2.5 pb-1 text-[12px] text-text-muted">{g.group}</p> : <div className="mx-2.5 my-2 h-px bg-border" />)}
          {g.items.map((it) => {
            const Icon = it.icon;
            const n = 'badge' in it && it.badge ? (it.badge === 'pending' ? pending : unread) : 0;
            return (
              <Link key={it.href} href={it.href} title={collapsed ? it.label : undefined} aria-current={active(it.href) ? 'page' : undefined} className={cn(row, active(it.href) ? on : idle, collapsed && 'justify-center px-0')}>
                <span className="relative shrink-0 [&>svg]:size-[18px]"><Icon strokeWidth={1.6} />{collapsed && n > 0 && <span className="absolute -right-1 -top-1 size-2 rounded-full bg-red-500" />}</span>
                {!collapsed && <span className="flex-1 truncate">{it.label}</span>}
                {!collapsed && n > 0 && <span className="tnum rounded-full bg-red-500/15 px-1.5 text-[12px] text-red-500">{n}</span>}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

function Panel({ collapsed, unread, pending, email, role, onToggle, onNavigate, mobile }: { collapsed: boolean; unread: number; pending: number; email: string; role: string; onToggle: () => void; onNavigate?: () => void; mobile?: boolean }) {
  const signOut = async () => { await fetch('/api/admin/logout', { method: 'POST' }); window.location.assign('/admin/login'); };
  return (
    <div className="flex h-full flex-col">
      <div className="flex h-14 shrink-0 items-center gap-2.5 px-4">
        <Mark size={28} />
        {!collapsed && <div className="flex items-center gap-2 whitespace-nowrap text-[15px] font-semibold tracking-tight"><span>{site.name.split(' ')[0]}</span><span className="h-4 w-px bg-border" aria-hidden /><span className="font-medium text-text-muted">Admin</span></div>}
      </div>
      <Nav collapsed={collapsed} unread={unread} pending={pending} onNavigate={onNavigate} />
      <div className="border-t border-border p-2">
        <div className={cn('flex h-12 items-center gap-3 rounded-lg px-1.5', collapsed && 'justify-center px-0')}>
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-surface-hover text-[13px] font-medium uppercase" aria-hidden>{email.slice(0, 1)}</span>
          {!collapsed && <span className="min-w-0"><span className="block truncate text-[13px] font-medium">{email}</span><span className="block truncate text-[12px] capitalize text-text-muted">{role}</span></span>}
        </div>
        <button type="button" onClick={signOut} title="Sign out" className={cn(row, idle, collapsed && 'justify-center px-0')}><span className="shrink-0 [&>svg]:size-[18px]"><LogOut strokeWidth={1.6} /></span>{!collapsed && <span className="flex-1 text-left">Sign out</span>}</button>
        <button type="button" onClick={onToggle} title={mobile ? 'Close' : collapsed ? 'Expand sidebar' : 'Collapse sidebar'} aria-label={mobile ? 'Close navigation' : collapsed ? 'Expand sidebar' : 'Collapse sidebar'} className={cn(row, idle, collapsed && 'justify-center px-0')}>
          <span className="shrink-0">{mobile ? <X size={18} strokeWidth={1.6} /> : <PanelLeft size={18} strokeWidth={1.6} />}</span>
          {!collapsed && <span className="flex-1 text-left">{mobile ? 'Close' : 'Collapse'}</span>}
        </button>
      </div>
    </div>
  );
}

/** The admin frame: the same two panels as the public site, a floating sidebar and a main panel on the page ground. */
export function AdminFrame({ email, role, unread, pending = 0, children }: { email: string; role: string; unread: number; pending?: number; children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [open, setOpen] = useState(false);
  const path = usePathname();
  useEffect(() => { try { setCollapsed(localStorage.getItem('nav-collapsed') === '1'); } catch { /* not remembered */ } }, []);
  useEffect(() => setOpen(false), [path]);
  const toggle = () => setCollapsed((c) => { const n = !c; try { localStorage.setItem('nav-collapsed', n ? '1' : '0'); } catch { /* not remembered */ } return n; });

  return (
    <div className="flex min-h-dvh gap-3 md:h-dvh md:p-3">
      <aside className="hidden shrink-0 overflow-hidden rounded-xl border border-border bg-panel transition-[width] duration-200 ease-out md:block motion-reduce:transition-none" style={{ width: collapsed ? COLLAPSED : EXPANDED }}>
        <Panel collapsed={collapsed} unread={unread} pending={pending} email={email} role={role} onToggle={toggle} />
      </aside>
      {open && (
        <div className="fixed inset-0 z-40 md:hidden" onClick={() => setOpen(false)}>
          <div className="absolute inset-0 glass-scrim" />
          <aside className="popup-panel relative m-2 h-[calc(100%-1rem)] w-[280px] max-w-[85vw] overflow-hidden rounded-2xl" onClick={(e) => e.stopPropagation()}>
            <Panel collapsed={false} unread={unread} pending={pending} email={email} role={role} onToggle={() => setOpen(false)} onNavigate={() => setOpen(false)} mobile />
          </aside>
        </div>
      )}
      <div className="relative flex min-w-0 flex-1 flex-col bg-panel md:overflow-hidden md:rounded-xl md:border md:border-border">
        <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between bg-panel px-4 md:px-5">
          <button type="button" onClick={() => setOpen(true)} aria-label="Open navigation" className="press grid size-9 place-items-center rounded-lg text-text-muted hover-fine:bg-surface-hover md:invisible"><PanelLeft size={20} strokeWidth={1.6} /></button>
          <div className="flex items-center gap-2">
            <Link href="/" className="press hidden h-9 items-center rounded-full border border-border px-3.5 text-[13px] text-text-secondary hover-fine:border-border-hover hover-fine:text-text-primary sm:inline-flex">View site</Link>
            <ThemeToggle />
          </div>
        </header>
        <div className="md:min-h-0 md:flex-1 md:overflow-y-auto">
          <main className="admin-flat mx-auto w-full max-w-[1240px] px-4 pb-12 pt-3 md:px-8">{children}</main>
        </div>
      </div>
    </div>
  );
}
