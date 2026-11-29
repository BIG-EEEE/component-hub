import { clearChallengeCookie, clearSessionCookie } from '@/lib/auth-core';
import { isSecure } from '@/lib/auth';
import { json, sameOrigin } from '@/lib/http';

export const dynamic = 'force-dynamic';

/** Signs out by clearing both cookies. The session token itself expires on its own within eight hours. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ ok: false }, 403);
  const secure = isSecure(req);
  const res = json({ ok: true });
  res.headers.append('set-cookie', clearSessionCookie(secure));
  res.headers.append('set-cookie', clearChallengeCookie(secure));
  return res;
}
