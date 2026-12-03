import { hashIp, formTokenOk } from '@/lib/contact';
import { clientIp, json, readJson, sameOrigin } from '@/lib/http';
import { rateLimit } from '@/lib/ratelimit';
import { createSite } from '@/lib/showcase';
import { storage, writable } from '@/lib/store';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

/**
 * "Feature your website": a visitor sends the address of a site that uses our components. Checked here on the server (same origin,
 * rate limit, hidden trap field, signed timing token, the address rules), the site is read for its name and picture, and it is kept as
 * PENDING. Nothing appears publicly until the owner approves it.
 */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ ok: false, message: 'Request not allowed.' }, 403);
  const st = storage();
  if (!(st.durable && writable())) return json({ ok: false, message: 'This form is not connected on this server yet. Please try again later.' }, 503);

  const ip = clientIp(req);
  const limit = rateLimit('showcase:' + ip, 5, 60 * 60_000);
  if (!limit.ok) return json({ ok: false, message: 'You have sent several sites. Please try again later.' }, 429, { 'retry-after': String(limit.retryAfter) });

  const body = await readJson(req, 4096);
  if (!body) return json({ ok: false, message: 'Something was wrong with that request.' }, 400);
  if (typeof body.company === 'string' && body.company.trim() !== '') return json({ ok: true, message: 'Thanks! Your website will be reviewed.' });
  if (!formTokenOk(body.t)) return json({ ok: false, message: 'Please reload the page and try again.' }, 400);

  const r = await createSite(body, { source: 'visitor', ipHash: hashIp(ip) });
  if (!r.ok) return json({ ok: false, message: r.message, errors: r.errors }, r.status);
  return json({ ok: true, message: 'Thanks! We will look at your website and feature it once it is approved.' }, 201);
}
