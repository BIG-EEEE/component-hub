import { adminFromRequest } from '@/lib/auth';
import { json } from '@/lib/http';
import { listMessages, type MessageStatus } from '@/lib/store';

export const dynamic = 'force-dynamic';

const STATUSES = new Set(['inbox', 'all', 'unread', 'read', 'archived']);

/** The admin's message list. Query: q (text search), status (inbox, all, unread, read, archived). */
export async function GET(req: Request) {
  const a = adminFromRequest(req);
  if (a instanceof Response) return a;
  const url = new URL(req.url);
  const status = url.searchParams.get('status') ?? 'inbox';
  const q = (url.searchParams.get('q') ?? '').slice(0, 100);
  return json({ messages: listMessages({ q, status: (STATUSES.has(status) ? status : 'inbox') as MessageStatus | 'all' | 'inbox' }) });
}
