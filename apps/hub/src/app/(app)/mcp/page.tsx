import type { Metadata } from 'next';
import { PageHeader } from '@/components/PageHeader';
import { pageMeta } from '@/lib/seo';
import { CopyButton } from '@/components/CopyButton';
import { McpClients } from '@/components/McpClients';
import { catalog } from '@hub/registry';
import { site } from '@/site.config';

export const metadata: Metadata = pageMeta({ title: 'MCP server', description: `Give your coding agent the ${site.name} library over MCP: search the components, read the source and install them, with the licence and author on every one.`, path: '/mcp' });

const tools = [
  { call: 'search_components', name: 'Search', text: 'Find components by what they do, a category or a source.', args: 'query, category, source, limit' },
  { call: 'get_component', name: 'Read one', text: 'Its description, dependencies, licence, author and the full source of every file.', args: 'slug' },
  { call: 'list_collections', name: 'Browse', text: 'The library by category or by source, with counts.', args: 'by' },
  { call: 'install_component', name: 'Install', text: 'The exact install command for your package manager, and the files it adds.', args: 'slug, packageManager' },
];

const prompts = [
  'Find a component in the hub for a dashboard stat card and show me its source.',
  'Build a pricing page header using the Shimmer Button and Blur Fade from the hub. Install what you need.',
  'List the hub’s motion components, then add the Tech Globe to my landing page.',
  'Which components in the hub need three.js? Install the lightest one.',
];

const faq = [
  { q: 'Do I need an API key?', a: 'No. Everything the server reads is public and open source. There is nothing to sign up for.' },
  { q: 'Can my agent change anything?', a: 'No. Every tool only reads. It cannot save, edit or delete anything on this site.' },
  { q: 'How does it know the licence?', a: 'Each component carries its licence, author and original source link. The agent gets them with the code, so it can credit them.' },
  { q: 'Is there a limit?', a: 'Sixty requests a minute per client. A normal session uses a handful.' },
  { q: 'Which agents work?', a: 'Any client that speaks MCP over HTTP: Claude Code, Cursor, Codex and Windsurf are covered above. Others work with the plain address.' },
];

export default function McpPage() {
  const url = site.url + '/api/mcp';
  return (
    <>
      <PageHeader title="MCP server" lead={`Give your coding agent this library. It searches ${catalog.length} components, reads the source and installs them the same way you do, with the licence and author on every one.`}
        actions={<span className="inline-flex h-8 items-center gap-2 rounded-full border border-border px-3 text-[12px] text-text-secondary"><span className="size-1.5 rounded-full bg-emerald-500" />Live · no API key</span>} />

      <section className="mb-10">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-[16px] font-medium tracking-[-0.01em]">Connect your agent</h2>
          <span className="hidden items-center gap-2 text-[12px] text-text-muted sm:flex"><code className="font-mono">{url}</code><CopyButton text={url} iconOnly /></span>
        </div>
        <McpClients url={url} />
      </section>

      <section className="mb-10">
        <h2 className="mb-1 text-[16px] font-medium tracking-[-0.01em]">Then just ask your agent</h2>
        <p className="mb-4 text-[13px] text-text-muted">Copy one into your agent. It will call the tools for you.</p>
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {prompts.map((p) => (
            <li key={p} className="flex items-start justify-between gap-3 rounded-2xl border border-border bg-surface p-4">
              <p className="text-[14px] leading-relaxed text-text-secondary">{p}</p>
              <CopyButton text={p} iconOnly />
            </li>
          ))}
        </ul>
      </section>

      <section className="mb-10">
        <h2 className="mb-4 text-[16px] font-medium tracking-[-0.01em]">What your agent can do</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {tools.map((t) => (
            <div key={t.call} className="flex flex-col rounded-2xl border border-border bg-surface p-5">
              <p className="text-[14px] font-medium">{t.name}</p>
              <p className="mt-1.5 flex-1 text-[13px] leading-relaxed text-text-muted">{t.text}</p>
              <code className="mt-4 w-fit rounded-md bg-surface-hover px-2 py-1 font-mono text-[12px] text-text-secondary">{t.call}</code>
              <p className="mt-2 font-mono text-[11px] text-text-muted">{t.args}</p>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-4 text-[16px] font-medium tracking-[-0.01em]">Questions</h2>
        <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
          {faq.map((f) => (
            <details key={f.q} className="group px-5 py-4">
              <summary className="cursor-pointer list-none text-[14px] font-medium outline-none focus-visible:text-text-primary">{f.q}</summary>
              <p className="mt-2 max-w-[70ch] text-[13px] leading-relaxed text-text-muted">{f.a}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}
