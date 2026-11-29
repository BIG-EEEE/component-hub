import { clientIp } from '@/lib/http';
import { TOOLS, ToolError, callTool, originAllowed, rateLimited } from '@/lib/mcp';

// A small stateless MCP server over HTTP (JSON-RPC 2.0, Streamable HTTP without streaming): one POST in, one JSON answer out.
export const dynamic = 'force-dynamic';

const PROTOCOL = '2025-06-18';
const MAX_BODY = 16 * 1024;
const cors = (origin: string | null) => ({
  'access-control-allow-origin': origin ?? '*',
  'access-control-allow-methods': 'POST, OPTIONS',
  'access-control-allow-headers': 'content-type, mcp-protocol-version, mcp-session-id, accept',
  vary: 'origin',
});

type Rpc = { jsonrpc?: string; id?: string | number | null; method?: string; params?: Record<string, unknown> };
const ok = (id: Rpc['id'], result: unknown) => ({ jsonrpc: '2.0', id: id ?? null, result });
const fail = (id: Rpc['id'], code: number, message: string) => ({ jsonrpc: '2.0', id: id ?? null, error: { code, message } });

function handle(m: Rpc) {
  if (m.jsonrpc !== '2.0' || typeof m.method !== 'string') return fail(m.id, -32600, 'Invalid request');
  const isNote = m.id === undefined;
  switch (m.method) {
    case 'initialize':
      return ok(m.id, { protocolVersion: PROTOCOL, capabilities: { tools: { listChanged: false } }, serverInfo: { name: 'component-hub', version: '1.0.0' }, instructions: 'Search the library with search_components, read a component with get_component, then install_component for the command.' });
    case 'ping': return ok(m.id, {});
    case 'tools/list': return ok(m.id, { tools: TOOLS });
    case 'tools/call': {
      const name = m.params?.name;
      if (typeof name !== 'string') return fail(m.id, -32602, 'name is required');
      try {
        const out = callTool(name, m.params?.arguments);
        return ok(m.id, { content: [{ type: 'text', text: JSON.stringify(out, null, 2) }], structuredContent: out, isError: false });
      } catch (e) {
        if (e instanceof ToolError) return ok(m.id, { content: [{ type: 'text', text: e.message }], isError: true });
        return fail(m.id, -32603, 'Internal error');
      }
    }
    default:
      return isNote ? null : fail(m.id, -32601, `Method not found: ${m.method}`);
  }
}

export async function OPTIONS(req: Request) {
  const origin = req.headers.get('origin');
  if (!originAllowed(origin, req.headers.get('host'))) return new Response(null, { status: 403 });
  return new Response(null, { status: 204, headers: cors(origin) });
}

export async function GET() {
  return Response.json({ error: 'This endpoint speaks MCP over POST. See /mcp for setup.' }, { status: 405, headers: { allow: 'POST, OPTIONS' } });
}

export async function POST(req: Request) {
  const origin = req.headers.get('origin');
  if (!originAllowed(origin, req.headers.get('host'))) return Response.json(fail(null, -32000, 'Origin not allowed'), { status: 403 });
  const h = cors(origin);
  if (rateLimited(clientIp(req))) return Response.json(fail(null, -32000, 'Rate limit: 60 requests a minute'), { status: 429, headers: { ...h, 'retry-after': '60' } });

  if (Number(req.headers.get('content-length') ?? '0') > MAX_BODY) return Response.json(fail(null, -32600, 'Request too large'), { status: 413, headers: h });
  const text = await req.text();
  if (text.length > MAX_BODY) return Response.json(fail(null, -32600, 'Request too large'), { status: 413, headers: h });
  let body: unknown;
  try { body = JSON.parse(text); } catch { return Response.json(fail(null, -32700, 'Parse error'), { status: 400, headers: h }); }

  if (Array.isArray(body)) {
    if (body.length === 0 || body.length > 20) return Response.json(fail(null, -32600, 'Batch must hold 1 to 20 messages'), { status: 400, headers: h });
    const out = body.map((m) => handle(m as Rpc)).filter(Boolean);
    return out.length ? Response.json(out, { headers: h }) : new Response(null, { status: 202, headers: h });
  }
  const res = handle(body as Rpc);
  // a notification (no id) gets no body
  return res ? Response.json(res, { headers: h }) : new Response(null, { status: 202, headers: h });
}
