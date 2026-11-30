// Encryption at rest for the few secrets an admin saves in the dashboard (API keys, a service-account key).
// AES-256-GCM with a key derived from ADMIN_SESSION_SECRET, so the data file on disk is useless without the server's
// environment. Rotating that secret makes the saved values unreadable on purpose; they have to be entered again.
import crypto from 'node:crypto';

let cached: { secret: string; key: Buffer } | null = null;
function key(): Buffer {
  const secret = process.env.ADMIN_SESSION_SECRET ?? '';
  if (secret.length < 32) throw new Error('ADMIN_SESSION_SECRET is not set, so secrets cannot be stored safely.');
  if (cached?.secret === secret) return cached.key;
  cached = { secret, key: crypto.scryptSync(secret, 'nexxbuild-integrations-v1', 32) };
  return cached.key;
}

/** Encrypts a JSON value into one opaque string: version.iv.tag.ciphertext (all base64url). */
export function seal(value: unknown): string {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', key(), iv);
  const body = Buffer.concat([c.update(JSON.stringify(value), 'utf8'), c.final()]);
  return ['v1', iv.toString('base64url'), c.getAuthTag().toString('base64url'), body.toString('base64url')].join('.');
}

/** The value sealed by `seal`, or null if the text is damaged, was changed, or was sealed under another secret. */
export function open<T>(text: string): T | null {
  try {
    const [v, iv, tag, body] = text.split('.');
    if (v !== 'v1' || !iv || !tag || !body) return null;
    const d = crypto.createDecipheriv('aes-256-gcm', key(), Buffer.from(iv, 'base64url'));
    d.setAuthTag(Buffer.from(tag, 'base64url'));
    return JSON.parse(Buffer.concat([d.update(Buffer.from(body, 'base64url')), d.final()]).toString('utf8')) as T;
  } catch { return null; }
}
