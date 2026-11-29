import { adminFromRequest } from '@/lib/auth';
import { allAdmins, envAdmins, ownerEmail, validEmail } from '@/lib/auth-core';
import { json, readJson } from '@/lib/http';
import { addAdmin, removeAdmin, storage } from '@/lib/store';

export const dynamic = 'force-dynamic';

/** Registers another admin e-mail. Only the owner can. The address can then sign in with a code, nothing else is shared. */
export async function POST(req: Request) {
  const a = adminFromRequest(req);
  if (a instanceof Response) return a;
  if (a.role !== 'owner') return json({ error: 'Only the owner can register admins.' }, 403);
  const body = await readJson(req, 512);
  if (!body || !validEmail(body.email)) return json({ error: 'Enter a valid e-mail address.' }, 400);
  const email = body.email.trim().toLowerCase();
  if (allAdmins().includes(email)) return json({ error: 'That address is already registered.' }, 409);
  const rec = await addAdmin(email, a.sub);
  return json({ admin: rec, durable: storage().durable }, 201);
}

/** Removes an admin the owner registered here. The owner and addresses set in the environment cannot be removed this way. */
export async function DELETE(req: Request) {
  const a = adminFromRequest(req);
  if (a instanceof Response) return a;
  if (a.role !== 'owner') return json({ error: 'Only the owner can remove admins.' }, 403);
  const body = await readJson(req, 512);
  if (!body || !validEmail(body.email)) return json({ error: 'Enter a valid e-mail address.' }, 400);
  const email = body.email.trim().toLowerCase();
  if (email === ownerEmail() || envAdmins().includes(email)) return json({ error: 'This address is set in the server environment and cannot be removed here.' }, 400);
  return (await removeAdmin(email)) ? json({ ok: true }) : json({ error: 'Not found.' }, 404);
}
