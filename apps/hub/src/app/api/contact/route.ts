import { hashIp, formTokenOk, validateContact } from '@/lib/contact';
import { sendContactNotification, mailStatus } from '@/lib/email';
import { clientIp, json, readJson, sameOrigin } from '@/lib/http';
import { rateLimit } from '@/lib/ratelimit';
import { addMessage, storage, writable } from '@/lib/store';

export const dynamic = 'force-dynamic';

/**
 * The public contact form. Everything is checked here on the server: same origin, size, rate limit, a hidden honeypot field,
 * a signed "form was open a few seconds" token, then field validation. The reply says only what really happened: kept in
 * the admin inbox, sent by e-mail, or neither (in which case the visitor is told it did not go through).
 */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ ok: false, message: 'Request not allowed.' }, 403);

  const st = storage(), mail = mailStatus();
  const canStore = st.durable && writable();
  if (!canStore && !mail.contactNotifications) {
    return json({ ok: false, message: 'The contact form is not connected on this server yet. Please reach out on GitHub instead.' }, 503);
  }

  const ip = clientIp(req);
  const limit = rateLimit('contact:' + ip, 5, 60 * 60_000);
  if (!limit.ok) return json({ ok: false, message: 'You have sent several messages. Please try again later.' }, 429, { 'retry-after': String(limit.retryAfter) });

  const body = await readJson(req, 8192);
  if (!body) return json({ ok: false, message: 'Something was wrong with that message.' }, 400);

  // A person never sees the hidden field. A bot that fills it gets the same success reply and nothing is kept.
  if (typeof body.website === 'string' && body.website.trim() !== '') return json({ ok: true, message: 'Thanks, your message was received.' });
  if (!formTokenOk(body.t)) return json({ ok: false, message: 'Please reload the page and try again.' }, 400);

  const v = validateContact(body);
  if (!v.ok) return json({ ok: false, message: 'Please check the highlighted fields.', errors: v.errors }, 400);

  let stored = false, emailed = false;
  if (canStore) { try { await addMessage({ ...v.value, ipHash: hashIp(ip) }); stored = true; } catch { /* reported below */ } }
  if (mail.contactNotifications) emailed = await sendContactNotification(v.value);
  if (!stored && !emailed) return json({ ok: false, message: 'Your message could not be delivered. Please try again later.' }, 503);

  return json({ ok: true, message: stored ? 'Thanks, your message was received.' : 'Thanks, your message was sent.' }, 201);
}
