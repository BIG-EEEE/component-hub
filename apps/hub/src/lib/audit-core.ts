// The pure half of the SEO audit: reading a page, deciding what is wrong, scoring. No imports, so plain Node can test it.
export type Severity = 'high' | 'medium' | 'low';
export type Finding = { check: string; severity: Severity; url: string; message: string; fix: string };
export type PageFacts = {
  path: string; status: number; title: string; description: string; canonical: string; robots: string; h1: number;
  imagesWithoutAlt: number; images: number; jsonLd: { valid: number; invalid: number; types: string[] }; links: string[];
};
export type Audit = {
  ranAt: string; origin: string; pages: number; linksChecked: number; findings: Finding[]; score: number;
  counts: Record<Severity, number>; passed: string[]; external: { check: string; why: string }[];
};

const attr = (tag: string, name: string): string => (new RegExp(`\\b${name}\\s*=\\s*("([^"]*)"|'([^']*)')`, 'i').exec(tag)?.[2] ?? new RegExp(`\\b${name}\\s*=\\s*'([^']*)'`, 'i').exec(tag)?.[1] ?? '');
const decode = (s: string) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');

/** Reads what matters from one page's HTML. Pure, so it can be tested on fixtures. */
export function parsePage(path: string, status: number, html: string): PageFacts {
  const metas = html.match(/<meta\b[^>]*>/gi) ?? [];
  const links = html.match(/<link\b[^>]*>/gi) ?? [];
  const meta = (name: string) => decode(attr(metas.find((m) => attr(m, 'name').toLowerCase() === name) ?? '', 'content'));
  const imgs = html.match(/<img\b[^>]*>/gi) ?? [];
  const ld = [...html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]!);
  const types: string[] = []; let valid = 0, invalid = 0;
  for (const raw of ld) {
    try { const j = JSON.parse(raw) as { '@type'?: string | string[] }; valid++; const t = j['@type']; (Array.isArray(t) ? t : t ? [t] : []).forEach((x) => types.push(x)); } catch { invalid++; }
  }
  const hrefs = [...html.matchAll(/<a\b[^>]*\bhref=["']([^"'#]+)["']/gi)].map((m) => decode(m[1]!));
  return {
    path, status,
    title: decode((/<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1] ?? '').trim()),
    description: meta('description'),
    canonical: decode(attr(links.find((l) => attr(l, 'rel').toLowerCase() === 'canonical') ?? '', 'href')),
    robots: meta('robots').toLowerCase(),
    h1: (html.match(/<h1[\s>]/gi) ?? []).length,
    images: imgs.length, imagesWithoutAlt: imgs.filter((i) => !/\balt\s*=/i.test(i)).length,
    jsonLd: { valid, invalid, types }, links: [...new Set(hrefs)],
  };
}

/** Which Disallow rules of robots.txt (for `*`) match a path. Longest-prefix only, which is enough for this site's rules. */
export function robotsBlocks(robots: string, path: string): boolean {
  let applies = false; const rules: string[] = [];
  for (const line of robots.split(/\r?\n/)) {
    const [k, ...rest] = line.split(':'); const v = rest.join(':').trim();
    if (/^user-agent$/i.test(k!.trim())) applies = v === '*';
    else if (applies && /^disallow$/i.test(k!.trim()) && v) rules.push(v);
  }
  return rules.some((r) => path.startsWith(r));
}

/** Findings for a set of crawled pages. Pure. */
export function analyse(pages: PageFacts[], expectedCanonical: (p: string) => string): Finding[] {
  const f: Finding[] = [];
  const add = (check: string, severity: Severity, url: string, message: string, fix: string) => f.push({ check, severity, url, message, fix });
  const titles = new Map<string, string[]>(), descs = new Map<string, string[]>();
  for (const p of pages) {
    if (p.status !== 200) { add('Page does not load', 'high', p.path, `The page answered ${p.status}.`, 'Fix the route, or remove it from the sitemap.'); continue; }
    if (!p.title) add('Missing title', 'high', p.path, 'The page has no <title>.', 'Set a unique title in the page metadata.');
    else {
      titles.set(p.title, [...(titles.get(p.title) ?? []), p.path]);
      if (p.title.length > 70) add('Title too long', 'low', p.path, `The title is ${p.title.length} characters and may be cut in results.`, 'Shorten it to about 60 characters.');
    }
    if (!p.description) add('Missing description', 'high', p.path, 'The page has no meta description.', 'Add a description of 120 to 160 characters.');
    else {
      descs.set(p.description, [...(descs.get(p.description) ?? []), p.path]);
      if (p.description.length < 70 || p.description.length > 170) add('Description length', 'low', p.path, `The description is ${p.description.length} characters.`, 'Aim for 120 to 160 characters.');
    }
    if (!p.canonical) add('Missing canonical', 'high', p.path, 'No canonical URL is set.', 'Add alternates.canonical to the page metadata.');
    else if (new URL(p.canonical, 'http://x').pathname.replace(/\/$/, '') !== (p.path === '/' ? '' : p.path)) add('Canonical points elsewhere', 'medium', p.path, `The canonical is ${p.canonical}.`, 'Point the canonical at the page itself unless this is a deliberate duplicate.');
    if (/noindex/.test(p.robots)) add('Public page set to noindex', 'high', p.path, 'A page in the sitemap tells search engines not to index it.', 'Remove noindex, or take the page out of the sitemap.');
    if (p.h1 !== 1) add('Heading structure', 'medium', p.path, p.h1 === 0 ? 'The page has no <h1>.' : `The page has ${p.h1} <h1> elements.`, 'Use exactly one h1 that names the page.');
    if (p.imagesWithoutAlt > 0) add('Image without alt', 'medium', p.path, `${p.imagesWithoutAlt} of ${p.images} images have no alt attribute.`, 'Add descriptive alt text, or alt="" for decoration.');
    if (p.jsonLd.invalid > 0) add('Invalid structured data', 'high', p.path, `${p.jsonLd.invalid} JSON-LD block(s) do not parse.`, 'Fix the JSON so it is valid.');
  }
  for (const [t, ps] of titles) if (ps.length > 1) for (const p of ps) add('Duplicate title', 'medium', p, `Shared with ${ps.length - 1} other page(s): "${t.slice(0, 60)}".`, 'Give every page its own title.');
  for (const [d, ps] of descs) if (ps.length > 1) for (const p of ps) add('Duplicate description', 'medium', p, `Shared with ${ps.length - 1} other page(s): "${d.slice(0, 60)}…".`, 'Write a description specific to each page.');
  void expectedCanonical;
  return f;
}

export const scoreOf = (counts: Record<Severity, number>): number => Math.max(0, 100 - counts.high * 6 - counts.medium * 3 - counts.low);

export const EXTERNAL = [
  { check: 'Core Web Vitals in the field', why: 'Needs real-user data (the Chrome UX Report or Search Console). A crawl from the server cannot measure it.' },
  { check: 'Indexing coverage', why: 'Whether Google has indexed each page is only known to Search Console (Pages report).' },
  { check: 'Rendering as Googlebot sees it', why: 'Use Search Console URL Inspection or the Rich Results Test; this audit reads the server HTML only.' },
  { check: 'Backlinks and authority', why: 'Needs a backlink index (Search Console Links report or a third-party tool).' },
];
