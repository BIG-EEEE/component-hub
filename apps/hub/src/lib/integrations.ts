// The two outside data sources, both read-only and both server side. Nothing here invents data: with no credentials the
// status says so and the dashboard shows a "not connected" state instead of numbers.
//
// Each setting comes from, in order: what an admin saved in Admin > Integrations (encrypted on disk), then the server environment.
//
// Google Search Console (service account, no OAuth screen needed):
//   GSC_SITE_URL                  the property exactly as in Search Console: "sc-domain:example.com" or "https://example.com/"
//   GSC_SERVICE_ACCOUNT_JSON      the whole service-account key JSON (environment only: GSC_CLIENT_EMAIL + GSC_PRIVATE_KEY)
//   The service account's e-mail must be added as a user on the property in Search Console.
// Plausible (privacy-friendly analytics, no cookies):
//   PLAUSIBLE_API_KEY             a Stats API key (server only)
//   PLAUSIBLE_SITE_ID             the site as registered in Plausible; defaults to this site's own domain
//   PLAUSIBLE_HOST                defaults to https://plausible.io; set it for a self-hosted instance (https, public address only)
import crypto from 'node:crypto';
import { demoGsc, demoOn, demoPlausible } from './demo-data.ts';
import { readIntegrationValues } from './store.ts';

export type Integration = { id: 'gsc' | 'analytics'; name: string; connected: boolean; missing: string[]; note: string };
export type IntegrationId = 'plausible' | 'gsc';
/** The settings an admin can save in the dashboard. `secret` ones are never sent back to the browser. */
export const FIELDS: Record<IntegrationId, { name: string; secret: boolean }[]> = {
  plausible: [{ name: 'PLAUSIBLE_API_KEY', secret: true }, { name: 'PLAUSIBLE_SITE_ID', secret: false }, { name: 'PLAUSIBLE_HOST', secret: false }],
  gsc: [{ name: 'GSC_SERVICE_ACCOUNT_JSON', secret: true }, { name: 'GSC_SITE_URL', secret: false }],
};

/** Reads one setting. */
export type Cfg = (name: string) => string | undefined;
const blank = (v: string | undefined) => (v && v.trim() ? v.trim() : undefined);
/** Saved in the dashboard first, then the environment. */
export const val: Cfg = (name) => blank(readIntegrationValues()[name]) ?? blank(process.env[name]);
export const source = (name: string): 'admin' | 'server' | null => (blank(readIntegrationValues()[name]) ? 'admin' : blank(process.env[name]) ? 'server' : null);
/** A setting reader where submitted values win over saved ones; used to test before saving. */
export const overlay = (submitted: Record<string, string>): Cfg => (name) => blank(submitted[name]) ?? val(name);

/** An https address on a public name, as an origin; null for anything else (http, credentials, localhost, private or literal IPs). */
export function safeHost(raw: string): string | null {
  try {
    const u = new URL(raw.trim());
    const h = u.hostname.toLowerCase();
    if (u.protocol !== 'https:' || u.username || u.password) return null;
    if (h.startsWith('[') || /^\d+\.\d+\.\d+\.\d+$/.test(h) || !h.includes('.')) return null;
    if (/(^|\.)(localhost|local|internal|lan|home|corp)$/.test(h)) return null;
    return u.origin;
  } catch { return null; }
}

type Creds = { email: string; key: string };
function gscCredentials(cfg: Cfg): Creds | null {
  try {
    const raw = cfg('GSC_SERVICE_ACCOUNT_JSON');
    if (raw) {
      const j = JSON.parse(raw) as { client_email?: string; private_key?: string };
      if (j.client_email && j.private_key) return { email: j.client_email, key: j.private_key };
    }
  } catch { /* fall through to the two variables */ }
  const email = cfg('GSC_CLIENT_EMAIL'), key = cfg('GSC_PRIVATE_KEY');
  if (email && key) return { email, key: key.replace(/\\n/g, '\n') };
  return null;
}
/** The service account's e-mail (not a secret): the address to add as a user in Search Console. */
export const gscServiceEmail = (cfg: Cfg = val): string | null => gscCredentials(cfg)?.email ?? null;

const siteHost = () => { try { return new URL(process.env.NEXT_PUBLIC_SITE_URL ?? '').hostname || undefined; } catch { return undefined; } };
const plausibleSite = (cfg: Cfg) => cfg('PLAUSIBLE_SITE_ID') ?? cfg('NEXT_PUBLIC_PLAUSIBLE_DOMAIN') ?? siteHost();

export function gscStatus(): Integration {
  if (demoOn()) return { id: 'gsc', name: 'Google Search Console', connected: true, missing: [], note: 'DEMO DATA (development only).' };
  const missing: string[] = [];
  if (!val('GSC_SITE_URL')) missing.push('GSC_SITE_URL');
  if (!gscCredentials(val)) missing.push('GSC_SERVICE_ACCOUNT_JSON (or GSC_CLIENT_EMAIL and GSC_PRIVATE_KEY)');
  return { id: 'gsc', name: 'Google Search Console', connected: missing.length === 0, missing, note: 'Clicks, impressions, CTR, position, queries, pages, countries and devices, read from Google.' };
}

export function analyticsStatus(): Integration {
  if (demoOn()) return { id: 'analytics', name: 'Website analytics (Plausible)', connected: true, missing: [], note: 'DEMO DATA (development only).' };
  const missing: string[] = [];
  if (!val('PLAUSIBLE_API_KEY')) missing.push('PLAUSIBLE_API_KEY');
  if (!plausibleSite(val)) missing.push('PLAUSIBLE_SITE_ID');
  return { id: 'analytics', name: 'Website analytics (Plausible)', connected: missing.length === 0, missing, note: 'Visitors, page views, top pages, sources, devices and countries.' };
}

// ---- Search Console ----
const tokens = new Map<string, { value: string; exp: number }>();

type Fetch = typeof fetch;
const b64 = (v: string | Buffer) => Buffer.from(v).toString('base64url');
class Refused extends Error {
  status: number; detail: string;
  constructor(msg: string, status: number, detail = '') { super(msg); this.status = status; this.detail = detail; }
}
const bodyText = async (r: Response) => (await r.text().catch(() => '')).slice(0, 600);
const googleMessage = (t: string): string => { try { const j = JSON.parse(t) as { error?: string | { message?: string }; error_description?: string }; return j.error_description ?? (typeof j.error === 'string' ? j.error : j.error?.message) ?? ''; } catch { return ''; } };

async function gscToken(f: Fetch, cfg: Cfg, fresh = false): Promise<string> {
  const c = gscCredentials(cfg);
  if (!c) throw new Error('not configured');
  const hit = tokens.get(c.email);
  if (!fresh && hit && hit.exp > Date.now() + 60_000) return hit.value;
  const now = Math.floor(Date.now() / 1000);
  const head = b64(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = b64(JSON.stringify({ iss: c.email, scope: 'https://www.googleapis.com/auth/webmasters.readonly', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 }));
  let sig: string;
  try { sig = crypto.sign('RSA-SHA256', Buffer.from(head + '.' + claim), c.key).toString('base64url'); } catch { throw new Refused('The private key inside the JSON is not a valid key.', 0); }
  const res = await f('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${head}.${claim}.${sig}` }),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Refused('Google refused the service account (' + res.status + ')', res.status, googleMessage(await bodyText(res)));
  const j = (await res.json()) as { access_token: string; expires_in: number };
  tokens.set(c.email, { value: j.access_token, exp: Date.now() + j.expires_in * 1000 });
  return j.access_token;
}

export type GscRow = { keys: string[]; clicks: number; impressions: number; ctr: number; position: number };
export type GscDimension = 'date' | 'query' | 'page' | 'country' | 'device';

async function gscRequest(o: { startDate: string; endDate: string; dimensions: GscDimension[]; rowLimit?: number }, f: Fetch, cfg: Cfg, fresh = false): Promise<GscRow[]> {
  const site = cfg('GSC_SITE_URL');
  if (!site) throw new Error('not configured');
  const res = await f(`https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(site)}/searchAnalytics/query`, {
    method: 'POST',
    headers: { authorization: 'Bearer ' + (await gscToken(f, cfg, fresh)), 'content-type': 'application/json' },
    body: JSON.stringify({ startDate: o.startDate, endDate: o.endDate, dimensions: o.dimensions, rowLimit: o.rowLimit ?? 25 }),
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw new Refused('Search Console returned ' + res.status, res.status, googleMessage(await bodyText(res)));
  return ((await res.json()) as { rows?: GscRow[] }).rows ?? [];
}

/** One Search Analytics query. Dates are YYYY-MM-DD. Throws with a safe message; never includes credentials. */
export const gscQuery = (o: { startDate: string; endDate: string; dimensions: GscDimension[]; rowLimit?: number }, f: Fetch = fetch): Promise<GscRow[]> => (demoOn() ? Promise.resolve(demoGsc(o)) : gscRequest(o, f, val));

// ---- Plausible ----
export type PlausibleResult = { results: { metrics: number[]; dimensions: string[] }[] };

async function plausibleRequest(o: { metrics: string[]; dimensions?: string[]; range: string | [string, string]; limit?: number }, f: Fetch, cfg: Cfg): Promise<PlausibleResult> {
  const siteId = plausibleSite(cfg), key = cfg('PLAUSIBLE_API_KEY');
  if (!key || !siteId) throw new Error('not configured');
  const host = safeHost(cfg('PLAUSIBLE_HOST') ?? 'https://plausible.io');
  if (!host) throw new Error('PLAUSIBLE_HOST must be a public https address');
  const res = await f(host + '/api/v2/query', {
    method: 'POST',
    headers: { authorization: 'Bearer ' + key, 'content-type': 'application/json' },
    body: JSON.stringify({ site_id: siteId, metrics: o.metrics, dimensions: o.dimensions ?? [], date_range: o.range, pagination: { limit: o.limit ?? 10, offset: 0 } }),
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw new Refused('Plausible returned ' + res.status, res.status, await bodyText(res));
  return (await res.json()) as PlausibleResult;
}

/** One Stats API v2 query. `range` is Plausible's own: "7d", "30d", "month" or [start, end]. */
export const plausibleQuery = (o: { metrics: string[]; dimensions?: string[]; range: string | [string, string]; limit?: number }, f: Fetch = fetch): Promise<PlausibleResult> => (demoOn() ? Promise.resolve(demoPlausible(o)) : plausibleRequest(o, f, val));

// ---- testing a connection (used by Admin > Integrations before and after saving) ----
export type TestResult = { ok: boolean; message: string; hint?: string };
const plain = (t: string) => { try { const j = JSON.parse(t) as { error?: string }; return typeof j.error === 'string' ? j.error.slice(0, 200) : ''; } catch { return ''; } };

export async function testPlausible(cfg: Cfg, f: Fetch = fetch): Promise<TestResult> {
  if (!cfg('PLAUSIBLE_API_KEY')) return { ok: false, message: 'Enter the Stats API key first.', hint: 'In Plausible: Settings, then API Keys, then New API Key, and choose Stats API.' };
  if (!plausibleSite(cfg)) return { ok: false, message: 'Enter the site as it appears in Plausible.' };
  const host = safeHost(cfg('PLAUSIBLE_HOST') ?? 'https://plausible.io');
  if (!host) return { ok: false, message: 'The host must be a public address starting with https://.', hint: 'Leave it empty for Plausible Cloud.' };
  try {
    const r = await plausibleRequest({ metrics: ['visitors'], range: '7d', limit: 1 }, f, cfg);
    const n = r.results?.[0]?.metrics?.[0] ?? 0;
    return { ok: true, message: `Connected. Plausible reports ${n} visitor${n === 1 ? '' : 's'} in the last 7 days.`, hint: n === 0 ? 'Zero is normal if the tracking script was only just added. Open the site in a private window and check again in a minute.' : undefined };
  } catch (e) {
    if (e instanceof Refused) {
      if (e.status === 401 || e.status === 403) return { ok: false, message: 'Plausible did not accept the API key.', hint: 'Create a new key of type Stats API (not Sites API) and paste it again.' };
      if (e.status === 400) return { ok: false, message: 'Plausible rejected the request' + (plain(e.detail) ? ': ' + plain(e.detail) : '.'), hint: 'Check that the site is spelled exactly as it is in Plausible, with no https:// and no slash.' };
      if (e.status === 404) return { ok: false, message: 'Nothing answered at that host.', hint: 'Leave the host empty for Plausible Cloud, or enter your self-hosted address.' };
      if (e.status === 429) return { ok: false, message: 'Plausible says too many requests. Wait a minute and try again.' };
      return { ok: false, message: 'Plausible returned an error (' + e.status + ').' };
    }
    return { ok: false, message: 'Could not reach ' + host.replace('https://', '') + '.', hint: 'Check the host name and that the server can reach the internet.' };
  }
}

export async function testGsc(cfg: Cfg, f: Fetch = fetch): Promise<TestResult> {
  const creds = gscCredentials(cfg), site = cfg('GSC_SITE_URL');
  if (!creds) return { ok: false, message: 'Paste the whole service-account key file (JSON) first.', hint: 'It must contain "client_email" and "private_key".' };
  if (!site) return { ok: false, message: 'Enter the property exactly as Search Console lists it.', hint: 'Domain property: sc-domain:nexxbuild.org. URL-prefix property: https://nexxbuild.org/' };
  const day = (n: number) => new Date(Date.now() - n * 86400_000).toISOString().slice(0, 10);
  try {
    const rows = await gscRequest({ startDate: day(9), endDate: day(2), dimensions: ['date'], rowLimit: 10 }, f, cfg, true);
    return { ok: true, message: `Connected to ${site}. Google returned ${rows.length} day${rows.length === 1 ? '' : 's'} of data.`, hint: rows.length === 0 ? 'No data yet is normal for a new property: Google takes a few days to show anything.' : undefined };
  } catch (e) {
    if (e instanceof Refused) {
      const d = e.detail;
      if (e.status === 0) return { ok: false, message: e.message, hint: 'Download a fresh JSON key from Google Cloud and paste the whole file.' };
      if (/\/token|service account/i.test(e.message)) return { ok: false, message: 'Google did not accept this service account' + (d ? ': ' + d.slice(0, 160) : '.'), hint: 'The key may be deleted or disabled. Create a new JSON key for the service account and paste it again.' };
      if (e.status === 403 && /has not been used|disabled|accessNotConfigured/i.test(d)) return { ok: false, message: 'The Search Console API is switched off for this Google Cloud project.', hint: 'In Google Cloud, open APIs and Services, search for "Google Search Console API" and click Enable. Then test again.' };
      if (e.status === 403) return { ok: false, message: 'Google accepted the key, but this service account is not a user of that property.', hint: `In Search Console open Settings, then Users and permissions, and add ${creds.email} with Restricted (or Full) access.` };
      if (e.status === 404) return { ok: false, message: 'Search Console does not know that property.', hint: 'Copy it exactly from the property list: "sc-domain:nexxbuild.org" for a domain property or "https://nexxbuild.org/" (with the final slash) for a URL-prefix one.' };
      return { ok: false, message: 'Search Console returned an error (' + e.status + ').' };
    }
    return { ok: false, message: 'Could not reach Google.', hint: 'Check that the server can reach the internet.' };
  }
}

export type FieldState = { name: string; secret: boolean; source: 'admin' | 'server' | null; value?: string };
export type IntegrationState = { fields: FieldState[]; serviceEmail?: string | null };
/** What is set and where it came from. Secret values are never included: only whether they exist. */
export function integrationState(id: IntegrationId): IntegrationState {
  return {
    fields: FIELDS[id].map((f) => ({ name: f.name, secret: f.secret, source: source(f.name), value: f.secret ? undefined : val(f.name) ?? '' })),
    serviceEmail: id === 'gsc' ? gscServiceEmail() : undefined,
  };
}

/** Date range choices shared by the dashboard pages. */
export const RANGES = { '7d': 7, '28d': 28, '90d': 90 } as const;
export type RangeKey = keyof typeof RANGES;
export function rangeDates(key: string, now = new Date()): { key: RangeKey; startDate: string; endDate: string; days: number } {
  const k = (key in RANGES ? key : '28d') as RangeKey;
  const end = new Date(now.getTime() - 2 * 86400_000); // Search Console data lags about two days
  const start = new Date(end.getTime() - (RANGES[k] - 1) * 86400_000);
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  return { key: k, startDate: iso(start), endDate: iso(end), days: RANGES[k] };
}
