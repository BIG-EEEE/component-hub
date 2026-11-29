import { adminFromRequest } from '@/lib/auth';
import { runGeoAudit, type GeoAudit } from '@/lib/geo-audit';
import { resolveOrigin } from '@/lib/health';
import { json } from '@/lib/http';
import { rateLimit } from '@/lib/ratelimit';
import { readGeoAudit, saveGeoAudit } from '@/lib/store';
import { site } from '@/site.config';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET(req: Request) {
  const a = adminFromRequest(req);
  if (a instanceof Response) return a;
  return json({ audit: readGeoAudit<GeoAudit>() });
}

/** Runs the GEO audit now against this site's own pages and keeps the result. At most three runs a minute. */
export async function POST(req: Request) {
  const a = adminFromRequest(req);
  if (a instanceof Response) return a;
  const limit = rateLimit('geo:' + a.sub, 3, 60_000);
  if (!limit.ok) return json({ error: 'Wait a moment before running it again.' }, 429, { 'retry-after': String(limit.retryAfter) });
  const audit = await runGeoAudit(resolveOrigin(req.headers.get('host'), site.url));
  await saveGeoAudit(audit);
  return json({ audit });
}
