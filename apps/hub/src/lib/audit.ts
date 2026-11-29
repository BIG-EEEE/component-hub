// A crawl of the site's own public pages that checks facts a search engine reads. Every finding names the page, says what is
// wrong and how to fix it. The score is a transparent formula over these findings, nothing else (see docs/seo.md).
import { catalog } from '@hub/registry';
import { GUIDES } from './guides.ts';
import { PUBLIC_PAGES } from './seo.ts';
import { EXTERNAL, analyse, parsePage, robotsBlocks, scoreOf, type Audit, type Finding, type Severity } from './audit-core.ts';

export type { Audit, Finding, PageFacts, Severity } from './audit-core.ts';

/** The paths the sitemap lists. */
export const sitemapPaths = (): string[] => [...PUBLIC_PAGES.map((p) => p || '/'), ...GUIDES.map((g) => '/guides/' + g.slug), ...catalog.map((c) => '/components/' + c.slug)];

async function pool<T, R>(items: T[], size: number, fn: (x: T) => Promise<R>): Promise<R[]> {
  const out: R[] = []; let i = 0;
  await Promise.all(Array.from({ length: Math.min(size, items.length) }, async () => { while (i < items.length) { const k = i++; out[k] = await fn(items[k]!); } }));
  return out;
}

const grab = async (url: string, init?: RequestInit) => fetch(url, { ...init, signal: AbortSignal.timeout(8000), cache: 'no-store', redirect: 'manual' });

/** Crawls the sitemap's pages on `origin` (never anywhere else) and reports. */
export async function runAudit(origin: string): Promise<Audit> {
  const paths = sitemapPaths();
  const crawl = await pool(paths, 6, async (path) => {
    try { const r = await grab(origin + (path === '/' ? '/' : path)); return parsePage(path, r.status, r.status === 200 ? await r.text() : ''); }
    catch { return parsePage(path, 0, ''); }
  });
  const findings = analyse(crawl, (p) => p);

  let robots = '';
  try { const r = await grab(origin + '/robots.txt'); robots = r.ok ? await r.text() : ''; } catch { /* reported below */ }
  if (!robots) findings.push({ check: 'robots.txt unreachable', severity: 'high', url: '/robots.txt', message: 'robots.txt could not be read.', fix: 'Serve app/robots.ts at /robots.txt.' });
  else {
    if (!/sitemap:/i.test(robots)) findings.push({ check: 'robots.txt has no sitemap', severity: 'medium', url: '/robots.txt', message: 'No Sitemap line.', fix: 'Add the sitemap URL to robots.ts.' });
    for (const p of paths) if (robotsBlocks(robots, p)) findings.push({ check: 'Important page blocked by robots.txt', severity: 'high', url: p, message: 'A page in the sitemap cannot be crawled.', fix: 'Remove the matching Disallow rule.' });
    if (!robotsBlocks(robots, '/admin')) findings.push({ check: 'Admin not excluded from crawling', severity: 'medium', url: '/robots.txt', message: '/admin is not disallowed.', fix: 'Add /admin to the Disallow list (it is also noindex by header).' });
  }

  // Internal links: every distinct local link that is not already a crawled page gets one HEAD request.
  const known = new Set(paths);
  const targets = new Set<string>();
  for (const p of crawl) for (const l of p.links) {
    let path = l;
    if (l.startsWith(origin)) path = l.slice(origin.length);
    if (!path.startsWith('/') || path.startsWith('//')) continue;
    path = path.split('?')[0]!.replace(/(.)\/$/, '$1');
    if (path.startsWith('/_next') || path.startsWith('/api') || path.startsWith('/r/') || known.has(path)) continue;
    targets.add(path);
  }
  const list = [...targets].slice(0, 120);
  const results = await pool(list, 8, async (path) => { try { const r = await grab(origin + path, { method: 'HEAD' }); return { path, status: r.status }; } catch { return { path, status: 0 }; } });
  for (const r of results) if (r.status === 404 || r.status === 0 || r.status >= 500) findings.push({ check: 'Broken internal link', severity: 'high', url: r.path, message: `A link on the site points here and it answered ${r.status || 'nothing'}.`, fix: 'Fix the link or restore the page.' });
  for (const r of results) if (!known.has(r.path) && r.status === 200 && !/^\/(admin|status|preview)/.test(r.path)) findings.push({ check: 'Linked page not in the sitemap', severity: 'low', url: r.path, message: 'The site links to a page the sitemap does not list.', fix: 'Add it to the sitemap, or noindex it if it is not meant for search.' });

  // Trailing-slash duplicates: a sample of pages must redirect /x/ to /x, not serve the same page twice.
  for (const path of ['/components', '/mcp', '/about']) {
    try { const r = await grab(origin + path + '/'); if (r.status === 200) findings.push({ check: 'Duplicate URL (trailing slash)', severity: 'medium', url: path + '/', message: 'Both /x and /x/ answer 200.', fix: 'Redirect one to the other.' }); } catch { /* skip */ }
  }

  const counts: Record<Severity, number> = { high: 0, medium: 0, low: 0 };
  findings.forEach((x) => counts[x.severity]++);
  const failed = new Set(findings.map((x) => x.check));
  const all = ['Page does not load', 'Missing title', 'Duplicate title', 'Missing description', 'Duplicate description', 'Missing canonical', 'Canonical points elsewhere', 'Public page set to noindex', 'Heading structure', 'Image without alt', 'Invalid structured data', 'Broken internal link', 'Important page blocked by robots.txt', 'Duplicate URL (trailing slash)'];
  return { ranAt: new Date().toISOString(), origin, pages: crawl.length, linksChecked: list.length, findings, score: scoreOf(counts), counts, passed: all.filter((c) => !failed.has(c)), external: EXTERNAL };
}
