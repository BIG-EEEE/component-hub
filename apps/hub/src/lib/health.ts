// Health checks that measure something. Each check makes a real request (or a real write) and records what happened:
// a state, how long it took and a short public-safe detail. Nothing is reported operational without being checked.
import { analyticsStatus, gscStatus, plausibleQuery, gscQuery, rangeDates } from './integrations.ts';
import { mailStatus } from './email.ts';
import { appendHealth, storage, writable, type HealthEntry } from './store.ts';
import { otpDelivery } from './auth-core.ts';

export type CheckState = 'operational' | 'degraded' | 'down' | 'unconfigured' | 'unchecked';
export type Check = { id: string; label: string; state: CheckState; latencyMs: number | null; detail: string; checkedAt: string };

/**
 * The address the app calls itself on. It is never taken from a request header except for loopback addresses, so a spoofed
 * Host header cannot point the checks (or the SEO audit) at another machine.
 */
export function resolveOrigin(host: string | null, configured: string): string {
  const h = (host ?? '').toLowerCase();
  if (/^(localhost|127\.0\.0\.1|\[::1\])(:\d{1,5})?$/.test(h)) return 'http://' + h;
  return (process.env.HEALTH_ORIGIN ?? configured).replace(/\/+$/, '');
}

async function timed(label: string, id: string, run: () => Promise<{ state: CheckState; detail: string }>): Promise<Check> {
  const t = Date.now();
  try {
    const r = await run();
    return { id, label, ...r, latencyMs: Date.now() - t, checkedAt: new Date().toISOString() };
  } catch (e) {
    const name = (e as Error).name;
    return { id, label, state: 'down', detail: name === 'TimeoutError' ? 'No answer within 6 seconds.' : 'The request failed.', latencyMs: Date.now() - t, checkedAt: new Date().toISOString() };
  }
}

const get = (url: string, init?: RequestInit) => fetch(url, { ...init, signal: AbortSignal.timeout(6000), cache: 'no-store', redirect: 'follow' });
const slow = (ms: number) => (ms > 2500 ? 'degraded' : 'operational') as CheckState;

export async function runChecks(origin: string): Promise<Check[]> {
  const web = await Promise.all([
    timed('Website', 'app', async () => {
      const t = Date.now(); const r = await get(origin + '/');
      return r.ok ? { state: slow(Date.now() - t), detail: 'The home page answered ' + r.status + '.' } : { state: 'down', detail: 'The home page answered ' + r.status + '.' };
    }),
    timed('Sitemap', 'sitemap', async () => {
      const r = await get(origin + '/sitemap.xml'); const body = r.ok ? await r.text() : '';
      const n = (body.match(/<loc>/g) ?? []).length;
      return n > 0 ? { state: 'operational', detail: n + ' URLs listed.' } : { state: 'down', detail: 'The sitemap did not return any URLs.' };
    }),
    timed('robots.txt', 'robots', async () => {
      const r = await get(origin + '/robots.txt'); const body = r.ok ? await r.text() : '';
      return /sitemap:/i.test(body) ? { state: 'operational', detail: 'Served, with a sitemap line.' } : { state: r.ok ? 'degraded' : 'down', detail: r.ok ? 'Served, but it has no sitemap line.' : 'Answered ' + r.status + '.' };
    }),
    timed('Component API', 'api', async () => {
      const list = await get(origin + '/api/mcp', { method: 'POST', headers: { 'content-type': 'application/json', origin }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'search_components', arguments: { query: 'tabs' } } }) });
      return list.ok ? { state: 'operational', detail: 'Search through the API answered.' } : { state: 'down', detail: 'The API answered ' + list.status + '.' };
    }),
    timed('MCP server', 'mcp', async () => {
      const r = await get(origin + '/api/mcp', { method: 'POST', headers: { 'content-type': 'application/json', origin }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }) });
      const j = r.ok ? ((await r.json()) as { result?: { tools?: unknown[] } }) : null;
      const n = j?.result?.tools?.length ?? 0;
      return n > 0 ? { state: 'operational', detail: n + ' tools listed.' } : { state: 'down', detail: 'The MCP endpoint did not list tools.' };
    }),
  ]);

  const st = storage();
  const t0 = Date.now(); const ok = writable();
  const storageCheck: Check = {
    id: 'storage', label: 'Message storage', latencyMs: Date.now() - t0, checkedAt: new Date().toISOString(),
    state: !ok ? 'down' : st.durable ? 'operational' : 'degraded',
    detail: !ok ? 'The data directory is not writable.' : st.durable ? 'Writable and persistent.' : 'Writable, but not persistent: ' + st.reason,
  };

  const gsc = gscStatus(), an = analyticsStatus(), mail = mailStatus();
  const external = await Promise.all([
    gsc.connected
      ? timed('Search Console', 'gsc', async () => { const d = rangeDates('7d'); await gscQuery({ startDate: d.startDate, endDate: d.endDate, dimensions: ['date'], rowLimit: 1 }); return { state: 'operational', detail: 'A test query succeeded.' }; })
      : Promise.resolve<Check>({ id: 'gsc', label: 'Search Console', state: 'unconfigured', latencyMs: null, detail: 'Not connected.', checkedAt: new Date().toISOString() }),
    an.connected
      ? timed('Analytics', 'analytics', async () => { await plausibleQuery({ metrics: ['visitors'], range: '7d', limit: 1 }); return { state: 'operational', detail: 'A test query succeeded.' }; })
      : Promise.resolve<Check>({ id: 'analytics', label: 'Analytics', state: 'unconfigured', latencyMs: null, detail: 'Not connected.', checkedAt: new Date().toISOString() }),
  ]);

  const email: Check = {
    id: 'email', label: 'Sign-in and contact e-mail', latencyMs: null, checkedAt: new Date().toISOString(),
    state: mail.configured ? 'unchecked' : 'unconfigured',
    detail: mail.configured ? 'Configured. Delivery is not tested automatically, because a test would send a real message.' : otpDelivery() === 'console' ? 'No provider. Sign-in codes are printed to the server console (development only).' : 'No provider configured.',
  };

  return [...web, storageCheck, ...external, email];
}

/** Runs the checks and keeps them in the history. */
export async function runAndRecord(origin: string): Promise<Check[]> {
  const checks = await runChecks(origin);
  const rows: HealthEntry[] = checks.map((c) => ({ id: c.id, label: c.label, state: c.state, latencyMs: c.latencyMs, checkedAt: c.checkedAt }));
  try { await appendHealth(rows); } catch { /* history is a convenience; the checks themselves are what matter */ }
  return checks;
}

let last: { at: number; origin: string; checks: Check[] } | null = null;

/** The most recent checks if they are fresh enough, otherwise a new run. `force` always runs. */
export async function getChecks(origin: string, maxAgeMs = 5 * 60_000, force = false): Promise<{ checks: Check[]; at: number }> {
  if (!force && last && last.origin === origin && Date.now() - last.at < maxAgeMs) return { checks: last.checks, at: last.at };
  const checks = await runAndRecord(origin);
  last = { at: Date.now(), origin, checks };
  return { checks, at: last.at };
}

/** The public view: only what a visitor may know. No latency detail beyond a number, no addresses, no configuration. */
export function publicView(checks: Check[]) {
  const pub = checks.filter((c) => ['app', 'api', 'mcp', 'sitemap'].includes(c.id));
  const labels: Record<string, string> = { app: 'Website', api: 'Component API', mcp: 'MCP server', sitemap: 'Sitemap' };
  const services = pub.map((c) => ({ id: c.id, name: labels[c.id] ?? c.label, state: c.state, latencyMs: c.latencyMs, checkedAt: c.checkedAt }));
  const overall: CheckState = services.some((s) => s.state === 'down') ? 'down' : services.some((s) => s.state === 'degraded') ? 'degraded' : 'operational';
  return { overall, services, checkedAt: new Date().toISOString() };
}
