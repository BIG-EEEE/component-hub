'use client';
import { useEffect, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { NavPanel, type CategoryCount, type SourceCount } from './NavPanel';
import { TopActions } from './TopActions';
import { CommandPalette, type PaletteItem } from './CommandPalette';

const EXPANDED = 248;
const COLLAPSED = 68;

/**
 * The frame every screen sits in, after Keel AI's dashboard: a floating sidebar panel and a main panel on the page ground.
 * The page itself never scrolls; the main panel does. Ctrl/Cmd+B collapses the sidebar to an icon rail.
 */
export function AppFrame({ sources, categories, palette, children }: { sources: SourceCount[]; categories: CategoryCount[]; palette: PaletteItem[]; children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const path = usePathname();

  useEffect(() => { try { setCollapsed(localStorage.getItem('nav-collapsed') === '1'); } catch { /* not remembered */ } }, []);
  useEffect(() => setMobileOpen(false), [path]);

  const toggle = () => setCollapsed((c) => { const n = !c; try { localStorage.setItem('nav-collapsed', n ? '1' : '0'); } catch { /* not remembered */ } return n; });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'b' && window.matchMedia('(min-width: 768px)').matches) { e.preventDefault(); toggle(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="flex min-h-dvh gap-3 md:h-dvh md:p-3">
      <aside
        className="hidden shrink-0 overflow-hidden rounded-xl border border-border bg-panel transition-[width] duration-200 ease-out md:block motion-reduce:transition-none"
        style={{ width: collapsed ? COLLAPSED : EXPANDED }}
      >
        <NavPanel sources={sources} categories={categories} collapsed={collapsed} onToggle={toggle} />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 md:hidden" onClick={() => setMobileOpen(false)}>
          <div className="absolute inset-0 glass-scrim" />
          <aside className="popup-panel relative m-2 h-[calc(100%-1rem)] w-[280px] max-w-[85vw] overflow-hidden rounded-2xl" onClick={(e) => e.stopPropagation()}>
            <NavPanel sources={sources} categories={categories} collapsed={false} onToggle={() => setMobileOpen(false)} onNavigate={() => setMobileOpen(false)} mobile />
          </aside>
        </div>
      )}

      <div className="relative flex min-w-0 flex-1 flex-col bg-panel md:overflow-hidden md:rounded-xl md:border md:border-border">
        <TopActions onMenu={() => setMobileOpen(true)} />
        <div className="md:min-h-0 md:flex-1 md:overflow-y-auto">
          <main className="mx-auto w-full max-w-[1240px] px-4 pb-12 pt-3 md:px-8">{children}</main>
        </div>
      </div>
      <CommandPalette items={palette} />
    </div>
  );
}
