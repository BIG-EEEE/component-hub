import { adminFromRequest } from '@/lib/auth';
import { json } from '@/lib/http';
import { gscQuery, gscStatus, rangeDates, type GscDimension } from '@/lib/integrations';

export const dynamic = 'force-dynamic';

const TYPES: Record<string, GscDimension> = { dates: 'date', queries: 'query', pages: 'page', countries: 'country', devices: 'device' };

/** A cell that starts with = + - or @ would run as a formula in a spreadsheet, so it is made plain text. */
const cell = (v: string | number) => { const s = String(v); return '"' + (/^[=+\-@\t\r]/.test(s) ? "'" + s : s).replace(/"/g, '""') + '"'; };

/** Search Console data as a CSV download. Admin only; the data is read from Google when asked, never stored. */
export async function GET(req: Request) {
  const a = adminFromRequest(req);
  if (a instanceof Response) return a;
  const url = new URL(req.url);
  const dim = TYPES[url.searchParams.get('type') ?? ''];
  if (!dim) return json({ error: 'Unknown export.' }, 400);
  if (!gscStatus().connected) return json({ error: 'Search Console is not connected.' }, 409);
  const d = rangeDates(url.searchParams.get('range') ?? '28d');
  try {
    const rows = await gscQuery({ startDate: d.startDate, endDate: d.endDate, dimensions: [dim], rowLimit: 1000 });
    const csv = [[dim, 'clicks', 'impressions', 'ctr', 'position'].map(cell).join(','), ...rows.map((r) => [r.keys[0] ?? '', r.clicks, r.impressions, (r.ctr * 100).toFixed(2) + '%', r.position.toFixed(2)].map(cell).join(','))].join('\r\n');
    return new Response(csv, { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': `attachment; filename="search-${dim}-${d.startDate}-${d.endDate}.csv"`, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
  } catch (e) { return json({ error: (e as Error).message }, 502); }
}
