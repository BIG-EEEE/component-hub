// Which website addresses may be featured. The rule is deliberately strict:
//   - a real registered domain on a real, verified extension (the ICANN list: .com, .org, .dev, .io, .gh, .co.uk ...), or
//   - a *.vercel.app address.
// Everything else is refused: raw IP addresses, localhost, ports, and free-hosting addresses such as name.netlify.app,
// name.github.io or name.pages.dev. (They sit on the "private" part of the public-suffix list, which is how they are told apart.)
import { parse } from 'tldts';

export type SiteUrl = { ok: true; url: string; host: string; kind: 'domain' | 'vercel' } | { ok: false; reason: string };

const clean = (v: unknown) => (typeof v === 'string' ? v.replace(/[\u0000-\u001F\u007F]/g, '').trim() : '');

export function checkSiteUrl(input: unknown): SiteUrl {
  let raw = clean(input);
  if (!raw) return { ok: false, reason: 'Enter the address of your website.' };
  if (raw.length > 300) return { ok: false, reason: 'That address is too long.' };
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(raw)) raw = 'https://' + raw;

  let u: URL;
  try { u = new URL(raw); } catch { return { ok: false, reason: 'That does not look like a website address.' }; }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return { ok: false, reason: 'Use a normal website address (https://...).' };
  if (u.username || u.password) return { ok: false, reason: 'Remove the user name and password from the address.' };
  if (u.port) return { ok: false, reason: 'Addresses with a port number are not accepted.' };

  const host = u.hostname.toLowerCase().replace(/\.$/, '');
  const t = parse(host, { allowPrivateDomains: true });
  if (t.isIp || host === 'localhost' || !host.includes('.')) return { ok: false, reason: 'Use a real domain name, not an IP address or localhost.' };

  // *.vercel.app is the one hosting address we allow.
  if (host.endsWith('.vercel.app') && host !== 'vercel.app' && /^[a-z0-9-]+(\.[a-z0-9-]+)*$/.test(host)) {
    return { ok: true, url: 'https://' + host, host, kind: 'vercel' };
  }
  // Otherwise it must be a registered domain on a verified (ICANN) extension, and not a subdomain of a free host.
  if (!t.domain || !t.isIcann || t.isPrivate) return { ok: false, reason: 'Only real domains (for example yourname.com) and vercel.app addresses are accepted.' };
  return { ok: true, url: 'https://' + host, host, kind: 'domain' };
}

/** The same host, compared without a leading "www.", for spotting a site that was already sent. */
export const siteKey = (host: string) => host.replace(/^www\./, '');
