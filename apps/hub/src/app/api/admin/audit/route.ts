import { adminFromRequest } from '@/lib/auth';
import { runAudit, type Audit } from '@/lib/audit';
import { resolveOrigin } from '@/lib/health';
import { json } from '@/lib/http';
import { rateLimit } from '@/lib/ratelimit';
import { readAudit, saveAudit } from '@/lib/store';
import { site } from '@/site.config';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET(req: Request) {
  const a = adminFromRequest(req);
  if (a instanceof Response) return a;
  return json({ audit: readAudit<Audit>() });
}

/** Runs the audit now (about 100 requests to this site's own pages) and keeps the result. At most three runs a minute. */
export async function POST(req: Request) {
  const a = adminFromRequest(req);
  if (a instanceof Response) return a;
  const limit = rateLimit('audit:' + a.sub, 3, 60_000);
  if (!limit.ok) return json({ error: 'Wait a moment before running it again.' }, 429, { 'retry-after': String(limit.retryAfter) });
  const audit = await runAudit(resolveOrigin(req.headers.get('host'), site.url));
  await saveAudit(audit);
  return json({ audit });
}
