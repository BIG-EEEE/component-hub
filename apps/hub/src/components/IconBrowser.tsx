'use client';
import { useMemo, useState } from 'react';
import { Check, Copy, Download, Search } from 'lucide-react';
import { ICON_CATEGORIES, icons, type NexxIconData } from '@hub/registry/icons';

const svgOf = (i: NexxIconData, size = 24) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${i.paths.map((d) => `<path d="${d}"/>`).join('')}</svg>`;

function Glyph({ icon, size = 24 }: { icon: NexxIconData; size?: number }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {icon.paths.map((d, i) => <path key={i} d={d} />)}
    </svg>
  );
}

/** Browse, search and copy the 300 NexxBuild icons. */
export function IconBrowser() {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<string>('All');
  const [sel, setSel] = useState<NexxIconData>(icons[0]!);
  const [copied, setCopied] = useState('');
  const list = useMemo(() => icons.filter((i) => (cat === 'All' || i.category === cat) && (!q || i.name.includes(q.trim().toLowerCase().replace(/\s+/g, '-')))), [q, cat]);

  const copy = async (what: string, text: string) => {
    try { await navigator.clipboard.writeText(text); setCopied(what); setTimeout(() => setCopied(''), 1400); } catch { /* clipboard blocked */ }
  };
  const download = () => {
    const url = URL.createObjectURL(new Blob([svgOf(sel)], { type: 'image/svg+xml' }));
    const a = document.createElement('a'); a.href = url; a.download = sel.name + '.svg'; a.click(); URL.revokeObjectURL(url);
  };
  const btn = 'press inline-flex h-9 items-center gap-1.5 rounded-full border border-border px-4 text-[13px] hover-fine:bg-surface-hover';

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-3">
          <label className="relative block min-w-[220px] flex-1">
            <span className="sr-only">Search icons</span>
            <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted" aria-hidden="true" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${icons.length} icons`} className="h-10 w-full rounded-full border border-border bg-surface pl-10 pr-4 text-[14px] outline-none focus-visible:border-border-hover" />
          </label>
          <p className="text-[13px] text-text-muted" aria-live="polite">{list.length} icons</p>
        </div>
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Category">
          {['All', ...ICON_CATEGORIES].map((c) => (
            <button key={c} type="button" onClick={() => setCat(c)} aria-pressed={cat === c} className={'press h-8 rounded-full border px-3.5 text-[13px] ' + (cat === c ? 'border-transparent bg-accent text-on-accent' : 'border-border text-text-secondary hover-fine:bg-surface-hover')}>{c}</button>
          ))}
        </div>
        <ul className="mt-5 grid grid-cols-[repeat(auto-fill,minmax(84px,1fr))] gap-2">
          {list.map((i) => (
            <li key={i.name}>
              <button type="button" onClick={() => setSel(i)} aria-pressed={sel.name === i.name} title={i.name}
                className={'press flex h-[84px] w-full flex-col items-center justify-center gap-2 rounded-xl border px-1 text-text-secondary outline-none focus-visible:ring-2 focus-visible:ring-signal ' + (sel.name === i.name ? 'border-text-primary bg-surface text-text-primary' : 'border-border hover-fine:bg-surface-hover hover-fine:text-text-primary')}>
                <Glyph icon={i} size={24} />
                <span className="w-full truncate text-[11px] text-text-muted">{i.name}</span>
              </button>
            </li>
          ))}
        </ul>
        {list.length === 0 && <p className="mt-8 text-[14px] text-text-muted">No icon matches that search.</p>}
      </div>

      <aside className="lg:sticky lg:top-6 lg:self-start">
        <div className="rounded-2xl border border-border bg-surface p-5">
          <div className="grid h-36 place-items-center rounded-xl border border-border text-text-primary"><Glyph icon={sel} size={72} /></div>
          <p className="mt-4 text-[15px] font-medium">{sel.name}</p>
          <p className="text-[13px] text-text-muted">{sel.category}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" onClick={() => copy('svg', svgOf(sel))} className={btn}>{copied === 'svg' ? <Check size={14} /> : <Copy size={14} />} {copied === 'svg' ? 'Copied' : 'Copy SVG'}</button>
            <button type="button" onClick={() => copy('jsx', `<NexxIcon name="${sel.name}" />`)} className={btn}>{copied === 'jsx' ? <Check size={14} /> : <Copy size={14} />} {copied === 'jsx' ? 'Copied' : 'Copy React'}</button>
            <button type="button" onClick={download} className={btn}><Download size={14} /> Download</button>
          </div>
        </div>
        <p className="mt-3 px-1 text-[12px] leading-relaxed text-text-muted">All icons are free under the MIT licence. They draw with <code className="font-mono">currentColor</code>, so they take the colour of the text around them.</p>
      </aside>
    </div>
  );
}
