'use client';
import { useState } from 'react';
import { CopyButton } from './CopyButton';
import { cn } from '@/lib/cn';

type Client = { id: string; name: string; logo: string; colour?: boolean; where: string; steps: { t: string; code?: string; lang?: string }[]; note?: string };

/** One tab per coding agent, each with the exact command or config for it. `url` is the server address. */
export function McpClients({ url }: { url: string }) {
  const json = JSON.stringify({ mcpServers: { 'component-hub': { url } } }, null, 2);
  const clients: Client[] = [
    { id: 'claude', name: 'Claude Code', logo: '/clients/claude.svg', colour: true, where: 'Run this in your terminal.',
      steps: [{ t: 'Add the server', code: `claude mcp add --transport http component-hub ${url}`, lang: 'bash' }, { t: 'Check it is connected', code: 'claude mcp list', lang: 'bash' }] },
    { id: 'cursor', name: 'Cursor', logo: '/clients/cursor.svg', where: 'Add to .cursor/mcp.json in your project, or ~/.cursor/mcp.json for every project.',
      steps: [{ t: 'Paste the config', code: json, lang: 'json' }, { t: 'Restart Cursor, then open Settings → MCP and check it shows a green dot.' }] },
    { id: 'codex', name: 'Codex', logo: '/clients/openai.svg', where: 'Add to ~/.codex/config.toml.',
      steps: [{ t: 'Paste the config', code: `[mcp_servers.component-hub]\nurl = "${url}"`, lang: 'toml' }, { t: 'Restart Codex and run /mcp to see the tools.' }],
      note: 'Config fields change between Codex versions. If this one is rejected, check the Codex MCP docs for the remote-server field.' },
    { id: 'windsurf', name: 'Windsurf', logo: '/clients/windsurf.svg', where: 'Add to ~/.codeium/windsurf/mcp_config.json.',
      steps: [{ t: 'Paste the config', code: JSON.stringify({ mcpServers: { 'component-hub': { serverUrl: url } } }, null, 2), lang: 'json' }, { t: 'Refresh the MCP list in Windsurf.' }],
      note: 'Windsurf calls the address field serverUrl. Check its docs if the file location has moved.' },
    { id: 'other', name: 'Any MCP client', logo: '', where: 'The server speaks MCP over HTTP: a POST with a JSON-RPC body.',
      steps: [{ t: 'Server address', code: url, lang: 'text' }, { t: 'Try it from a terminal', code: `curl -s ${url} \\\n  -H 'content-type: application/json' \\\n  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'`, lang: 'bash' }] },
  ];
  const [id, setId] = useState('claude');
  const c = clients.find((x) => x.id === id)!;

  return (
    <div className="overflow-hidden rounded-2xl border border-card-border bg-card">
      <div role="tablist" aria-label="Coding agent" className="flex flex-wrap gap-1 border-b border-border p-2">
        {clients.map((x) => (
          <button key={x.id} role="tab" type="button" aria-selected={x.id === id} onClick={() => setId(x.id)}
            className={cn('press inline-flex h-9 shrink-0 items-center gap-2 rounded-lg px-3 text-[13px] outline-none focus-visible:ring-2 focus-visible:ring-signal', x.id === id ? 'bg-surface-hover font-medium text-text-primary' : 'text-text-muted hover-fine:text-text-primary')}>
            {x.logo && (x.colour
              // eslint-disable-next-line @next/next/no-img-element
              ? <img src={x.logo} alt="" width={16} height={16} loading="lazy" decoding="async" className="size-4" />
              : <span aria-hidden className="size-4 bg-current" style={{ maskImage: `url(${x.logo})`, WebkitMaskImage: `url(${x.logo})`, maskSize: 'contain', WebkitMaskSize: 'contain', maskRepeat: 'no-repeat', WebkitMaskRepeat: 'no-repeat', maskPosition: 'center', WebkitMaskPosition: 'center' }} />)}
            {x.name}
          </button>
        ))}
      </div>
      <div role="tabpanel" className="p-5">
        <p className="text-[13px] text-text-muted">{c.where}</p>
        <ol className="mt-4 space-y-5">
          {c.steps.map((s, i) => (
            <li key={s.t} className="flex gap-4">
              <span className="tnum grid size-6 shrink-0 place-items-center rounded-full bg-surface-hover text-[12px] text-text-secondary">{i + 1}</span>
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-medium">{s.t}</p>
                {s.code && (
                  <div className="mt-3 rounded-2xl bg-stage">
                    <div className="flex items-center justify-between px-4 pt-3"><span className="mono-label">{s.lang}</span><CopyButton text={s.code} iconOnly /></div>
                    <pre className="min-h-16 whitespace-pre-wrap break-words px-4 pb-5 pt-3 font-mono text-[13px] leading-7 text-text-secondary md:overflow-x-auto md:whitespace-pre md:break-normal">{s.code}</pre>
                  </div>
                )}
              </div>
            </li>
          ))}
        </ol>
        {c.note && <p className="mt-5 text-[12px] leading-relaxed text-text-muted">{c.note}</p>}
      </div>
    </div>
  );
}
