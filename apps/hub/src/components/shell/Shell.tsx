'use client';
import { useEffect, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { Sidebar, type SourceCount } from './Sidebar';
import { Topbar } from './Topbar';
import { CommandPalette, type PaletteItem } from './CommandPalette';

export function Shell({ sources, palette, children }: { sources: SourceCount[]; palette: PaletteItem[]; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[240px_1fr]">
      <aside className="sticky top-0 hidden h-dvh border-r border-border lg:block"><Sidebar sources={sources} /></aside>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden" onClick={() => setOpen(false)}>
          <div className="absolute inset-0 bg-black/50" />
          <aside className="relative h-full w-[260px] border-r border-border bg-background" onClick={(e) => e.stopPropagation()}>
            <Sidebar sources={sources} onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      )}
      <div className="min-w-0">
        <Topbar onMenu={() => setOpen(true)} />
        <main className="mx-auto w-full max-w-[1240px] px-4 pb-24 pt-7 lg:px-8 lg:pt-9">{children}</main>
      </div>
      <CommandPalette items={palette} />
    </div>
  );
}
