'use client';
import { Moon, PanelLeft, Search, Sun } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { site } from '@/site.config';

const GithubIcon = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.38-3.88-1.38-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.19 1.76 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11 11 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.42-2.69 5.39-5.26 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z"/></svg>
);

export function RoundButton({ label, onClick, href, children }: { label: string; onClick?: () => void; href?: string; children: ReactNode }) {
  const cls = 'press grid size-9 place-items-center rounded-full border border-border text-text-muted outline-none hover-fine:bg-surface-hover hover-fine:text-text-primary';
  return href
    ? <a href={href} target="_blank" rel="noreferrer" aria-label={label} title={label} className={cls}>{children}</a>
    : <button type="button" aria-label={label} title={label} onClick={onClick} className={cls}>{children}</button>;
}

/** The row of round buttons at the top right of every screen, as on Keel AI. On a phone the menu button leads. */
export function TopActions({ onMenu }: { onMenu: () => void }) {
  const [dark, setDark] = useState(true);
  useEffect(() => setDark(document.documentElement.classList.contains('dark')), []);
  const toggle = () => {
    const next = !dark;
    document.documentElement.classList.toggle('dark', next);
    try { localStorage.setItem('theme', next ? 'dark' : 'light'); } catch { /* not remembered */ }
    setDark(next);
  };
  return (
    <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between bg-panel/85 px-4 backdrop-blur-md md:px-5">
      <button type="button" onClick={onMenu} aria-label="Open navigation" className="press grid size-9 place-items-center rounded-lg text-text-muted hover-fine:bg-surface-hover md:invisible">
        <PanelLeft size={20} strokeWidth={1.6} />
      </button>
      <div className="flex items-center gap-2">
        <RoundButton label="Search (Ctrl K)" onClick={() => window.dispatchEvent(new Event('open-palette'))}><Search size={17} strokeWidth={1.6} /></RoundButton>
        <RoundButton label="GitHub" href={site.github}><GithubIcon /></RoundButton>
        <RoundButton label={dark ? 'Switch to light theme' : 'Switch to dark theme'} onClick={toggle}>{dark ? <Sun size={17} strokeWidth={1.6} /> : <Moon size={17} strokeWidth={1.6} />}</RoundButton>
        <span className="grid size-9 place-items-center rounded-full bg-accent text-[13px] font-semibold text-on-accent" aria-label={site.owner} title={site.owner}>{site.owner.slice(0, 1)}</span>
      </div>
    </header>
  );
}
