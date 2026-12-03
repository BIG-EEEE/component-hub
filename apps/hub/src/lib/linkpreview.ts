// Reads a public website the way a chat app or LinkedIn does when you paste a link: its name, description, picture and icon.
// The address comes from a stranger, so this is built to be safe to run on the server:
//   - https only; the address must pass checkSiteUrl (real domain, or *.vercel.app), also after every redirect (at most 3);
//   - every connection looks the name up through a guard that refuses private, internal and reserved addresses, at connect
//     time, so a name that later points inward (DNS rebinding) is refused as well;
//   - a short time limit and a hard size limit on every download; pictures are checked by their first bytes, never trusted by type.
import dns from 'node:dns';
import https from 'node:https';
import net from 'node:net';
import { checkSiteUrl } from './siteurl.ts';

export type Preview = { url: string; host: string; title: string; siteName: string; description: string; imageUrl: string | null; iconUrl: string | null };
export type Picture = { bytes: Buffer; ext: 'png' | 'jpg' | 'webp' | 'gif' | 'ico' };

const TIMEOUT_MS = 6000;
const PAGE_MAX = 512 * 1024;

// ---- address guard ----
function ipv4Public(a: number[]): boolean {
  const [p, q] = a as [number, number];
  if (p === 0 || p === 10 || p === 127 || p >= 224) return false;            // this network, private, loopback, multicast, reserved
  if (p === 100 && q >= 64 && q <= 127) return false;                         // carrier-grade NAT
  if (p === 169 && q === 254) return false;                                   // link-local, cloud metadata
  if (p === 172 && q >= 16 && q <= 31) return false;                          // private
  if (p === 192 && (q === 168 || (q === 0 && a[2] === 0) || (q === 0 && a[2] === 2))) return false;
  if (p === 198 && (q === 18 || q === 19 || (q === 51 && a[2] === 100))) return false;
  if (p === 203 && q === 0 && a[2] === 113) return false;
  return true;
}
export function isPublicIp(addr: string): boolean {
  const kind = net.isIP(addr);
  if (kind === 4) return ipv4Public(addr.split('.').map(Number));
  if (kind === 6) {
    const s = addr.toLowerCase();
    const mapped = s.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (mapped) return ipv4Public(mapped[1]!.split('.').map(Number));
    if (s === '::' || s === '::1' || /^f[cd]/.test(s) || /^fe[89ab]/.test(s) || s.startsWith('ff') || s.startsWith('2001:db8') || s.startsWith('64:ff9b')) return false;
    return true;
  }
  return false;
}
const guardedLookup = ((hostname: string, opts: dns.LookupOptions, cb: (...a: unknown[]) => void) => {
  dns.lookup(hostname, { ...opts, all: true }, (err, addrs) => {
    const list = (addrs as dns.LookupAddress[] | undefined) ?? [];
    if (err || list.length === 0) return cb(err ?? new Error('No address'));
    if (list.some((a) => !isPublicIp(a.address))) return cb(new Error('Blocked address'));
    return opts.all ? cb(null, list) : cb(null, list[0]!.address, list[0]!.family);
  });
}) as unknown as net.LookupFunction;

// ---- one guarded download ----
type Got = { status: number; type: string; body: Buffer; location: string | null };
function get(url: string, maxBytes: number, accept: string): Promise<Got> {
  return new Promise((resolve, reject) => {
    const req = https.get(url, { lookup: guardedLookup, timeout: TIMEOUT_MS, headers: { 'user-agent': 'NexxBuildLinkPreview/1.0 (+https://nexxbuild.org/feature)', accept, 'accept-encoding': 'identity' } }, (res) => {
      const chunks: Buffer[] = []; let size = 0;
      res.on('data', (c: Buffer) => { size += c.length; if (size > maxBytes) { chunks.push(c.subarray(0, c.length - (size - maxBytes))); res.destroy(); } else chunks.push(c); });
      const done = () => resolve({ status: res.statusCode ?? 0, type: String(res.headers['content-type'] ?? '').toLowerCase(), body: Buffer.concat(chunks), location: res.headers.location ?? null });
      res.on('end', done); res.on('close', done); res.on('error', reject);
    });
    req.on('timeout', () => req.destroy(new Error('Timed out')));
    req.on('error', reject);
  });
}

/** Follows at most three redirects, each of which must still be an allowed address. */
async function fetchFollow(start: string, maxBytes: number, accept: string, pageRules: boolean): Promise<{ got: Got; url: string }> {
  let url = start;
  for (let i = 0; i <= 3; i++) {
    const got = await get(url, maxBytes, accept);
    if (got.status >= 300 && got.status < 400 && got.location) {
      const next = new URL(got.location, url).toString();
      if (!next.startsWith('https://')) throw new Error('Redirected away from https');
      if (pageRules) { const c = checkSiteUrl(next); if (!c.ok) throw new Error('Redirected to an address that is not allowed'); }
      url = next; continue;
    }
    return { got, url };
  }
  throw new Error('Too many redirects');
}

// ---- reading the page ----
const decode = (s: string) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#x27;/g, "'");
const tidy = (s: string | undefined, max: number) => decode(s ?? '').replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
const attrs = (tag: string) => { const o: Record<string, string> = {}; for (const m of tag.matchAll(/([a-zA-Z:_-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) o[m[1]!.toLowerCase()] = m[2] ?? m[3] ?? ''; return o; };
const abs = (href: string | undefined, base: string) => { if (!href) return null; try { const u = new URL(decode(href), base); return u.protocol === 'https:' ? u.toString() : null; } catch { return null; } };

export function readHtml(html: string, base: string) {
  const meta: Record<string, string> = {};
  for (const m of html.matchAll(/<meta\s[^>]*>/gi)) { const a = attrs(m[0]); const k = (a.property ?? a.name ?? '').toLowerCase(); if (k && a.content !== undefined && !(k in meta)) meta[k] = a.content; }
  const icons: { rel: string; href: string }[] = [];
  for (const m of html.matchAll(/<link\s[^>]*>/gi)) { const a = attrs(m[0]); if (a.rel && /icon/i.test(a.rel) && a.href) icons.push({ rel: a.rel.toLowerCase(), href: a.href }); }
  const icon = icons.find((i) => i.rel.includes('apple-touch-icon')) ?? icons.find((i) => i.rel === 'icon' || i.rel.includes('shortcut')) ?? icons[0];
  const title = tidy(meta['og:title'] ?? meta['twitter:title'] ?? html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1], 120);
  return {
    title,
    siteName: tidy(meta['og:site_name'], 80),
    description: tidy(meta['og:description'] ?? meta['twitter:description'] ?? meta.description, 240),
    imageUrl: abs(meta['og:image'] ?? meta['twitter:image'] ?? meta['twitter:image:src'], base),
    iconUrl: abs(icon?.href, base) ?? abs('/favicon.ico', base),
  };
}

/** The "link card": what the site calls itself, in a few words, with where its picture and icon are. Throws a short message if the site cannot be read. */
export async function fetchPreview(input: unknown): Promise<Preview> {
  const c = checkSiteUrl(input);
  if (!c.ok) throw new Error(c.reason);
  let page: { got: Got; url: string };
  try { page = await fetchFollow(c.url, PAGE_MAX, 'text/html,application/xhtml+xml', true); }
  catch (e) { throw new Error(/Blocked|Redirect|Too many/.test((e as Error).message) ? 'That address cannot be used.' : 'We could not reach that website over https. Check the address and try again.'); }
  if (page.got.status < 200 || page.got.status >= 400) throw new Error('That website answered with an error (' + page.got.status + ').');
  if (!page.got.type.includes('html')) throw new Error('That address does not open a web page.');
  const r = readHtml(page.got.body.toString('utf8'), page.url);
  const name = r.siteName || r.title || c.host.replace(/^www\./, '');
  return { url: c.url, host: c.host, title: name, siteName: r.siteName, description: r.description, imageUrl: r.imageUrl, iconUrl: r.iconUrl };
}

// ---- pictures ----
function sniff(b: Buffer): Picture['ext'] | null {
  if (b.length > 12 && b[0] === 0x89 && b.toString('latin1', 1, 4) === 'PNG') return 'png';
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpg';
  if (b.length > 12 && b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') return 'webp';
  if (b.length > 6 && b.toString('latin1', 0, 4) === 'GIF8') return 'gif';
  if (b.length > 6 && b[0] === 0 && b[1] === 0 && b[2] === 1 && b[3] === 0) return 'ico';
  return null;
}
/** Downloads a picture the site pointed to. Returns null for anything that is not a real, small PNG, JPEG, WebP, GIF or icon (SVG is refused). */
export async function downloadPicture(url: string | null, maxBytes: number): Promise<Picture | null> {
  if (!url || !url.startsWith('https://')) return null;
  try {
    const { got } = await fetchFollow(url, maxBytes, 'image/*', false);
    if (got.status < 200 || got.status >= 300 || got.body.length < 64 || got.body.length >= maxBytes) return null;
    const ext = sniff(got.body);
    return ext ? { bytes: got.body, ext } : null;
  } catch { return null; }
}
