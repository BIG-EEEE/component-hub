import { getSite, readPicture } from '@/lib/store';

export const dynamic = 'force-dynamic';
const TYPES: Record<string, string> = { png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', ico: 'image/x-icon' };

/** The stored picture or icon of an APPROVED site. A pending or rejected site's files are never served here. */
export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const site = getSite(file.slice(0, 36));
  const pic = site && site.status === 'approved' && (site.image === file || site.icon === file) ? readPicture(file) : null;
  if (!pic) return new Response('Not found', { status: 404 });
  return new Response(new Uint8Array(pic.bytes), { headers: { 'content-type': TYPES[pic.ext] ?? 'application/octet-stream', 'cache-control': 'public, max-age=86400', 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'; sandbox" } });
}
