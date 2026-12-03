// Turns the raw Plausible and Search Console answers into what the admin charts need. Server side only.
// Nothing here makes numbers up: with no connection the loaders return null and the pages show a "not connected" state.
import { analyticsStatus, gscQuery, gscStatus, plausibleQuery, rangeDates } from './integrations';

const DAY = 86_400_000;
const iso = (t: number) => new Date(t).toISOString().slice(0, 10);

export type Day = { date: string; visitors: number; visits: number; pageviews: number; bounce: number };
export type Pair = { label: string; value: number };
export type Traffic = { days: Day[]; sources: Pair[]; countries: Pair[]; devices: Pair[]; pages: Pair[]; error?: string };

const ask = async (o: Parameters<typeof plausibleQuery>[0]) => { try { return { rows: (await plausibleQuery(o)).results }; } catch (e) { return { rows: [] as { metrics: number[]; dimensions: string[] }[], error: (e as Error).message }; } };

/** 90 days of daily traffic plus the top sources, countries, devices and pages of the last 28 days. Null when analytics is not connected. */
export async function loadTraffic(): Promise<Traffic | null> {
  if (!analyticsStatus().connected) return null;
  const end = Date.now(), start = end - 89 * DAY;
  const full: [string, string] = [iso(start), iso(end)];
  const recent: [string, string] = [iso(end - 27 * DAY), iso(end)];
  const [daily, sources, countries, devices, pages] = await Promise.all([
    ask({ metrics: ['visitors', 'visits', 'pageviews', 'bounce_rate'], dimensions: ['time:day'], range: full, limit: 120 }),
    ask({ metrics: ['visitors'], dimensions: ['visit:source'], range: recent, limit: 40 }),
    ask({ metrics: ['visitors'], dimensions: ['visit:country'], range: recent, limit: 60 }),
    ask({ metrics: ['visitors'], dimensions: ['visit:device'], range: recent, limit: 6 }),
    ask({ metrics: ['pageviews'], dimensions: ['event:page'], range: recent, limit: 12 }),
  ]);
  const byDate = new Map(daily.rows.map((r) => [r.dimensions[0]!.slice(0, 10), r.metrics]));
  const days: Day[] = [];
  for (let t = start; t <= end; t += DAY) { const k = iso(t), m = byDate.get(k) ?? [0, 0, 0, 0]; days.push({ date: k, visitors: m[0]!, visits: m[1]!, pageviews: m[2]!, bounce: m[3]! }); }
  const pair = (r: { rows: { metrics: number[]; dimensions: string[] }[] }): Pair[] => r.rows.map((x) => ({ label: x.dimensions[0] || '(none)', value: x.metrics[0]! }));
  return { days, sources: pair(sources), countries: pair(countries), devices: pair(devices), pages: pair(pages), error: [daily, sources, countries].find((r) => r.error)?.error };
}

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const avg = (xs: number[]) => (xs.length ? sum(xs) / xs.length : 0);

/** The last 28 days against the 28 before them, for one metric: the headline, the previous total, and the sparkline. */
export function kpiOf(days: Day[], pick: (d: Day) => number, how: 'sum' | 'avg' = 'sum') {
  const cur = days.slice(-28), prev = days.slice(-56, -28);
  const f = how === 'sum' ? sum : avg;
  return { value: f(cur.map(pick)), previous: f(prev.map(pick)), trend: cur.map(pick), trendLabels: cur.map((d) => new Date(d.date + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })) };
}

/** Area-chart data in the shape the ported chart expects: one series per range tab, each a slice of the same real daily numbers. */
export function areaData(days: Day[], pick: (d: Day) => number) {
  const pt = (d: Day) => ({ date: Date.parse(d.date + 'T00:00:00Z'), value: pick(d) });
  return { '7D': days.slice(-7).map(pt), '28D': days.slice(-28).map(pt), '90D': days.map(pt) };
}

/**
 * Grouped-bar data: visitors, sessions and page views side by side. 7D is one cluster per day; 28D and 90D are one cluster per
 * whole week (counted back from the latest day), so the bars stay readable instead of becoming a comb of 90 hairlines.
 */
export function groupedData(days: Day[]) {
  const d0 = (d: Day) => Date.parse(d.date + 'T00:00:00Z');
  const fmt = (t: number) => new Date(t).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
  const vals = (list: Day[]) => [sum(list.map((d) => d.visitors)), sum(list.map((d) => d.visits)), sum(list.map((d) => d.pageviews))];
  const daily = (list: Day[]) => list.map((d) => ({ date: d0(d), label: fmt(d0(d)), values: vals([d]) }));
  const weekly = (list: Day[]) => {
    const out: { date: number; label: string; values: number[] }[] = [];
    for (let end = list.length; end - 7 >= 0; end -= 7) {
      const w = list.slice(end - 7, end);
      out.unshift({ date: d0(w[0]!), label: fmt(d0(w[0]!)) + ' to ' + fmt(d0(w[6]!)), values: vals(w) });
    }
    return out;
  };
  return { '7D': daily(days.slice(-7)), '28D': weekly(days.slice(-28)), '90D': weekly(days) };
}

export const heatDays = (days: Day[], pick: (d: Day) => number) => days.map((d) => ({ date: d.date, value: pick(d) }));

/** Average per weekday over the period, Monday first. */
export function weekdayAverages(days: Day[], pick: (d: Day) => number): Pair[] {
  const names = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const buckets: number[][] = names.map(() => []);
  for (const d of days) { const w = (new Date(d.date + 'T00:00:00Z').getUTCDay() + 6) % 7; buckets[w]!.push(pick(d)); }
  return names.map((label, i) => ({ label, value: Math.round(avg(buckets[i]!)) }));
}

// ---- Search Console ----
export type SearchDay = { date: string; clicks: number; impressions: number; ctr: number; position: number };
export type SearchSeries = { days: SearchDay[]; error?: string };

/** Daily clicks, impressions, CTR and position for the last 90 days (ending two days ago, as Google reports with a delay). Null when not connected. */
export async function loadSearchSeries(): Promise<SearchSeries | null> {
  if (!gscStatus().connected) return null;
  const d = rangeDates('90d');
  try {
    const rows = await gscQuery({ startDate: d.startDate, endDate: d.endDate, dimensions: ['date'], rowLimit: 120 });
    const by = new Map(rows.map((r) => [r.keys[0]!, r]));
    const days: SearchDay[] = [];
    for (let t = Date.parse(d.startDate); t <= Date.parse(d.endDate); t += DAY) { const k = iso(t), r = by.get(k); days.push({ date: k, clicks: r?.clicks ?? 0, impressions: r?.impressions ?? 0, ctr: r?.ctr ?? 0, position: r?.position ?? 0 }); }
    return { days };
  } catch (e) { return { days: [], error: (e as Error).message }; }
}

export function searchKpi(days: SearchDay[], pick: (d: SearchDay) => number, how: 'sum' | 'avg' = 'sum') {
  const cur = days.slice(-28), prev = days.slice(-56, -28);
  const f = how === 'sum' ? sum : (xs: number[]) => { const nz = xs.filter((x) => x > 0); return avg(nz); };
  return { value: f(cur.map(pick)), previous: f(prev.map(pick)), trend: cur.map(pick), trendLabels: cur.map((d) => new Date(d.date + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })) };
}
export const searchArea = (days: SearchDay[], pick: (d: SearchDay) => number) => {
  const pt = (d: SearchDay) => ({ date: Date.parse(d.date + 'T00:00:00Z'), value: pick(d) });
  return { '7D': days.slice(-7).map(pt), '28D': days.slice(-28).map(pt), '90D': days.map(pt) };
};
