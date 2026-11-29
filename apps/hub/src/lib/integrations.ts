// The two outside data sources, both read-only and both server side. Nothing here invents data: with no credentials the
// status says so and the dashboard shows a "not connected" state instead of numbers.
//
// Google Search Console (service account, no OAuth screen needed):
//   GSC_SITE_URL                  the property exactly as in Search Console: "sc-domain:example.com" or "https://example.com/"
//   GSC_SERVICE_ACCOUNT_JSON      the whole service-account key JSON (or the two below)
//   GSC_CLIENT_EMAIL, GSC_PRIVATE_KEY
//   The service account's e-mail must be added as a user on the property in Search Console.
// Plausible (privacy-friendly analytics, no cookies):
//   NEXT_PUBLIC_PLAUSIBLE_DOMAIN  adds the tracking script to public pages (the site as registered in Plausible)
//   PLAUSIBLE_API_KEY             a Stats API key (server only), PLAUSIBLE_SITE_ID defaults to the domain
//   PLAUSIBLE_HOST                defaults to https://plausible.io; set it for a self-hosted instance
import crypto from 'node:crypto';

export type Integration = { id: 'gsc' | 'analytics'; name: string; connected: boolean; missing: string[]; note: string };

function gscCredentials(): { email: string; key: string } | null {
  try {
    if (process.env.GSC_SERVICE_ACCOUNT_JSON) {
      const j = JSON.parse(process.env.GSC_SERVICE_ACCOUNT_JSON) as { client_email?: string; private_key?: string };
      if (j.client_email && j.private_key) return { email: j.client_email, key: j.private_key };
    }
  } catch { /* fall through to the two variables */ }
  if (process.env.GSC_CLIENT_EMAIL && process.env.GSC_PRIVATE_KEY) return { email: process.env.GSC_CLIENT_EMAIL, key: process.env.GSC_PRIVATE_KEY.replace(/\\n/g, '\n') };
  return null;
}

export function gscStatus(): Integration {
  const missing: string[] = [];
  if (!process.env.GSC_SITE_URL) missing.push('GSC_SITE_URL');
  if (!gscCredentials()) missing.push('GSC_SERVICE_ACCOUNT_JSON (or GSC_CLIENT_EMAIL and GSC_PRIVATE_KEY)');
  return { id: 'gsc', name: 'Google Search Console', connected: missing.length === 0, missing, note: 'Clicks, impressions, CTR, position, queries, pages, countries and devices, read from Google.' };
}

export function analyticsStatus(): Integration {
  const missing: string[] = [];
  if (!process.env.PLAUSIBLE_API_KEY) missing.push('PLAUSIBLE_API_KEY');
  if (!process.env.PLAUSIBLE_SITE_ID && !process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN) missing.push('PLAUSIBLE_SITE_ID or NEXT_PUBLIC_PLAUSIBLE_DOMAIN');
  return { id: 'analytics', name: 'Website analytics (Plausible)', connected: missing.length === 0, missing, note: 'Visitors, page views, top pages, sources, devices and countries.' };
}

// ---- Search Console ----
let token: { value: string; exp: number } | null = null;

type Fetch = typeof fetch;
const b64 = (v: string | Buffer) => Buffer.from(v).toString('base64url');

async function gscToken(f: Fetch): Promise<string> {
  if (token && token.exp > Date.now() + 60_000) return token.value;
  const c = gscCredentials();
  if (!c) throw new Error('not configured');
  const now = Math.floor(Date.now() / 1000);
  const head = b64(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = b64(JSON.stringify({ iss: c.email, scope: 'https://www.googleapis.com/auth/webmasters.readonly', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 }));
  const sig = crypto.sign('RSA-SHA256', Buffer.from(head + '.' + claim), c.key).toString('base64url');
  const res = await f('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${head}.${claim}.${sig}` }),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error('Google refused the service account (' + res.status + ')');
  const j = (await res.json()) as { access_token: string; expires_in: number };
  token = { value: j.access_token, exp: Date.now() + j.expires_in * 1000 };
  return token.value;
}

export type GscRow = { keys: string[]; clicks: number; impressions: number; ctr: number; position: number };
export type GscDimension = 'date' | 'query' | 'page' | 'country' | 'device';

/** One Search Analytics query. Dates are YYYY-MM-DD. Throws with a safe message; never includes credentials. */
export async function gscQuery(o: { startDate: string; endDate: string; dimensions: GscDimension[]; rowLimit?: number }, f: Fetch = fetch): Promise<GscRow[]> {
  const site = process.env.GSC_SITE_URL;
  if (!site) throw new Error('not configured');
  const res = await f(`https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(site)}/searchAnalytics/query`, {
    method: 'POST',
    headers: { authorization: 'Bearer ' + (await gscToken(f)), 'content-type': 'application/json' },
    body: JSON.stringify({ startDate: o.startDate, endDate: o.endDate, dimensions: o.dimensions, rowLimit: o.rowLimit ?? 25 }),
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw new Error('Search Console returned ' + res.status);
  return ((await res.json()) as { rows?: GscRow[] }).rows ?? [];
}

// ---- Plausible ----
export type PlausibleResult = { results: { metrics: number[]; dimensions: string[] }[] };

/** One Stats API v2 query. `range` is Plausible's own: "7d", "30d", "month" or [start, end]. */
export async function plausibleQuery(o: { metrics: string[]; dimensions?: string[]; range: string | [string, string]; limit?: number }, f: Fetch = fetch): Promise<PlausibleResult> {
  const siteId = process.env.PLAUSIBLE_SITE_ID ?? process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN;
  if (!process.env.PLAUSIBLE_API_KEY || !siteId) throw new Error('not configured');
  const host = (process.env.PLAUSIBLE_HOST ?? 'https://plausible.io').replace(/\/+$/, '');
  const res = await f(host + '/api/v2/query', {
    method: 'POST',
    headers: { authorization: 'Bearer ' + process.env.PLAUSIBLE_API_KEY, 'content-type': 'application/json' },
    body: JSON.stringify({ site_id: siteId, metrics: o.metrics, dimensions: o.dimensions ?? [], date_range: o.range, pagination: { limit: o.limit ?? 10, offset: 0 } }),
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw new Error('Plausible returned ' + res.status);
  return (await res.json()) as PlausibleResult;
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
