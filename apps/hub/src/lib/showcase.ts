// Featuring a website: checks what was sent, reads the site (name, description, picture, icon), and stores it.
// A visitor's site is saved as "pending" and shows nowhere until the owner approves it. A site the owner adds is approved at once.
import { catalog } from '@hub/registry';
import { downloadPicture, fetchPreview } from './linkpreview.ts';
import { checkSiteUrl, siteKey } from './siteurl.ts';
import { addSite, listSites, savePicture, siteCounts, type Site } from './store.ts';
import crypto from 'node:crypto';

export const SITE_LIMITS = { name: [1, 60], components: 6, pendingMax: 200 } as const;
const IMAGE_MAX = 1_500_000, ICON_MAX = 200_000;

const text = (v: unknown) => (typeof v === 'string' ? v.replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim() : '');
const SLUGS = new Set(catalog.map((c) => c.slug));
const TITLES = new Map(catalog.map((c) => [c.slug, c.title]));

export type SiteResult = { ok: true; site: Site } | { ok: false; status: number; message: string; errors?: Record<string, string> };

/** Only real component slugs, no repeats, at most six. */
export function cleanComponents(v: unknown): string[] {
  const list = Array.isArray(v) ? v : typeof v === 'string' ? v.split(',') : [];
  return [...new Set(list.map(text).filter((s) => SLUGS.has(s)))].slice(0, SITE_LIMITS.components);
}

export async function createSite(body: Record<string, unknown>, opts: { source: 'visitor' | 'admin'; ipHash: string }): Promise<SiteResult> {
  // The name is cut to 60 characters rather than refused. An empty name is read from the site.
  const name = text(body.name).slice(0, SITE_LIMITS.name[1]);

  const c = checkSiteUrl(body.url);
  if (!c.ok) return { ok: false, status: 400, message: 'Please check the highlighted fields.', errors: { url: c.reason } };

  const key = siteKey(c.host);
  if (listSites('all').some((s) => s.status !== 'rejected' && siteKey(s.host) === key)) return { ok: false, status: 409, message: 'That website has already been sent. Thank you.', errors: { url: 'That website is already on the list.' } };
  if (opts.source === 'visitor' && siteCounts().pending >= SITE_LIMITS.pendingMax) return { ok: false, status: 503, message: 'Too many sites are waiting for review right now. Please try again later.' };

  let preview;
  try { preview = await fetchPreview(c.url); } catch (e) { return { ok: false, status: 422, message: (e as Error).message, errors: { url: (e as Error).message } }; }

  const id = crypto.randomUUID();
  const [image, icon] = await Promise.all([downloadPicture(preview.imageUrl, IMAGE_MAX), downloadPicture(preview.iconUrl, ICON_MAX)]);
  const site = await addSite({
    id, name: name || preview.title, url: preview.url, host: preview.host, description: preview.description,
    components: cleanComponents(body.components),
    image: image ? savePicture(id, 'image', image) : null, icon: icon ? savePicture(id, 'icon', icon) : null,
    status: opts.source === 'admin' ? 'approved' : 'pending', source: opts.source, ipHash: opts.ipHash,
  });
  return { ok: true, site };
}

/** What the public may see of an approved site: its name, address, picture, and up to two component names. Nothing internal. */
export const publicSite = (s: Site) => ({ id: s.id, name: s.name, url: s.url, host: s.host, description: s.description, components: s.components.slice(0, 2).map((slug) => TITLES.get(slug) ?? slug), image: s.image ? `/api/showcase/img/${s.image}` : null, icon: s.icon ? `/api/showcase/img/${s.icon}` : null });
export type PublicSite = ReturnType<typeof publicSite>;
