import { adminFromRequest } from '@/lib/auth';
import { readPicture } from '@/lib/store';

export const dynamic = 'force-dynamic';
const TYPES: Record<string, string> = { png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', ico: 'image/x-icon' };

/** A stored picture of ANY site (also pending), for the owner reviewing it. */
export async function GET(req: Request, { params }: { params: Promise<{ file: string }> }) {
  const a = adminFromRequest(req);
  if (a instanceof Response) return a;
  const pic = readPicture((await params).file);
  if (!pic) return new Response('Not found', { status: 404 });
  return new Response(new Uint8Array(pic.bytes), { headers: { 'content-type': TYPES[pic.ext] ?? 'application/octet-stream', 'cache-control': 'private, no-store', 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'; sandbox" } });
}
