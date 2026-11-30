import { adminFromRequest } from '@/lib/auth';
import { json, readJson } from '@/lib/http';
import { FIELDS, integrationState, overlay, safeHost, testGsc, testPlausible, type IntegrationId } from '@/lib/integrations';
import { rateLimit } from '@/lib/ratelimit';
import { saveIntegrationValues, writable } from '@/lib/store';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

const ids = Object.keys(FIELDS) as IntegrationId[];

export async function GET(req: Request) {
  const a = adminFromRequest(req);
  if (a instanceof Response) return a;
  return json({ plausible: integrationState('plausible'), gsc: integrationState('gsc') });
}

type Body = { id?: unknown; action?: unknown; values?: unknown };

/** Collects only the known fields, as trimmed strings of a sane size. */
function pick(id: IntegrationId, raw: unknown): Record<string, string> | string {
  const out: Record<string, string> = {};
  const src = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  for (const f of FIELDS[id]) {
    const v = src[f.name];
    if (v === undefined) continue;
    if (typeof v !== 'string') return f.name + ' must be text.';
    const t = v.replace(/\r\n/g, '\n').trim();
    if (t.length > (f.name === 'GSC_SERVICE_ACCOUNT_JSON' ? 8000 : 300)) return f.name + ' is too long.';
    out[f.name] = t;
  }
  return out;
}

/** Problems with the values themselves, before anything is saved or tested. */
function problems(v: Record<string, string>): string | null {
  if (v.PLAUSIBLE_HOST && !safeHost(v.PLAUSIBLE_HOST)) return 'The host must be a public address starting with https://.';
  if (v.PLAUSIBLE_SITE_ID && !/^[a-z0-9.-]+\.[a-z]{2,}(\/[\w./-]*)?$/i.test(v.PLAUSIBLE_SITE_ID)) return 'The site should look like nexxbuild.org (no https://).';
  if (v.GSC_SITE_URL && !/^(sc-domain:[a-z0-9.-]+\.[a-z]{2,}|https:\/\/[^\s/]+\.[a-z]{2,}\/\S*)$/i.test(v.GSC_SITE_URL)) return 'The property must be sc-domain:yourdomain.com or a full https:// address ending in a slash.';
  if (v.GSC_SERVICE_ACCOUNT_JSON) {
    try {
      const j = JSON.parse(v.GSC_SERVICE_ACCOUNT_JSON) as { type?: string; client_email?: string; private_key?: string };
      if (!j.client_email || !j.private_key || !j.private_key.includes('BEGIN PRIVATE KEY')) return 'That JSON is not a service-account key: it needs client_email and private_key.';
      if (j.type && j.type !== 'service_account') return 'That JSON is not a service-account key.';
    } catch { return 'That is not valid JSON. Paste the whole key file, including the curly braces.'; }
  }
  return null;
}

/**
 * action "test": try the submitted values (blank fields use what is already saved) without storing anything.
 * action "save": store the submitted values, encrypted. A blank field is left as it is.
 * action "clear": remove what was saved in the dashboard (a value set on the server stays).
 */
export async function POST(req: Request) {
  const a = adminFromRequest(req);
  if (a instanceof Response) return a;
  const body = (await readJson(req, 12_000)) as Body | null;
  if (!body) return json({ error: 'Send a JSON object.' }, 400);
  const id = ids.find((i) => i === body.id);
  const action = body.action;
  if (!id || (action !== 'test' && action !== 'save' && action !== 'clear')) return json({ error: 'Unknown request.' }, 400);

  const limit = rateLimit(`integrations:${action}:${a.sub}`, action === 'test' ? 8 : 20, 60_000);
  if (!limit.ok) return json({ error: 'Wait a moment and try again.' }, 429, { 'retry-after': String(limit.retryAfter) });

  if (action === 'clear') {
    if (!writable()) return json({ error: 'Storage is not writable on this server.' }, 503);
    await saveIntegrationValues(Object.fromEntries(FIELDS[id].map((f) => [f.name, ''])));
    return json({ ok: true, state: integrationState(id) });
  }

  const values = pick(id, body.values);
  if (typeof values === 'string') return json({ error: values }, 400);
  const bad = problems(values);
  if (bad) return json({ error: bad }, 400);

  if (action === 'test') {
    const cfg = overlay(values);
    return json({ result: id === 'plausible' ? await testPlausible(cfg) : await testGsc(cfg) });
  }

  const filled = Object.fromEntries(Object.entries(values).filter(([, v]) => v));
  if (Object.keys(filled).length === 0) return json({ error: 'Nothing to save: fill in at least one field.' }, 400);
  if (!writable()) return json({ error: 'Storage is not writable on this server.' }, 503);
  try { await saveIntegrationValues(filled); }
  catch { return json({ error: 'Could not save. The server needs ADMIN_SESSION_SECRET (at least 32 characters) to encrypt secrets.' }, 500); }
  return json({ ok: true, state: integrationState(id) });
}
