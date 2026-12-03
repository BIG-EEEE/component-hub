// DEVELOPMENT ONLY. Synthetic traffic so the admin charts can be reviewed on a machine with no Plausible or Search Console connection.
// It is switched on only when NODE_ENV is not "production" AND ADMIN_DEMO=1, so it can never run on the live site.
// The numbers are invented and say so in the admin (see demoOn() use in the pages). They are never mixed with real data.

export const demoOn = () => process.env.NODE_ENV !== 'production' && process.env.ADMIN_DEMO === '1';

const DAY = 86_400_000;
const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
const rnd = (seed: number) => { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

/** All days of a Plausible range ("7d", "28d", "90d" or [start, end]), oldest first. */
function days(range: string | [string, string]): string[] {
  let from: number, to: number;
  if (Array.isArray(range)) { from = Date.parse(range[0]); to = Date.parse(range[1]); } else { const n = parseInt(range, 10) || 28; to = Date.now() - 2 * DAY; from = to - (n - 1) * DAY; }
  const out: string[] = [];
  for (let t = from; t <= to; t += DAY) out.push(iso(t));
  return out;
}

/** One day of visitors: slow growth, a weekly rhythm (quieter at weekends) and noise, the same every time for the same date. */
function visitorsOn(date: string): number {
  const t = Date.parse(date), r = rnd(Math.floor(t / DAY))();
  const dow = new Date(t).getUTCDay();
  const week = dow === 0 || dow === 6 ? 0.62 : dow === 1 ? 1.12 : 1;
  const grow = 1 + ((t - (Date.now() - 120 * DAY)) / (120 * DAY)) * 0.9;
  return Math.max(4, Math.round(70 * grow * week * (0.8 + r * 0.45)));
}

const SOURCES: [string, number][] = [['Google', 38], ['Direct / None', 21], ['GitHub', 9], ['ChatGPT', 7], ['Twitter', 5], ['LinkedIn', 4], ['Perplexity', 3.5], ['Bing', 3], ['Hacker News', 2.6], ['Reddit', 2.2], ['Claude', 1.8], ['DuckDuckGo', 1.4], ['Product Hunt', 0.9], ['Gemini', 0.8], ['YouTube', 0.7], ['Telegram', 0.5]];
const COUNTRIES: [string, number][] = [['GH', 24], ['US', 19], ['NG', 11], ['GB', 8], ['IN', 7], ['DE', 5], ['KE', 4.5], ['CA', 3.6], ['FR', 3], ['ZA', 2.6], ['NL', 2.2], ['BR', 2], ['AE', 1.6], ['ES', 1.4], ['IT', 1.2], ['AU', 1]];
const DEVICES: [string, number][] = [['Desktop', 61], ['Mobile', 36], ['Tablet', 3]];
const PAGES: [string, number][] = [['/', 100], ['/components', 64], ['/components/country-picker', 41], ['/components/upload-files', 35], ['/mcp', 29], ['/components/mockup-devices', 24], ['/icons', 19], ['/guides/install-a-component', 14], ['/support', 9], ['/components/search-action-bar', 8], ['/submit', 6], ['/guides', 5]];

const TOTAL_W = (rows: [string, number][]) => rows.reduce((a, r) => a + r[1], 0);

/** Answers a Plausible Stats API v2 query the way Plausible would, from synthetic daily numbers. */
export function demoPlausible(o: { metrics: string[]; dimensions?: string[]; range: string | [string, string]; limit?: number }): { results: { metrics: number[]; dimensions: string[] }[] } {
  const ds = days(o.range);
  const daily = ds.map((d) => ({ d, v: visitorsOn(d) }));
  const visitors = daily.reduce((a, x) => a + x.v, 0);
  const val = (m: string, v: number, share = 1): number => {
    const x = v * share;
    if (m === 'visitors') return Math.round(x);
    if (m === 'visits') return Math.round(x * 1.18);
    if (m === 'pageviews') return Math.round(x * 2.7);
    if (m === 'bounce_rate') return Math.round(52 + (share < 1 ? (1 - share) * 18 : 0));
    return Math.round(x);
  };
  const dim = o.dimensions?.[0];
  const dim2 = o.dimensions?.[1];
  const lim = o.limit ?? 10;
  const ms = (v: number, share = 1) => o.metrics.map((m) => val(m, v, share));
  if (!dim) return { results: [{ metrics: ms(visitors), dimensions: [] }] };
  if (dim === 'time:day' && !dim2) return { results: daily.map((x) => ({ dimensions: [x.d], metrics: ms(x.v) })) };
  const table = dim === 'visit:source' ? SOURCES : dim === 'visit:country' || dim === 'visit:country_name' ? COUNTRIES : dim === 'visit:device' ? DEVICES : PAGES;
  const w = TOTAL_W(table);
  if (dim === 'time:day' && dim2) {
    const rows: { metrics: number[]; dimensions: string[] }[] = [];
    for (const x of daily) for (const [name, wt] of SOURCES) rows.push({ dimensions: [x.d, name], metrics: ms(x.v, wt / TOTAL_W(SOURCES)) });
    return { results: rows.slice(0, lim) };
  }
  if (dim === 'visit:source' && dim2) {
    const rows = SOURCES.flatMap(([name, wt]) => PAGES.slice(0, 5).map(([p, pw], i) => ({ dimensions: [name, p], metrics: ms(visitors, (wt / w) * (pw / TOTAL_W(PAGES.slice(0, 5))) * (i === 0 ? 1 : 1)) })));
    return { results: rows.slice(0, lim) };
  }
  const rows = table.slice(0, lim).map(([name, wt]) => ({ dimensions: [dim === 'visit:country_name' ? name : name], metrics: ms(visitors, wt / w) }));
  return { results: rows };
}

type GscRow = { keys: string[]; clicks: number; impressions: number; ctr: number; position: number };
const QUERIES = ['react component library', 'shadcn registry mcp server', 'country picker react', 'ui components free copy paste', 'tailwind dashboard components', 'device mockup react', 'upload files component react', 'mcp server for ui components', 'nexxbuild', 'arc wheel picker', 'iphone mockup css', 'macbook mockup react component'];
const GSC_PAGES = ['/', '/components', '/components/country-picker', '/mcp', '/components/upload-files', '/components/mockup-devices', '/icons', '/guides/install-a-component'];
const GSC_COUNTRIES = ['usa', 'gha', 'nga', 'gbr', 'ind', 'deu', 'ken', 'can', 'fra', 'zaf'];

/** Answers a Search Console Search Analytics query from synthetic numbers. */
export function demoGsc(o: { startDate: string; endDate: string; dimensions: string[]; rowLimit?: number }): GscRow[] {
  const ds = days([o.startDate, o.endDate]);
  const row = (keys: string[], base: number, i = 0): GscRow => { const clicks = Math.max(1, Math.round(base)); const impressions = Math.round(clicks * (14 + (i % 5) * 4)); return { keys, clicks, impressions, ctr: clicks / impressions, position: 4.2 + (i % 7) * 1.7 }; };
  const dim = o.dimensions[0];
  const lim = o.rowLimit ?? 25;
  if (!dim) { const clicks = ds.reduce((a, d) => a + Math.round(visitorsOn(d) * 0.32), 0); return [{ keys: [], clicks, impressions: clicks * 17, ctr: 1 / 17, position: 7.4 }]; }
  if (dim === 'date') return ds.map((d, i) => row([d], visitorsOn(d) * 0.32, i % 4)).slice(0, lim);
  const list = dim === 'query' ? QUERIES : dim === 'page' ? GSC_PAGES.map((p) => 'https://nexxbuild.org' + p) : dim === 'country' ? GSC_COUNTRIES : ['MOBILE', 'DESKTOP', 'TABLET'];
  return list.slice(0, lim).map((k, i) => row([k], (260 / (i + 1.3)) * (ds.length / 28), i));
}
