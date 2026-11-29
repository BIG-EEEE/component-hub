// Small helpers shared by the API routes: client address, same-origin check, JSON replies and a bounded body reader.

/**
 * The caller's address. Behind our nginx, X-Real-IP is set from the connection itself and cannot be forged by the caller, so it wins.
 * X-Forwarded-For is a list the caller can start themselves; only its LAST entry (added by the nearest proxy) is trusted.
 * Vercel sets both headers. With neither, every caller shares one bucket.
 */
export function clientIp(req: Request): string {
  const real = req.headers.get('x-real-ip')?.trim();
  if (real) return real.slice(0, 64);
  const fwd = req.headers.get('x-forwarded-for');
  if (fwd) { const last = fwd.split(',').pop()!.trim(); if (last) return last.slice(0, 64); }
  return 'unknown';
}

/** CSRF defence for state-changing requests: the browser's Origin must be this site. A request with no Origin (a script, curl) is refused too. */
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get('origin');
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host');
  if (!origin || !host) return false;
  try { return new URL(origin).host === host; } catch { return false; }
}

const BASE: Record<string, string> = { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' };

export function json(data: unknown, status = 200, extra: Record<string, string> = {}): Response {
  return Response.json(data, { status, headers: { ...BASE, ...extra } });
}

/** Reads a JSON body of at most `maxBytes`. Returns null for anything that is not a JSON object. */
export async function readJson(req: Request, maxBytes = 16_384): Promise<Record<string, unknown> | null> {
  const declared = Number(req.headers.get('content-length') ?? '0');
  if (declared > maxBytes) return null;
  const text = await req.text();
  if (text.length > maxBytes) return null;
  try {
    const v: unknown = JSON.parse(text);
    return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
  } catch { return null; }
}
