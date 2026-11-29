// Admin sign-in by one-time code, with no passwords anywhere.
//
//   ADMIN_EMAILS          comma-separated list of registered admin e-mails. The first one is the owner and can register others.
//   ADMIN_SESSION_SECRET  at least 32 random characters. Signs the sign-in challenge and the session cookie.
//   ADMIN_SESSION_EPOCH   optional; change it to sign every admin out at once.
//
// Flow: the visitor gives an e-mail. If it is registered, a 6-digit code is e-mailed and a signed challenge cookie is set. The
// response and its timing are the same for an address that is not registered, so the form cannot be used to find admins.
// The visitor sends the code back; the server recomputes the signature from the cookie and the code and, if it matches and
// has not expired, starts a session. Nothing about the code is stored on the server: the challenge is a keyed MAC, so it
// cannot be guessed offline without ADMIN_SESSION_SECRET, and online guesses are rate limited.
import crypto from 'node:crypto';
import { rateLimit } from './ratelimit.ts';
import { listAdmins } from './store.ts';

export const SESSION_COOKIE = 'nx_admin';
export const CHALLENGE_COOKIE = 'nx_otp';
export const SESSION_TTL_S = 8 * 60 * 60;
export const OTP_TTL_S = 10 * 60;
export const OTP_LENGTH = 6;

const clean = (s: string) => s.trim().toLowerCase();
const EMAIL = /^[^\s@<>"',;]{1,64}@[^\s@<>"',;]{1,190}\.[a-z]{2,}$/i;
export const validEmail = (s: unknown): s is string => typeof s === 'string' && s.length <= 254 && EMAIL.test(s.trim());

/** Admins registered in the environment. The first is the owner. */
export function envAdmins(): string[] {
  const list = (process.env.ADMIN_EMAILS ?? process.env.ADMIN_EMAIL ?? '').split(',').map(clean).filter((e) => e && EMAIL.test(e));
  return [...new Set(list)];
}
export const ownerEmail = (): string => envAdmins()[0] ?? '';

/** Every registered admin: the environment list plus the ones the owner added in Settings. */
export function allAdmins(): string[] { return [...new Set([...envAdmins(), ...listAdmins().map((a) => clean(a.email))])]; }
export const isRegistered = (email: string): boolean => allAdmins().includes(clean(email));
export const roleOf = (email: string): 'owner' | 'admin' => (clean(email) === ownerEmail() ? 'owner' : 'admin');

export type AdminConfig = { configured: boolean; problems: string[]; admins: number };
export function adminConfig(): AdminConfig {
  const problems: string[] = [];
  if (envAdmins().length === 0) problems.push('ADMIN_EMAILS is not set (at least one registered e-mail is needed)');
  if ((process.env.ADMIN_SESSION_SECRET ?? '').length < 32) problems.push('ADMIN_SESSION_SECRET must be at least 32 characters');
  return { configured: problems.length === 0, problems, admins: envAdmins().length };
}

/** How a code reaches the admin: by e-mail (Resend), printed to the server console in development, or not at all. */
export type OtpDelivery = 'email' | 'console' | 'none';
export function otpDelivery(): OtpDelivery {
  if (process.env.RESEND_API_KEY && (process.env.OTP_FROM_EMAIL ?? process.env.CONTACT_FROM_EMAIL)) return 'email';
  return process.env.NODE_ENV !== 'production' ? 'console' : 'none';
}

const b64 = (s: string) => Buffer.from(s).toString('base64url');
const mac = (data: string) => crypto.createHmac('sha256', process.env.ADMIN_SESSION_SECRET ?? '').update(data).digest('base64url');
const safeEq = (a: string, b: string) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && crypto.timingSafeEqual(x, y); };

// ---- the one-time code ----
type Challenge = { e: string; x: number; n: string };
const chalMac = (c: Challenge, code: string) => mac(`otp|${c.e}|${c.x}|${c.n}|${code}`);

/** The challenge cookie value for `code` sent to `email`. */
export function createChallenge(email: string, code: string, now = Date.now()): string {
  const c: Challenge = { e: clean(email), x: Math.floor(now / 1000) + OTP_TTL_S, n: crypto.randomBytes(9).toString('base64url') };
  return b64(JSON.stringify(c)) + '.' + chalMac(c, code);
}

const used = new Map<string, number>(); // challenge nonces already redeemed on this instance
/** True if the cookie is genuine, unexpired, for this e-mail, matches the code, and has not been used here before. */
export function checkChallenge(cookie: string | undefined, email: string, code: string, now = Date.now()): boolean {
  if (!cookie || !/^\d{6}$/.test(code)) return false;
  const [body, sig] = cookie.split('.');
  if (!body || !sig) return false;
  try {
    const c = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as Challenge;
    if (typeof c.e !== 'string' || typeof c.x !== 'number' || typeof c.n !== 'string') return false;
    if (c.x * 1000 < now || c.e !== clean(email) || used.has(c.n)) return false;
    if (!safeEq(sig, chalMac(c, code))) return false;
    used.set(c.n, c.x * 1000);
    for (const [k, v] of used) if (v < now) used.delete(k);
    return true;
  } catch { return false; }
}

export type CodeRequest = { status: 200 | 400 | 404 | 429 | 503; body: { ok: boolean; message: string; retryAfter?: number }; cookie?: string };

/** Starts a sign-in. `send` delivers the code and says whether it worked. */
export async function requestCode(emailRaw: unknown, ip: string, send: (to: string, code: string) => Promise<boolean>, now = Date.now()): Promise<CodeRequest> {
  if (!adminConfig().configured) return { status: 503, body: { ok: false, message: 'The admin area is not configured on this server.' } };
  if (otpDelivery() === 'none') return { status: 503, body: { ok: false, message: 'Sign-in e-mail is not set up on this server.' } };
  if (!validEmail(emailRaw)) return { status: 400, body: { ok: false, message: 'Enter a valid e-mail address.' } };
  const email = clean(emailRaw);
  const byIp = rateLimit('otp:send:ip:' + ip, 10, 15 * 60_000, now);
  if (!byIp.ok) return { status: 429, body: { ok: false, message: 'Too many requests. Try again later.', retryAfter: byIp.retryAfter } };
  const byEmail = rateLimit('otp:send:email:' + email, 3, 10 * 60_000, now);
  if (!byEmail.ok) return { status: 429, body: { ok: false, message: 'A code was sent recently. Wait a few minutes and try again.', retryAfter: byEmail.retryAfter } };

  // An address that is not registered is told so, on the e-mail step, instead of being sent on to a code screen it can never use.
  // The per-address and per-IP limits above still apply, so this cannot be used to probe the list quickly.
  if (!isRegistered(email)) return { status: 404, body: { ok: false, message: 'That e-mail is not registered for admin access.' } };

  const code = String(crypto.randomInt(100000, 1000000));
  // A failed send is logged by the sender; the person sees the same screen and can ask for a new code.
  await send(email, code);
  return { status: 200, body: { ok: true, message: 'A 6-digit code is on its way.' }, cookie: createChallenge(email, code, now) };
}

export type SignIn = { ok: true; token: string; email: string } | { ok: false; status: 400 | 401 | 429 | 503; message: string; retryAfter?: number };

/** Checks the code against the challenge cookie and, if right, returns a session token. One message for every failure. */
export function verifyCode(emailRaw: unknown, codeRaw: unknown, challengeCookie: string | undefined, ip: string, now = Date.now()): SignIn {
  if (!adminConfig().configured) return { ok: false, status: 503, message: 'The admin area is not configured on this server.' };
  const byIp = rateLimit('otp:verify:ip:' + ip, 12, 10 * 60_000, now);
  if (!byIp.ok) return { ok: false, status: 429, message: 'Too many attempts. Try again later.', retryAfter: byIp.retryAfter };
  if (!validEmail(emailRaw) || typeof codeRaw !== 'string' || !/^\d{6}$/.test(codeRaw)) return { ok: false, status: 400, message: 'Enter the 6-digit code.' };
  const email = clean(emailRaw);
  const byEmail = rateLimit('otp:verify:email:' + email, 5, 10 * 60_000, now);
  if (!byEmail.ok) return { ok: false, status: 429, message: 'Too many attempts. Request a new code in a few minutes.', retryAfter: byEmail.retryAfter };
  if (!checkChallenge(challengeCookie, email, codeRaw, now) || !isRegistered(email)) return { ok: false, status: 401, message: 'That code is not right, or it has expired.' };
  return { ok: true, token: createSession(email, now), email };
}

// ---- the session ----
export type Session = { sub: string; iat: number; exp: number; epoch: string };

export function createSession(email: string, now = Date.now()): string {
  const s: Session = { sub: clean(email), iat: Math.floor(now / 1000), exp: Math.floor(now / 1000) + SESSION_TTL_S, epoch: process.env.ADMIN_SESSION_EPOCH ?? '0' };
  const body = b64(JSON.stringify(s));
  return body + '.' + mac('session|' + body);
}

/** The session if the signature is genuine, it is unexpired, the epoch matches and the e-mail is still registered. */
export function verifySession(token: string | undefined | null, now = Date.now()): Session | null {
  if (!token || !adminConfig().configured) return null;
  const [body, sig] = token.split('.');
  if (!body || !sig || !safeEq(sig, mac('session|' + body))) return null;
  try {
    const s = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as Session;
    if (typeof s.sub !== 'string' || typeof s.exp !== 'number' || s.exp * 1000 < now) return null;
    if (s.epoch !== (process.env.ADMIN_SESSION_EPOCH ?? '0') || !isRegistered(s.sub)) return null;
    return s;
  } catch { return null; }
}

// ---- cookies ----
const attrs = (secure: boolean) => `Path=/; HttpOnly; SameSite=Strict${secure ? '; Secure' : ''}`;
export const sessionCookie = (token: string, secure: boolean) => `${SESSION_COOKIE}=${token}; ${attrs(secure)}; Max-Age=${SESSION_TTL_S}`;
export const clearSessionCookie = (secure: boolean) => `${SESSION_COOKIE}=; ${attrs(secure)}; Max-Age=0`;
export const challengeCookie = (value: string, secure: boolean) => `${CHALLENGE_COOKIE}=${value}; ${attrs(secure)}; Max-Age=${OTP_TTL_S}`;
export const clearChallengeCookie = (secure: boolean) => `${CHALLENGE_COOKIE}=; ${attrs(secure)}; Max-Age=0`;

export function readCookie(header: string | null, name: string): string | undefined {
  if (!header) return undefined;
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return undefined;
}
