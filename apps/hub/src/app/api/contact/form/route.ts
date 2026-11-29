import { formToken } from '@/lib/contact';
import { mailStatus } from '@/lib/email';
import { clientIp, json } from '@/lib/http';
import { rateLimit } from '@/lib/ratelimit';
import { storage } from '@/lib/store';

export const dynamic = 'force-dynamic';

/**
 * What the contact form needs at the moment it is shown: a fresh signed timing token (the bot check measures from here) and whether a
 * message sent now can really be kept or e-mailed. Fetched by the browser so the page itself can be built ahead of time.
 */
export async function GET(req: Request) {
  if (!rateLimit('contact-form:' + clientIp(req), 60, 60_000).ok) return json({ error: 'Too many requests.' }, 429);
  return json({ token: formToken(), available: storage().durable || mailStatus().contactNotifications });
}
