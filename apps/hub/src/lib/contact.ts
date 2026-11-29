// Validation for the public contact form. Everything the browser sends is untrusted: it is checked, trimmed and stripped of
// control characters here, on the server, whatever the form already did. Output is plain text; React escapes it when shown.
import crypto from 'node:crypto';

export const LIMITS = { name: [1, 80], subject: [3, 120], message: [10, 4000], email: [5, 254] } as const;
const EMAIL = /^[^\s@<>"',;]{1,64}@[^\s@<>"',;]{1,190}\.[a-z]{2,}$/i;

/** Removes control characters (keeping newlines in the message) and trims. */
const text = (v: unknown, multiline = false): string =>
  typeof v === 'string' ? v.replace(multiline ? /[\u0000-\u0009\u000B\u000C\u000E-\u001F\u007F]/g : /[\u0000-\u001F\u007F]/g, '').replace(/\r\n?/g, '\n').trim() : '';

export type ContactInput = { name: string; email: string; subject: string; message: string };
export type ContactResult = { ok: true; value: ContactInput } | { ok: false; errors: Partial<Record<keyof ContactInput, string>> };

export function validateContact(body: Record<string, unknown>): ContactResult {
  const value: ContactInput = { name: text(body.name), email: text(body.email).toLowerCase(), subject: text(body.subject), message: text(body.message, true) };
  const errors: Partial<Record<keyof ContactInput, string>> = {};
  if (value.name.length < LIMITS.name[0]) errors.name = 'Enter your name.';
  else if (value.name.length > LIMITS.name[1]) errors.name = `Keep your name under ${LIMITS.name[1]} characters.`;
  if (!EMAIL.test(value.email) || value.email.length > LIMITS.email[1]) errors.email = 'Enter a valid e-mail address.';
  if (value.subject.length < LIMITS.subject[0]) errors.subject = 'Add a short subject.';
  else if (value.subject.length > LIMITS.subject[1]) errors.subject = `Keep the subject under ${LIMITS.subject[1]} characters.`;
  if (value.message.length < LIMITS.message[0]) errors.message = `Write at least ${LIMITS.message[0]} characters.`;
  else if (value.message.length > LIMITS.message[1]) errors.message = `Keep the message under ${LIMITS.message[1]} characters.`;
  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, value };
}

// ---- bot checks ----
// The form carries a hidden field real people never fill, and a signed timestamp token. A bot that posts instantly, or
// replays an old token, is dropped. The token needs a stable secret; without one only the hidden field is used.
const secret = () => process.env.FORM_SECRET ?? process.env.ADMIN_SESSION_SECRET ?? '';
const tokenMac = (ts: string) => crypto.createHmac('sha256', secret()).update('form|' + ts).digest('base64url');

export function formToken(now = Date.now()): string {
  if (!secret()) return '';
  const ts = String(Math.floor(now / 1000));
  return ts + '.' + tokenMac(ts);
}

/** True if the token is genuine and the form was open for at least `minSeconds` and at most two hours. */
export function formTokenOk(token: unknown, now = Date.now(), minSeconds = 3): boolean {
  if (!secret()) return true;
  if (typeof token !== 'string') return false;
  const [ts, mac] = token.split('.');
  if (!ts || !mac || !/^\d{9,11}$/.test(ts)) return false;
  const a = Buffer.from(mac), b = Buffer.from(tokenMac(ts));
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  const age = now / 1000 - Number(ts);
  return age >= minSeconds && age <= 2 * 60 * 60;
}

export const hashIp = (ip: string): string => crypto.createHmac('sha256', secret() || 'no-secret').update('ip|' + ip).digest('hex').slice(0, 16);
