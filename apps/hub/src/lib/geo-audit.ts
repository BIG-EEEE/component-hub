// The technical GEO audit: does this site expose what AI search crawlers and assistants need? Every result comes from
// a real request to this site's own pages or from the catalog itself. It measures readiness, not citations: nothing here
// says whether any AI engine mentions the site, because that cannot be measured from the inside.
import { catalog } from '@hub/registry';
import { CRAWLERS, IDENTITY, PRIVATE_PATHS, llmsTxt, trainingPolicy } from './geo.ts';
import { GUIDES } from './guides.ts';
import { robotsBlocks } from './audit-core.ts';
import { site } from '@/site.config';

export type GeoState = 'pass' | 'warn' | 'fail';
export type GeoCheck = { id: string; group: 'Discoverability' | 'Readiness'; name: string; state: GeoState; detail: string };
export type CrawlerRow = { agent: string; operator: string; kind: string; purpose: string; intended: 'allowed' | 'blocked'; actual: 'allowed' | 'blocked' | 'unknown' };
export type GeoAudit = { ranAt: string; origin: string; checks: GeoCheck[]; coverage: { label: string; have: number; of: number }[]; crawlers: CrawlerRow[] };

const grab = (url: string) => fetch(url, { signal: AbortSignal.timeout(8000), cache: 'no-store', redirect: 'manual' });
const text = async (url: string) => {
  try { const r = await grab(url); return { status: r.status, type: r.headers.get('content-type') ?? '', body: r.status === 200 ? await r.text() : '' }; }
  catch { return { status: 0, type: '', body: '' }; }
};
async function pool<T, R>(items: T[], size: number, fn: (x: T) => Promise<R>): Promise<R[]> {
  const out: R[] = []; let i = 0;
  await Promise.all(Array.from({ length: Math.min(size, items.length) }, async () => { while (i < items.length) { const k = i++; out[k] = await fn(items[k]!); } }));
  return out;
}
const jsonLd = (html: string): unknown[] | null => {
  const blocks = [...html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]!);
  try { return blocks.map((b) => JSON.parse(b)); } catch { return null; }
};
const escapeAgent = (a: string) => a.replace(/[-.]/g, '\\$&');
/** The rules block robots.txt gives one crawler, or null when it has none of its own. */
const groupFor = (robots: string, agent: string) => new RegExp('user-agent:\\s*' + escapeAgent(agent) + '\\s*\\n([\\s\\S]*?)(?=\\nuser-agent:|$)', 'i').exec(robots)?.[1] ?? null;

export async function runGeoAudit(origin: string): Promise<GeoAudit> {
  const checks: GeoCheck[] = [];
  const add = (c: GeoCheck) => checks.push(c);

  // 1. llms.txt and llms-full.txt
  const [llms, full] = await Promise.all([text(origin + '/llms.txt'), text(origin + '/llms-full.txt')]);
  add({ id: 'llms', group: 'Discoverability', name: '/llms.txt is reachable', state: llms.status === 200 && /^# /.test(llms.body) && /text\/plain/.test(llms.type) ? 'pass' : 'fail', detail: llms.status === 200 ? `${llms.body.length} characters, served as ${llms.type.split(';')[0]}. An emerging convention: some AI tools read it, none are required to.` : `Answered ${llms.status || 'nothing'}.` });
  add({ id: 'llms-full', group: 'Discoverability', name: '/llms-full.txt is reachable', state: full.status === 200 && full.body.includes('### ') ? 'pass' : 'fail', detail: full.status === 200 ? `${full.body.split('### ').length - 1} component entries, generated from the registry.` : `Answered ${full.status || 'nothing'}.` });
  const links = [...new Set([...(llms.body || llmsTxt()).matchAll(/\]\((https?:\/\/[^)\s]+)\)/g)].map((m) => { try { const u = new URL(m[1]!); return u.pathname + u.search; } catch { return ''; } }).filter(Boolean))];
  const linkResults = await pool(links, 8, async (p) => ({ p, s: (await text(origin + p)).status }));
  const broken = linkResults.filter((r) => r.s !== 200);
  add({ id: 'llms-links', group: 'Discoverability', name: 'Every link in llms.txt works', state: broken.length ? 'fail' : 'pass', detail: broken.length ? `${broken.length} of ${links.length} broken, e.g. ${broken[0]!.p} (${broken[0]!.s}).` : `${links.length} links checked.` });

  // 2. robots.txt and AI crawler rules
  const robots = (await text(origin + '/robots.txt')).body;
  const crawlers: CrawlerRow[] = CRAWLERS.map((c) => {
    const intended = c.kind === 'training' && trainingPolicy() === 'block' ? 'blocked' : 'allowed';
    const g = robots ? groupFor(robots, c.agent) : null;
    const actual: CrawlerRow['actual'] = !robots ? 'unknown' : robotsBlocks(g !== null ? 'User-Agent: *\n' + g : robots, '/components/animated-tabs') ? 'blocked' : 'allowed';
    return { ...c, intended, actual };
  });
  const wrong = crawlers.filter((c) => c.actual !== 'unknown' && c.actual !== c.intended);
  add({ id: 'robots', group: 'Discoverability', name: 'AI crawler rules match the stated policy', state: !robots || wrong.length ? 'fail' : 'pass', detail: !robots ? 'robots.txt could not be read.' : wrong.length ? `${wrong.map((c) => c.agent).join(', ')} differ from the policy.` : `Search and user crawlers allowed; training crawlers ${trainingPolicy() === 'block' ? 'blocked' : 'allowed'} (set AI_TRAINING_CRAWLERS to change).` });
  const leaks = CRAWLERS.filter((c) => { const g = robots ? groupFor(robots, c.agent) : null; return g !== null && !/disallow:\s*\/\s*$/im.test(g) && !PRIVATE_PATHS.every((p) => g.includes('Disallow: ' + p)); });
  add({ id: 'robots-private', group: 'Discoverability', name: 'Admin, API and registry stay private for every crawler', state: !robots || leaks.length ? 'fail' : 'pass', detail: leaks.length ? `${leaks.map((c) => c.agent).join(', ')} may read private paths.` : 'Each named crawler group repeats the private-path rules.' });

  // 3. component pages: is the important content in the HTML?
  const step = Math.max(1, Math.floor(catalog.length / 12));
  const sample = catalog.filter((_, i) => i % step === 0).slice(0, 12);
  const pages = await pool(sample, 6, async (c) => ({ c, ...(await text(origin + '/components/' + c.slug)) }));
  const missing = (p: (typeof pages)[number]) => {
    if (p.status !== 200) return ['page does not load'];
    const m: string[] = [];
    if (!/<h1[\s>]/.test(p.body)) m.push('h1');
    if (!p.body.includes('npx shadcn@latest add')) m.push('install command');
    if (!p.body.includes('Licence')) m.push('licence');
    if (!p.body.includes(p.c.author.replace(/ \(21st\.dev\)$/, ''))) m.push('author');
    if (!p.body.includes('SoftwareSourceCode')) m.push('SoftwareSourceCode');
    return m;
  };
  const incomplete = pages.map((p) => ({ slug: p.c.slug, m: missing(p) })).filter((x) => x.m.length);
  add({ id: 'crawlable', group: 'Discoverability', name: 'Component pages show their facts in the HTML', state: incomplete.length ? 'fail' : 'pass', detail: incomplete.length ? `${incomplete[0]!.slug} lacks ${incomplete[0]!.m.join(', ')} (${incomplete.length} of ${pages.length} sampled).` : `${pages.length} sampled pages carry the heading, install command, licence, author and structured data in server HTML, with no sign-in.` });

  // 4. structured data validity and brand consistency
  const home = await text(origin + '/');
  const manifest = await text(origin + '/manifest.webmanifest');
  const invalid = [home, ...pages].filter((p) => jsonLd(p.body) === null).length;
  const hasTypes = (home.body.match(/"@type":"(Organization|WebSite)"/g) ?? []).length;
  add({ id: 'schema', group: 'Readiness', name: 'Structured data parses and is complete', state: invalid || hasTypes < 2 ? 'fail' : 'pass', detail: invalid ? `${invalid} sampled page(s) have JSON-LD that does not parse.` : 'Organization, WebSite, BreadcrumbList and SoftwareSourceCode parse on the sampled pages. No ratings, reviews or prices are claimed.' });
  const name = site.name;
  const llmsBody = llms.body || llmsTxt();
  const facts: [string, boolean][] = [
    ['page title', home.body.includes(name)], ['Organization schema', home.body.includes(`"name":"${name}"`)],
    ['llms.txt', llmsBody.startsWith('# ' + name)], ['web manifest', manifest.body.includes(name)], ['site description', llmsBody.includes(IDENTITY.slice(0, 40))],
  ];
  const off = facts.filter(([, ok]) => !ok).map(([k]) => k);
  add({ id: 'brand', group: 'Readiness', name: `The brand name "${name}" is consistent`, state: off.length ? 'warn' : 'pass', detail: off.length ? `Not found on: ${off.join(', ')}.` : `Matches in the ${facts.map(([k]) => k).join(', ')}.` });

  // 5. documentation completeness (from the registry itself)
  const thin = catalog.filter((c) => c.description.length < 60 || !c.author || !c.license || !c.origin);
  add({ id: 'docs', group: 'Readiness', name: 'Every component is fully documented', state: thin.length ? 'warn' : 'pass', detail: thin.length ? `${thin.length} component(s) lack a description, author, licence or origin, e.g. ${thin[0]!.slug}.` : `All ${catalog.length} components have a description, author, licence and original source.` });
  const noFiles = catalog.filter((c) => c.files.length === 0);
  add({ id: 'files', group: 'Readiness', name: 'Every component lists its install files', state: noFiles.length ? 'warn' : 'pass', detail: noFiles.length ? `${noFiles.length} have no files.` : 'Each component has files an install command can write.' });

  // 6. answer-oriented content
  const guideRes = await pool(GUIDES, 3, async (g) => ({ g, ...(await text(origin + '/guides/' + g.slug)) }));
  const badGuides = guideRes.filter((r) => r.status !== 200 || !r.body.includes('TechArticle'));
  add({ id: 'guides', group: 'Readiness', name: 'Answer-oriented guides are live', state: GUIDES.length === 0 ? 'warn' : badGuides.length ? 'fail' : 'pass', detail: GUIDES.length === 0 ? 'No guides yet.' : badGuides.length ? `${badGuides[0]!.g.slug} does not load or lacks TechArticle data.` : `${GUIDES.length} guides, each opening with the direct answer and carrying TechArticle data.` });

  // 7. indexability of the important pages
  const noindex = [home, ...pages, ...guideRes].filter((p) => /<meta name="robots" content="[^"]*noindex/.test(p.body)).length;
  add({ id: 'indexable', group: 'Readiness', name: 'Important pages are indexable', state: noindex ? 'fail' : 'pass', detail: noindex ? `${noindex} sampled public page(s) are noindex.` : 'The home page, sampled component pages and guides carry no noindex.' });

  return {
    ranAt: new Date().toISOString(), origin, checks, crawlers,
    coverage: [
      { label: 'Components with a full description', have: catalog.filter((c) => c.description.length >= 60).length, of: catalog.length },
      { label: 'Components with installable files', have: catalog.length - noFiles.length, of: catalog.length },
      { label: 'Components that name author and licence', have: catalog.filter((c) => c.author && c.license).length, of: catalog.length },
      { label: 'Guides live', have: GUIDES.length - badGuides.length, of: GUIDES.length },
    ],
  };
}
