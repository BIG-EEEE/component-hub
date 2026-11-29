import { getChecks, publicView, resolveOrigin } from '@/lib/health';
import { clientIp, json } from '@/lib/http';
import { rateLimit } from '@/lib/ratelimit';
import { site } from '@/site.config';

export const dynamic = 'force-dynamic';

/** Public service status. Only the four public services, each as checked within the last minute. No configuration, no detail. */
export async function GET(req: Request) {
  if (!rateLimit('status:' + clientIp(req), 30, 60_000).ok) return json({ error: 'Too many requests.' }, 429);
  const { checks } = await getChecks(resolveOrigin(req.headers.get('host'), site.url), 60_000);
  return json(publicView(checks), 200, { 'cache-control': 'public, max-age=30' });
}
