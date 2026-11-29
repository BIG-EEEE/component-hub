import { CHALLENGE_COOKIE, clearChallengeCookie, readCookie, sessionCookie, verifyCode } from '@/lib/auth-core';
import { isSecure } from '@/lib/auth';
import { clientIp, json, readJson, sameOrigin } from '@/lib/http';

export const dynamic = 'force-dynamic';

/** Step two of sign-in: check the code against the signed challenge cookie and, if right, start a session. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ ok: false, message: 'Request not allowed.' }, 403);
  const body = await readJson(req, 1024);
  if (!body) return json({ ok: false, message: 'Enter the 6-digit code.' }, 400);

  const r = verifyCode(body.email, body.code, readCookie(req.headers.get('cookie'), CHALLENGE_COOKIE), clientIp(req));
  if (!r.ok) return json({ ok: false, message: r.message }, r.status, r.retryAfter ? { 'retry-after': String(r.retryAfter) } : {});

  const secure = isSecure(req);
  const res = json({ ok: true, redirect: '/admin' });
  res.headers.append('set-cookie', sessionCookie(r.token, secure));
  res.headers.append('set-cookie', clearChallengeCookie(secure));
  return res;
}
