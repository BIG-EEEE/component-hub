import { challengeCookie, otpDelivery, requestCode } from '@/lib/auth-core';
import { isSecure } from '@/lib/auth';
import { sendSignInCode } from '@/lib/email';
import { clientIp, json, readJson, sameOrigin } from '@/lib/http';

export const dynamic = 'force-dynamic';

/** Step one of sign-in: send a 6-digit code to a registered e-mail. The reply is the same whether or not the address is registered. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ ok: false, message: 'Request not allowed.' }, 403);
  const body = await readJson(req, 1024);
  if (!body) return json({ ok: false, message: 'Enter a valid e-mail address.' }, 400);

  // In `next dev` with no mail provider the code is also handed back so it can be shown on the page. Never in production.
  let devCode: string | undefined;
  const send = async (to: string, code: string) => {
    const ok = await sendSignInCode(to, code);
    if (ok && process.env.NODE_ENV === 'development' && otpDelivery() === 'console') devCode = code;
    return ok;
  };

  const r = await requestCode(body.email, clientIp(req), send);
  const headers: Record<string, string> = r.body.retryAfter ? { 'retry-after': String(r.body.retryAfter) } : {};
  const res = json(devCode ? { ...r.body, devCode } : r.body, r.status, headers);
  if (r.cookie) res.headers.append('set-cookie', challengeCookie(r.cookie, isSecure(req)));
  return res;
}
