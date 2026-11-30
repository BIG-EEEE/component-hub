import { adminFromRequest } from '@/lib/auth';
import { getChecks, resolveOrigin } from '@/lib/health';
import { json } from '@/lib/http';
import { rateLimit } from '@/lib/ratelimit';
import { clearHealth } from '@/lib/store';
import { site } from '@/site.config';

export const dynamic = 'force-dynamic';

/** Forgets the recorded history (not the live checks, which run again on the next visit). */
export async function DELETE(req: Request) {
  const a = adminFromRequest(req);
  if (a instanceof Response) return a;
  if (!rateLimit('health-clear:' + a.sub, 5, 60_000).ok) return json({ error: 'Wait a moment and try again.' }, 429);
  await clearHealth();
  return json({ ok: true });
}

/** Runs every health check now and returns the full results. Private: it includes details a visitor must not see. */
export async function POST(req: Request) {
  const a = adminFromRequest(req);
  if (a instanceof Response) return a;
  const limit = rateLimit('health:' + a.sub, 6, 60_000);
  if (!limit.ok) return json({ error: 'Wait a moment before running the checks again.' }, 429, { 'retry-after': String(limit.retryAfter) });
  const { checks, at } = await getChecks(resolveOrigin(req.headers.get('host'), site.url), 0, true);
  return json({ checks, at });
}
