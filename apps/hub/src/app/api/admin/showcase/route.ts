import { adminFromRequest } from '@/lib/auth';
import { hashIp } from '@/lib/contact';
import { clientIp, json, readJson } from '@/lib/http';
import { createSite } from '@/lib/showcase';
import { listSites, type SiteStatus } from '@/lib/store';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

/** The owner's list of featured sites. Query: status (pending, approved, rejected, all). */
export async function GET(req: Request) {
  const a = adminFromRequest(req);
  if (a instanceof Response) return a;
  const s = new URL(req.url).searchParams.get('status') ?? 'all';
  return json({ sites: listSites((['pending', 'approved', 'rejected'].includes(s) ? s : 'all') as SiteStatus | 'all') });
}

/** The owner adds a site directly. It is read like a visitor's and approved at once. */
export async function POST(req: Request) {
  const a = adminFromRequest(req);
  if (a instanceof Response) return a;
  const body = await readJson(req, 4096);
  if (!body) return json({ ok: false, message: 'Something was wrong with that request.' }, 400);
  const r = await createSite(body, { source: 'admin', ipHash: hashIp(clientIp(req)) });
  return r.ok ? json({ ok: true, site: r.site }, 201) : json({ ok: false, message: r.message, errors: r.errors }, r.status);
}
