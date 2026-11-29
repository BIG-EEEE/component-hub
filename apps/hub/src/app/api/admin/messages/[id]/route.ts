import { adminFromRequest } from '@/lib/auth';
import { json, readJson } from '@/lib/http';
import { deleteMessage, getMessage, updateMessage, type MessageStatus } from '@/lib/store';

export const dynamic = 'force-dynamic';

const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const STATUS = new Set<MessageStatus>(['unread', 'read', 'archived']);

type Ctx = { params: Promise<{ id: string }> };

/** Marks a message unread, read or archived. */
export async function PATCH(req: Request, { params }: Ctx) {
  const a = adminFromRequest(req);
  if (a instanceof Response) return a;
  const { id } = await params;
  if (!ID.test(id)) return json({ error: 'Not found.' }, 404);
  const body = await readJson(req, 512);
  const status = body?.status;
  if (typeof status !== 'string' || !STATUS.has(status as MessageStatus)) return json({ error: 'Status must be unread, read or archived.' }, 400);
  if (!getMessage(id)) return json({ error: 'Not found.' }, 404);
  return json({ message: await updateMessage(id, status as MessageStatus) });
}

/** Deletes a message for good. */
export async function DELETE(req: Request, { params }: Ctx) {
  const a = adminFromRequest(req);
  if (a instanceof Response) return a;
  const { id } = await params;
  if (!ID.test(id)) return json({ error: 'Not found.' }, 404);
  return (await deleteMessage(id)) ? json({ ok: true }) : json({ error: 'Not found.' }, 404);
}
