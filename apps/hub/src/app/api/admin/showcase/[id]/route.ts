import { adminFromRequest } from '@/lib/auth';
import { json, readJson } from '@/lib/http';
import { cleanComponents } from '@/lib/showcase';
import { deleteSite, getSite, setSiteComponents, setSiteStatus, type SiteStatus } from '@/lib/store';

export const dynamic = 'force-dynamic';

const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const STATUS = new Set<SiteStatus>(['pending', 'approved', 'rejected']);
type Ctx = { params: Promise<{ id: string }> };

/** Approve, reject or put a site back to pending, and/or set which components it uses. Body: status and/or components. */
export async function PATCH(req: Request, { params }: Ctx) {
  const a = adminFromRequest(req);
  if (a instanceof Response) return a;
  const { id } = await params;
  if (!ID.test(id) || !getSite(id)) return json({ error: 'Not found.' }, 404);
  const body = await readJson(req, 512);
  if (body && 'components' in body) return json({ site: await setSiteComponents(id, cleanComponents(body.components)) });
  const status = body?.status;
  if (typeof status !== 'string' || !STATUS.has(status as SiteStatus)) return json({ error: 'Status must be pending, approved or rejected.' }, 400);
  return json({ site: await setSiteStatus(id, status as SiteStatus) });
}

/** Removes a site and its stored pictures for good. */
export async function DELETE(req: Request, { params }: Ctx) {
  const a = adminFromRequest(req);
  if (a instanceof Response) return a;
  const { id } = await params;
  if (!ID.test(id)) return json({ error: 'Not found.' }, 404);
  return (await deleteSite(id)) ? json({ ok: true }) : json({ error: 'Not found.' }, 404);
}
