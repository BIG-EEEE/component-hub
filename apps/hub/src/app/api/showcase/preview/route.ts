import { formTokenOk } from '@/lib/contact';
import { clientIp, json, readJson, sameOrigin } from '@/lib/http';
import { downloadPicture, fetchPreview, type Picture } from '@/lib/linkpreview';
import { rateLimit } from '@/lib/ratelimit';

export const dynamic = 'force-dynamic';
export const maxDuration = 20;

const MIME: Record<Picture['ext'], string> = { png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', ico: 'image/x-icon' };
// The page only allows pictures from itself (its security policy), so the picture is fetched here and sent inline.
const inline = (p: Picture | null) => (p ? 'data:' + MIME[p.ext] + ';base64,' + p.bytes.toString('base64') : null);

/** The link card shown while the visitor types: the site's name, description and picture, read live. Nothing is stored. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ ok: false, message: 'Request not allowed.' }, 403);
  if (!rateLimit('showcase-preview:' + clientIp(req), 20, 60 * 60_000).ok) return json({ ok: false, message: 'Too many lookups. Please try again later.' }, 429);
  const body = await readJson(req, 2048);
  if (!body || !formTokenOk(body.t, Date.now(), 0)) return json({ ok: false, message: 'Please reload the page and try again.' }, 400);
  try {
    const p = await fetchPreview(body.url);
    const [image, icon] = await Promise.all([downloadPicture(p.imageUrl, 600_000), downloadPicture(p.iconUrl, 100_000)]);
    return json({ ok: true, preview: { title: p.title, description: p.description, host: p.host, image: inline(image), icon: inline(icon) } });
  } catch (e) { return json({ ok: false, message: (e as Error).message }, 422); }
}
