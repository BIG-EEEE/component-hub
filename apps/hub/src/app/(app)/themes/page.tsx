import type { Metadata } from 'next';
import { PageHeader } from '@/components/PageHeader';
import { pageMeta } from '@/lib/seo';
import { CopyButton } from '@/components/CopyButton';

export const metadata: Metadata = pageMeta({ title: 'Themes', description: 'Six colour themes for the components as copyable CSS variables, with light and dark values. Paste one into your stylesheet and every component follows.', path: '/themes' });

type Theme = { id: string; name: string; note: string; dark: Record<string, string>; light: Record<string, string> };

// Token names match the ones the components read (see packages/design-system/tokens.css).
const THEMES: Theme[] = [
  { id: 'graphite', name: 'Graphite', note: 'The hub default. Neutral greys with a blue data hue.',
    dark: { bg: '#0B0B0C', panel: '#101012', surface: '#141416', border: '#2C2C31', text: '#EDEDEF', muted: '#8B8B93', accent: '#F4F4F5', signal: '#5B8DEF' },
    light: { bg: '#F4F4F5', panel: '#FFFFFF', surface: '#FBFBFB', border: '#DDDDE1', text: '#151517', muted: '#6B6B73', accent: '#151517', signal: '#2F62D1' } },
  { id: 'forest', name: 'Forest', note: 'Deep green ink with a bone accent.',
    dark: { bg: '#0C1210', panel: '#111A17', surface: '#16211D', border: '#26372F', text: '#EAF1EC', muted: '#8CA096', accent: '#E9E4D4', signal: '#6FBF8B' },
    light: { bg: '#F2F5F2', panel: '#FFFFFF', surface: '#F8FAF8', border: '#D5DED8', text: '#10201A', muted: '#5F7268', accent: '#10201A', signal: '#2F7A52' } },
  { id: 'ink-blue', name: 'Ink blue', note: 'Cool navy surfaces for tools and dashboards.',
    dark: { bg: '#0A0D14', panel: '#0F1420', surface: '#141B2B', border: '#232D45', text: '#E8ECF6', muted: '#8691AD', accent: '#E8ECF6', signal: '#5C8DFF' },
    light: { bg: '#F1F4FA', panel: '#FFFFFF', surface: '#F7F9FD', border: '#D6DDEC', text: '#0F1830', muted: '#5C6785', accent: '#0F1830', signal: '#2753D6' } },
  { id: 'rust', name: 'Rust', note: 'Warm charcoal with a burnt-orange signal.',
    dark: { bg: '#0F0C0B', panel: '#161110', surface: '#1D1614', border: '#33261F', text: '#F3ECE8', muted: '#A08F86', accent: '#F3ECE8', signal: '#E0703C' },
    light: { bg: '#F6F2EF', panel: '#FFFFFF', surface: '#FBF8F6', border: '#E2D8D1', text: '#241613', muted: '#7A665D', accent: '#241613', signal: '#B8481C' } },
  { id: 'lilac', name: 'Lilac', note: 'Soft violet for creative and consumer tools.',
    dark: { bg: '#0E0C14', panel: '#14111D', surface: '#1A1626', border: '#2E2742', text: '#EEEAF7', muted: '#9890B3', accent: '#EEEAF7', signal: '#A98BF0' },
    light: { bg: '#F5F2FA', panel: '#FFFFFF', surface: '#FAF8FD', border: '#DDD6EC', text: '#1A1530', muted: '#6C6488', accent: '#1A1530', signal: '#6C47D6' } },
  { id: 'mono', name: 'Mono', note: 'Pure black and white. Nothing but contrast.',
    dark: { bg: '#000000', panel: '#080808', surface: '#101010', border: '#2A2A2A', text: '#FFFFFF', muted: '#8A8A8A', accent: '#FFFFFF', signal: '#FFFFFF' },
    light: { bg: '#FFFFFF', panel: '#FAFAFA', surface: '#F4F4F4', border: '#DADADA', text: '#000000', muted: '#6A6A6A', accent: '#000000', signal: '#000000' } },
];

const css = (t: Theme) => {
  const block = (sel: string, v: Record<string, string>) => `${sel} {\n${Object.entries(v).map(([k, c]) => `  --${k === 'text' ? 'text-primary' : k === 'muted' ? 'text-muted' : k}: ${c};`).join('\n')}\n}`;
  return `/* ${t.name} */\n${block(':root', t.light)}\n\n${block('.dark', t.dark)}\n`;
};

function Swatches({ v, label }: { v: Record<string, string>; label: string }) {
  return (
    <div className="rounded-xl border p-3" style={{ background: v.bg, color: v.text, borderColor: v.border }}>
      <div className="flex items-center justify-between text-[11px]" style={{ color: v.muted }}><span>{label}</span><span className="font-mono">{v.signal}</span></div>
      <div className="mt-2 rounded-lg border p-3" style={{ background: v.panel, borderColor: v.border }}>
        <p className="text-[13px] font-medium">Revenue</p>
        <p className="mt-0.5 text-[11px]" style={{ color: v.muted }}>Last 30 days</p>
        <div className="mt-3 flex items-end gap-1" aria-hidden>
          {[40, 62, 48, 80, 58, 92].map((h, i) => <span key={i} className="w-full rounded-sm" style={{ height: h * 0.5, background: i === 5 ? v.signal : v.border }} />)}
        </div>
      </div>
      <div className="mt-2 flex gap-1.5" aria-hidden>
        {[v.bg, v.panel, v.surface, v.border, v.muted, v.text, v.signal].map((c, i) => <span key={i} className="h-4 flex-1 rounded border" style={{ background: c, borderColor: v.border }} title={c} />)}
      </div>
    </div>
  );
}

export default function ThemesPage() {
  return (
    <>
      <PageHeader title="Themes" lead="Six colour sets for the components. Each one is a block of CSS variables in light and dark: copy it into your global stylesheet and every component picks it up." />
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        {THEMES.map((t) => (
          <section key={t.id} className="rounded-2xl border border-border bg-surface p-5">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div><h2 className="text-[16px] font-medium tracking-[-0.01em]">{t.name}</h2><p className="mt-0.5 text-[13px] text-text-muted">{t.note}</p></div>
              <CopyButton text={css(t)} />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2"><Swatches v={t.dark} label="Dark" /><Swatches v={t.light} label="Light" /></div>
            <details className="group mt-4">
              <summary className="cursor-pointer text-[12px] text-text-muted outline-none hover:text-text-primary focus-visible:text-text-primary">Show the CSS</summary>
              <pre className="mt-2 overflow-x-auto rounded-lg bg-stage p-3 font-mono text-[12px] leading-relaxed text-text-secondary">{css(t)}</pre>
            </details>
          </section>
        ))}
      </div>
    </>
  );
}
