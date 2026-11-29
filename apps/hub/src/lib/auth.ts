import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { SESSION_COOKIE, readCookie, roleOf, verifySession, type Session } from './auth-core.ts';
import { json, sameOrigin } from './http.ts';

/** True when the request arrived over https (directly or through a proxy), so cookies get the Secure flag. */
export function isSecure(req: Request): boolean {
  return (req.headers.get('x-forwarded-proto') ?? new URL(req.url).protocol.replace(':', '')) === 'https';
}

export type Admin = Session & { role: 'owner' | 'admin' };

/** The signed-in admin for a server component, or null. */
export async function getAdmin(): Promise<Admin | null> {
  const s = verifySession((await cookies()).get(SESSION_COOKIE)?.value);
  return s ? { ...s, role: roleOf(s.sub) } : null;
}

/** For pages and layouts: the admin, or a redirect to the sign-in page. Every protected page calls this itself. */
export async function requireAdmin(): Promise<Admin> {
  const a = await getAdmin();
  if (!a) redirect('/admin/login');
  return a;
}

/**
 * For API routes. Returns the admin, or the Response to send back: 401 if not signed in, 403 if a state-changing
 * request does not come from this site (CSRF). Call it first in every /api/admin handler.
 */
export function adminFromRequest(req: Request): Admin | Response {
  const s = verifySession(readCookie(req.headers.get('cookie'), SESSION_COOKIE));
  if (!s) return json({ error: 'Not signed in.' }, 401);
  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && !sameOrigin(req)) return json({ error: 'Request not allowed.' }, 403);
  return { ...s, role: roleOf(s.sub) };
}
