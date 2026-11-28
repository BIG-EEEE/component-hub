import type { Metadata } from 'next';
import { PageHeader } from '@/components/PageHeader';
import { CopyButton } from '@/components/CopyButton';
import { site } from '@/site.config';

export const metadata: Metadata = { title: 'MCP server' };

const tools = [
  { name: 'Search components', text: 'Find components by what they do, a category or a source.', chips: ['search_components'] },
  { name: 'Open a component', text: 'Its source, dependencies, licence and author, ready to paste into a project.', chips: ['get_component'] },
  { name: 'Browse a collection', text: 'List a source or category, then read it page by page.', chips: ['list_collections'] },
  { name: 'Install one', text: 'Get the exact install command and the files for your stack.', chips: ['install_component'] },
];
const steps = [
  { t: 'Add the server', d: 'Paste the config into your agent: Claude Code, Cursor or Codex.' },
  { t: 'Ask for what you need', d: 'For example: build a dashboard header using the components from the hub.' },
  { t: 'Your agent reads the source', d: 'It gets real code with its licence and author, then builds with it.' },
];

export default function McpPage() {
  const config = JSON.stringify({ mcpServers: { hub: { url: site.url + '/api/mcp' } } }, null, 2);
  return (
    <>
      <PageHeader title="MCP server" lead="Give your coding agent this library. It searches, reads and installs the components the same way you do, with the licence and author on every one."
        actions={<span className="inline-flex h-8 items-center rounded-full border border-border px-3 text-[12px] text-text-muted">Server in progress</span>} />

      <section className="mb-10">
        <h2 className="mb-4 text-[16px] font-medium tracking-[-0.01em]">What your agent can do</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {tools.map((t) => (
            <div key={t.name} className="flex flex-col rounded-2xl border border-border bg-surface p-5">
              <p className="text-[14px] font-medium">{t.name}</p>
              <p className="mt-1.5 flex-1 text-[13px] leading-relaxed text-text-muted">{t.text}</p>
              <div className="mt-4 flex flex-wrap gap-1.5">{t.chips.map((c) => <code key={c} className="rounded-md bg-surface-hover px-2 py-1 font-mono text-[12px] text-text-secondary">{c}</code>)}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_1.1fr]">
        <ol className="flex flex-col gap-3">
          {steps.map((s, i) => (
            <li key={s.t} className="flex gap-4 rounded-2xl border border-border bg-surface p-5">
              <span className="tnum grid size-6 shrink-0 place-items-center rounded-full bg-surface-hover text-[12px] text-text-secondary">{i + 1}</span>
              <div><p className="text-[14px] font-medium">{s.t}</p><p className="mt-1 text-[13px] leading-relaxed text-text-muted">{s.d}</p></div>
            </li>
          ))}
        </ol>
        <div className="rounded-2xl border border-border bg-surface p-5">
          <div className="mb-3 flex items-center justify-between"><span className="mono-label">mcp.json</span><CopyButton text={config} /></div>
          <pre className="overflow-x-auto rounded-xl bg-stage p-4 font-mono text-[12px] leading-relaxed text-text-secondary">{config}</pre>
          <p className="mt-3 text-[12px] text-text-muted">No API key. Everything it reads is public and open source, with each licence attached.</p>
        </div>
      </section>
    </>
  );
}
