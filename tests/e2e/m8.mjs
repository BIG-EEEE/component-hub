// End-to-end checks for the M8 work, against a running server.
//   node tests/e2e/m8.mjs                      (BASE_URL defaults to http://localhost:3101, the dev server)
// Sign-in needs the one-time code, which the server only hands back in `next dev` (never in production).
// Against a production build the sign-in checks are reported as SKIP and everything else still runs.
// The admin e-mail is read from ADMIN_TEST_EMAIL, or the first address of ADMIN_EMAILS in apps/hub/.env.local.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const base = (process.env.BASE_URL ?? 'http://localhost:3101').replace(/\/$/, '');
const envFile = path.join(here, '..', '..', 'apps', 'hub', '.env.local');
const env = fs.existsSync(envFile) ? Object.fromEntries(fs.readFileSync(envFile, 'utf8').split(/\r?\n/).filter((l) => /^[A-Z_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)])) : {};
const adminEmail = (process.env.ADMIN_TEST_EMAIL ?? env.ADMIN_EMAILS ?? '').split(',')[0].trim();
const secret = process.env.ADMIN_SESSION_SECRET ?? env.ADMIN_SESSION_SECRET ?? '';
const audit = await import(new URL('../../apps/hub/src/lib/audit-core.ts', import.meta.url).href);

let ipSeed = 100;
const freshIp = () => `198.51.100.${ipSeed++ % 250}`; // a different caller each time, so rate-limit tests do not collide
const call = (p, o = {}) => fetch(base + p, { redirect: 'manual', ...o, headers: { 'x-forwarded-for': o.ip ?? freshIp(), ...(o.headers ?? {}) } });
const post = (p, body, { cookie, origin = base, ip } = {}) => call(p, { method: 'POST', ip, headers: { 'content-type': 'application/json', ...(origin ? { origin } : {}), ...(cookie ? { cookie } : {}) }, body: JSON.stringify(body) });
const cookieOf = (res, name) => (res.headers.getSetCookie?.() ?? []).find((c) => c.startsWith(name + '='));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const results = [];
const check = (name, fn) => results.push([name, fn]);
const skip = (why) => { const e = new Error(why); e.skip = true; throw e; };

// ---------- shared state ----------
let session = '';   // cookie header for a signed-in admin
async function signIn() {
  if (session) return session;
  if (!adminEmail) skip('no admin e-mail configured for tests');
  const ip = freshIp();
  const r = await post('/api/admin/login/request', { email: adminEmail }, { ip });
  const j = await r.json();
  if (!j.devCode) skip('the server does not hand back the code (a production build), so sign-in cannot be driven from here');
  const challenge = cookieOf(r, 'nx_otp')?.split(';')[0];
  const v = await post('/api/admin/login/verify', { email: adminEmail, code: j.devCode }, { cookie: challenge, ip });
  if (v.status !== 200) throw new Error('sign-in failed with ' + v.status);
  session = cookieOf(v, 'nx_admin').split(';')[0];
  return session;
}

// ---------- SEO ----------
let sitemapPaths = [];
check('robots.txt blocks admin, api, registry and preview frames and names the sitemap', async () => {
  const t = await (await call('/robots.txt')).text();
  for (const d of ['/admin', '/api/', '/r/', '/preview/']) if (!t.includes('Disallow: ' + d)) throw new Error('missing Disallow ' + d);
  if (!/Sitemap: .+\/sitemap\.xml/.test(t)) throw new Error('no sitemap line');
});
check('sitemap: complete, no lastmod, no private pages, no trailing slashes, no duplicates', async () => {
  const x = await (await call('/sitemap.xml')).text();
  const urls = [...x.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
  sitemapPaths = urls.map((u) => u || '/');
  if (urls.length < 100) throw new Error('only ' + urls.length + ' URLs');
  if (new Set(urls).size !== urls.length) throw new Error('duplicate URLs');
  if (/<lastmod>/.test(x)) throw new Error('lastmod must not be invented');
  for (const bad of ['/admin', '/api', '/status', '/preview', '/r/']) if (urls.some((u) => u.startsWith(bad))) throw new Error('private path in sitemap: ' + bad);
  if (urls.some((u) => u.length > 1 && u.endsWith('/'))) throw new Error('trailing slash');
  if (!urls.includes('/privacy') || !urls.includes('/components/animated-tabs')) throw new Error('missing expected pages');
  return urls.length + ' URLs';
});
let pages = [];
check('crawl: every sitemap page loads and has a title, description, canonical, one h1 and valid JSON-LD (no high-severity audit finding)', async () => {
  const out = [];
  let i = 0;
  await Promise.all(Array.from({ length: 6 }, async () => {
    while (i < sitemapPaths.length) { const p = sitemapPaths[i++]; let r = await call(p); if (r.status >= 500) { await sleep(1500); r = await call(p); } out.push(audit.parsePage(p, r.status, r.status === 200 ? await r.text() : '')); }
  }));
  pages = out;
  const high = audit.analyse(out, (p) => p).filter((f) => f.severity === 'high' || f.check.startsWith('Duplicate') || f.check === 'Canonical points elsewhere' || f.check === 'Heading structure');
  if (high.length) throw new Error(high.length + ' findings, e.g. ' + JSON.stringify(high[0]));
  return out.length + ' pages';
});
check('component pages: unique titles and descriptions of a useful length', async () => {
  const comp = pages.filter((p) => p.path.startsWith('/components/'));
  if (comp.length < 90) throw new Error('too few component pages: ' + comp.length);
  if (new Set(comp.map((p) => p.title)).size !== comp.length) throw new Error('duplicate titles');
  if (new Set(comp.map((p) => p.description)).size !== comp.length) throw new Error('duplicate descriptions');
  const off = comp.filter((p) => p.description.length < 110 || p.description.length > 165);
  if (off.length) throw new Error(off.length + ' descriptions outside 110-165 chars, e.g. ' + off[0].path + ' (' + off[0].description.length + ')');
  const long = comp.filter((p) => p.title.length > 70);
  if (long.length) throw new Error(long.length + ' titles over 70 chars');
  return comp.length + ' pages';
});
check('structured data: breadcrumbs and source code on component pages, nothing invented', async () => {
  const html = await (await call('/components/animated-tabs')).text();
  const blocks = [...html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
  const bc = blocks.find((b) => b['@type'] === 'BreadcrumbList'), sc = blocks.find((b) => b['@type'] === 'SoftwareSourceCode');
  if (!bc || bc.itemListElement.length !== 3 || bc.itemListElement[2].position !== 3) throw new Error('breadcrumb missing or wrong');
  if (!sc || !sc.name || !sc.description || !sc.url || !sc.author?.name) throw new Error('SoftwareSourceCode incomplete');
  const all = JSON.stringify(blocks);
  for (const banned of ['aggregateRating', 'review', 'offers', 'price']) if (all.includes('"' + banned + '"')) throw new Error('invented property: ' + banned);
  if (blocks.filter((b) => b['@type'] === 'Organization').length !== 1 || blocks.filter((b) => b['@type'] === 'WebSite').length !== 1) throw new Error('site-wide schema duplicated or missing');
});
check('structured data: the home page has Organization and WebSite and no search action it cannot back', async () => {
  const html = await (await call('/')).text();
  if (!html.includes('"@type":"Organization"') || !html.includes('"@type":"WebSite"')) throw new Error('missing');
  if (html.includes('SearchAction')) throw new Error('SearchAction claimed');
});
check('private and live pages are noindex; admin carries a noindex header and no-store', async () => {
  for (const p of ['/status', '/admin/login']) { const t = await (await call(p)).text(); if (!/<meta name="robots" content="[^"]*noindex/.test(t)) throw new Error(p + ' has no noindex meta'); }
  const h = (await call('/admin/login')).headers;
  if (!/noindex/.test(h.get('x-robots-tag') ?? '')) throw new Error('no X-Robots-Tag on /admin');
  if (!/no-store/.test(h.get('cache-control') ?? '')) throw new Error('admin is cacheable');
  const a = (await call('/api/admin/messages')).headers;
  if (!/noindex/.test(a.get('x-robots-tag') ?? '')) throw new Error('no X-Robots-Tag on /api/admin');
});
check('canonical URL hygiene: a trailing slash redirects, unknown paths 404', async () => {
  const r = await call('/components/');
  if (![307, 308].includes(r.status) || !/\/components$/.test(r.headers.get('location') ?? '')) throw new Error('trailing slash gave ' + r.status);
  if ((await call('/components/not-a-component')).status !== 404) throw new Error('missing component is not a 404');
  if ((await call('/definitely-not-here')).status !== 404) throw new Error('unknown path is not a 404');
});

// ---------- security headers and secrets ----------
check('security headers are present on pages, component pages and the API', async () => {
  for (const p of ['/', '/components/animated-tabs', '/contact']) {
    const h = (await call(p)).headers;
    const csp = h.get('content-security-policy') ?? '';
    for (const need of ["default-src 'self'", "object-src 'none'", "frame-ancestors 'self'", "base-uri 'self'", "form-action 'self'"]) if (!csp.includes(need)) throw new Error(p + ' CSP lacks ' + need);
    if (h.get('x-content-type-options') !== 'nosniff') throw new Error(p + ' no nosniff');
    if (!/SAMEORIGIN|DENY/.test(h.get('x-frame-options') ?? '')) throw new Error(p + ' no frame protection');
    if (!h.get('referrer-policy')) throw new Error(p + ' no referrer policy');
    if (!/camera=\(\)/.test(h.get('permissions-policy') ?? '')) throw new Error(p + ' no permissions policy');
  }
  if (process.env.EXPECT_PROD === '1' && !/max-age=\d{7,}/.test((await call('/')).headers.get('strict-transport-security') ?? '')) throw new Error('no HSTS in production');
  if ((await call('/')).headers.get('x-powered-by')) throw new Error('x-powered-by is exposed');
});
check('no secret or admin address reaches the browser: scripts, HTML and API replies are clean', async () => {
  const html = await (await call('/')).text();
  const srcs = [...new Set([...html.matchAll(/src="(\/_next\/[^"]+\.js[^"]*)"/g)].map((m) => m[1]))].slice(0, 60);
  const blobs = [html, ...(await Promise.all(srcs.map(async (s) => (await call(s)).text())))];
  const needles = [secret, adminEmail, 'ADMIN_SESSION_SECRET', 'RESEND_API_KEY', 'GSC_SERVICE_ACCOUNT_JSON', 'PLAUSIBLE_API_KEY', 'BEGIN PRIVATE KEY'].filter((n) => n && n.length > 6);
  for (const n of needles) if (blobs.some((b) => b.includes(n))) throw new Error('found in a public file: ' + (n === secret || n === adminEmail ? '[a secret/admin value]' : n));
  const login = await (await post('/api/admin/login/request', { email: 'nobody@example.org' })).text();
  if (adminEmail && login.includes(adminEmail)) throw new Error('the sign-in reply leaks the admin address');
  return srcs.length + ' scripts checked';
});

// ---------- authentication and authorisation ----------
const PRIVATE_PAGES = ['/admin', '/admin/seo', '/admin/search', '/admin/technical', '/admin/health', '/admin/messages', '/admin/integrations', '/admin/settings'];
check('every admin page redirects an anonymous visitor to sign-in', async () => {
  for (const p of PRIVATE_PAGES) {
    const r = await call(p);
    if (![302, 303, 307, 308].includes(r.status) || !(r.headers.get('location') ?? '').includes('/admin/login')) throw new Error(p + ' answered ' + r.status);
  }
});
check('every admin API refuses an anonymous caller (401), with or without an Origin', async () => {
  const targets = [['GET', '/api/admin/messages'], ['PATCH', '/api/admin/messages/00000000-0000-4000-8000-000000000000'], ['DELETE', '/api/admin/messages/00000000-0000-4000-8000-000000000000'], ['POST', '/api/admin/audit'], ['GET', '/api/admin/audit'], ['POST', '/api/admin/health'], ['POST', '/api/admin/admins'], ['DELETE', '/api/admin/admins'], ['GET', '/api/admin/export?type=queries']];
  for (const [m, p] of targets) for (const origin of [base, undefined]) {
    const r = await call(p, { method: m, headers: { ...(origin ? { origin } : {}), 'content-type': 'application/json' }, body: m === 'GET' ? undefined : '{}' });
    if (r.status !== 401) throw new Error(`${m} ${p} (${origin ? 'with' : 'without'} origin) answered ${r.status}`);
  }
});
check('a forged, garbled or empty session cookie does not authenticate', async () => {
  for (const c of ['nx_admin=garbage', 'nx_admin=' + Buffer.from('{"sub":"x","exp":9999999999,"epoch":"0"}').toString('base64url') + '.AAAA', 'nx_admin=']) {
    const r = await call('/api/admin/messages', { headers: { cookie: c } });
    if (r.status !== 401) throw new Error('cookie accepted: ' + c.slice(0, 30));
  }
});
check('sign-in routes refuse a cross-site request (CSRF) and malformed bodies', async () => {
  if ((await post('/api/admin/login/request', { email: 'a@b.co' }, { origin: 'https://evil.example' })).status !== 403) throw new Error('foreign origin accepted');
  if ((await post('/api/admin/login/request', { email: 'a@b.co' }, { origin: null })).status !== 403) throw new Error('missing origin accepted');
  if ((await post('/api/admin/login/request', { email: 'not-an-email' })).status !== 400) throw new Error('bad e-mail accepted');
  if ((await post('/api/admin/login/verify', { email: 'a@b.co', code: 'abc' })).status !== 400) throw new Error('bad code accepted');
  if ((await call('/api/admin/login/request', { method: 'POST', headers: { origin: base }, body: '{not json' })).status !== 400) throw new Error('bad JSON accepted');
});
check('an unregistered e-mail is told it is not registered, and gets no code screen or cookie', async () => {
  const r = await post('/api/admin/login/request', { email: 'stranger-' + Date.now() + '@example.org' });
  const j = await r.json();
  if (r.status !== 404 || j.ok !== false || !/not registered/.test(j.message)) throw new Error('expected a 404 "not registered", got ' + r.status);
  if (cookieOf(r, 'nx_otp')) throw new Error('a challenge cookie was issued for an unregistered address');
  if (j.devCode) throw new Error('a code was handed back');
});
check('sign-in: a wrong code is refused; the right one sets an HttpOnly SameSite=Strict cookie that opens the dashboard', async () => {
  if (!adminEmail) skip('no admin e-mail configured');
  const ip = freshIp();
  const r = await post('/api/admin/login/request', { email: adminEmail }, { ip });
  const j = await r.json();
  if (!j.devCode) skip('production build: the code is not handed back');
  const challenge = cookieOf(r, 'nx_otp')?.split(';')[0];
  if (!/HttpOnly/i.test(cookieOf(r, 'nx_otp')) || !/SameSite=Strict/i.test(cookieOf(r, 'nx_otp'))) throw new Error('challenge cookie flags');
  const wrong = await post('/api/admin/login/verify', { email: adminEmail, code: j.devCode === '000000' ? '111111' : '000000' }, { cookie: challenge, ip });
  if (wrong.status !== 401) throw new Error('wrong code answered ' + wrong.status);
  const ok = await post('/api/admin/login/verify', { email: adminEmail, code: j.devCode }, { cookie: challenge, ip });
  if (ok.status !== 200) throw new Error('right code answered ' + ok.status);
  const c = cookieOf(ok, 'nx_admin');
  if (!/HttpOnly/i.test(c) || !/SameSite=Strict/i.test(c)) throw new Error('session cookie flags: ' + c);
  const replay = await post('/api/admin/login/verify', { email: adminEmail, code: j.devCode }, { cookie: challenge, ip });
  if (replay.status !== 401) throw new Error('a code was accepted twice');
  session = c.split(';')[0];
  const page = await call('/admin', { headers: { cookie: session } });
  if (page.status !== 200) throw new Error('dashboard answered ' + page.status);
});
check('signed in: every admin page renders, is noindex, and shows its heading', async () => {
  const cookie = await signIn();
  for (const p of PRIVATE_PAGES) {
    const r = await call(p, { headers: { cookie } });
    const t = await r.text();
    if (r.status !== 200) throw new Error(p + ' answered ' + r.status);
    if (!/<h1[^>]*>/.test(t)) throw new Error(p + ' has no heading');
    if (!/<meta name="robots" content="[^"]*noindex/.test(t)) throw new Error(p + ' is not noindex');
  }
});
check('signed in: a state-changing admin request without a same-site Origin is refused (CSRF)', async () => {
  const cookie = await signIn();
  const r = await post('/api/admin/health', {}, { cookie, origin: null });
  if (r.status !== 403) throw new Error('answered ' + r.status);
  const r2 = await post('/api/admin/health', {}, { cookie, origin: 'https://evil.example' });
  if (r2.status !== 403) throw new Error('foreign origin answered ' + r2.status);
});
check('signed in: only the owner can register admins, and bad input is refused', async () => {
  const cookie = await signIn();
  if ((await post('/api/admin/admins', { email: 'not-an-email' }, { cookie })).status !== 400) throw new Error('bad e-mail accepted');
  const email = `e2e-${Date.now()}@example.org`;
  const add = await post('/api/admin/admins', { email }, { cookie });
  if (add.status !== 201) throw new Error('owner could not register: ' + add.status);
  if ((await post('/api/admin/admins', { email }, { cookie })).status !== 409) throw new Error('duplicate accepted');
  const rm = await call('/api/admin/admins', { method: 'DELETE', headers: { cookie, origin: base, 'content-type': 'application/json' }, body: JSON.stringify({ email }) });
  if (rm.status !== 200) throw new Error('removal answered ' + rm.status);
  const owner = await call('/api/admin/admins', { method: 'DELETE', headers: { cookie, origin: base, 'content-type': 'application/json' }, body: JSON.stringify({ email: adminEmail }) });
  if (owner.status !== 400) throw new Error('the owner could be removed: ' + owner.status);
});

// ---------- contact ----------
async function formToken() {
  // The page is prebuilt; the browser asks this small endpoint for a fresh signed token when the form appears.
  const j = await (await call('/api/contact/form')).json().catch(() => ({}));
  if (j.available === false) return '';
  return typeof j.token === 'string' ? j.token : '';
}
check('contact page: labelled fields, a hidden honeypot, and the privacy link', async () => {
  const t = await (await call('/contact')).text();
  if (t.includes('not connected yet')) skip('the form is switched off on this server (no durable storage or e-mail)');
  for (const need of ['name="name"', 'name="email"', 'name="subject"', 'name="message"', 'name="website"', 'aria-hidden="true"', 'href="/privacy"']) if (!t.includes(need)) throw new Error('missing ' + need);
  if (!/<label[^>]*for=/.test(t)) throw new Error('no labels');
});
check('contact API: foreign origin, missing fields and bad types are rejected before anything is stored', async () => {
  const good = { name: 'Test', email: 'test@example.org', subject: 'Subject here', message: 'This is a test message with enough text.', website: '', t: 'x' };
  if ((await post('/api/contact', good, { origin: 'https://evil.example' })).status !== 403) throw new Error('foreign origin accepted');
  const tok = await formToken(); await sleep(3300);
  const r = await post('/api/contact', { name: '', email: 'bad', subject: '', message: 'x', website: '', t: tok });
  if (![400, 503].includes(r.status)) throw new Error('invalid input answered ' + r.status);
  if (r.status === 400 && !(await r.json()).errors) throw new Error('no field errors returned');
  if ((await call('/api/contact', { method: 'POST', headers: { origin: base }, body: '[]' })).status === 201) throw new Error('an array body was accepted');
});
check('contact API: bots are stopped (honeypot, instant post, forged token) and nothing is stored for them', async () => {
  const token = await formToken();
  if (!token) skip('no form token on this server (form off, or no secret configured)');
  const base0 = { name: 'Bot', email: 'bot@example.org', subject: 'Buy things now', message: 'Spam spam spam spam spam spam.' };
  const hp = await post('/api/contact', { ...base0, website: 'http://spam.example', t: token });
  if (hp.status === 201) throw new Error('honeypot post was stored');
  const fast = await post('/api/contact', { ...base0, website: '', t: await formToken() });
  if (fast.status !== 400) throw new Error('an instant post answered ' + fast.status);
  const forged = await post('/api/contact', { ...base0, website: '', t: '1700000000.AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA' });
  if (forged.status !== 400) throw new Error('a forged token answered ' + forged.status);
});
check('contact: a valid message is saved, an admin can read, mark, archive and delete it, and the public cannot', async () => {
  const cookie = await signIn();
  const token = await formToken();
  if (!token) skip('no form token on this server');
  await sleep(3300);
  const subject = 'E2E message ' + Date.now();
  const sent = await post('/api/contact', { name: 'E2E Tester', email: 'e2e@example.org', subject, message: 'Line one.\nLine two with <b>markup</b>.', website: '', t: token });
  if (sent.status !== 201) throw new Error('valid message answered ' + sent.status + ' ' + (await sent.text()).slice(0, 120));
  const list = await (await call('/api/admin/messages?status=all', { headers: { cookie } })).json();
  const m = list.messages.find((x) => x.subject === subject);
  if (!m) throw new Error('the message is not in the admin inbox');
  if (m.status !== 'unread') throw new Error('a new message is not unread');
  if (m.ipHash.includes('198.51')) throw new Error('the IP address is stored in the clear');
  const anon = await call('/api/admin/messages?status=all');
  if (anon.status !== 401) throw new Error('the inbox is readable without signing in');
  const anonPage = await (await call('/admin/messages')).text();
  if (anonPage.includes(subject)) throw new Error('the message appears on a public response');
  const patch = (status) => call('/api/admin/messages/' + m.id, { method: 'PATCH', headers: { cookie, origin: base, 'content-type': 'application/json' }, body: JSON.stringify({ status }) });
  if ((await patch('read')).status !== 200) throw new Error('mark read failed');
  if ((await patch('bogus')).status !== 400) throw new Error('an invalid status was accepted');
  if ((await patch('archived')).status !== 200) throw new Error('archive failed');
  const inbox = await (await call('/api/admin/messages', { headers: { cookie } })).json();
  if (inbox.messages.some((x) => x.id === m.id)) throw new Error('an archived message is still in the inbox');
  const found = await (await call('/api/admin/messages?status=all&q=' + encodeURIComponent(subject.slice(0, 12)), { headers: { cookie } })).json();
  if (!found.messages.some((x) => x.id === m.id)) throw new Error('search did not find the message');
  const page = await (await call('/admin/messages?status=all&open=' + m.id, { headers: { cookie } })).text();
  if (page.includes('<b>markup</b>')) throw new Error('message markup was not escaped on display');
  const del = await call('/api/admin/messages/' + m.id, { method: 'DELETE', headers: { cookie, origin: base } });
  if (del.status !== 200) throw new Error('delete failed');
  if ((await call('/api/admin/messages/' + m.id, { method: 'DELETE', headers: { cookie, origin: base } })).status !== 404) throw new Error('a deleted message could be deleted again');
  if ((await call('/api/admin/messages/not-a-uuid', { method: 'DELETE', headers: { cookie, origin: base } })).status !== 404) throw new Error('a non-UUID id was accepted');
});
check('contact API: one caller is limited to five messages an hour', async () => {
  const ip = freshIp();
  const codes = [];
  for (let i = 0; i < 6; i++) codes.push((await post('/api/contact', { name: '', email: 'x', subject: '', message: '', website: '', t: '' }, { ip })).status);
  if (codes.every((c) => c === 503)) skip('the form is off on this server');
  if (codes.indexOf(429) !== 5) throw new Error('expected the 6th request to be limited: ' + codes.join(','));
});

// ---------- status and health ----------
check('public status API: only the four public services, live states, no configuration or detail', async () => {
  const r = await call('/api/status');
  const j = await r.json();
  if (r.status !== 200) throw new Error('answered ' + r.status);
  if (!['operational', 'degraded', 'down'].includes(j.overall)) throw new Error('bad overall: ' + j.overall);
  const ids = j.services.map((s) => s.id).sort().join(',');
  if (ids !== 'api,app,mcp,sitemap') throw new Error('unexpected services: ' + ids);
  const text = JSON.stringify(j);
  for (const leak of ['detail', 'storage', 'gsc', 'analytics', 'email', 'RESEND', 'localhost', '.data', 'durable']) if (text.includes(leak)) throw new Error('public status leaks "' + leak + '"');
  if (!j.services.every((s) => typeof s.checkedAt === 'string')) throw new Error('services without a check time');
});
check('status page: lists each service from live checks', async () => {
  const t = await (await call('/status')).text();
  for (const n of ['Website', 'Sitemap', 'Component API', 'MCP server']) if (!t.includes(n)) throw new Error('missing ' + n);
});
check('admin health API returns real, detailed checks (private)', async () => {
  const cookie = await signIn();
  const r = await post('/api/admin/health', {}, { cookie });
  const j = await r.json();
  if (r.status !== 200 || !Array.isArray(j.checks) || j.checks.length < 8) throw new Error('unexpected reply');
  const ids = j.checks.map((c) => c.id);
  for (const id of ['app', 'sitemap', 'robots', 'api', 'mcp', 'storage', 'gsc', 'analytics', 'email']) if (!ids.includes(id)) throw new Error('missing check ' + id);
  const gsc = j.checks.find((c) => c.id === 'gsc');
  if (process.env.EXPECT_GSC !== '1' && gsc.state !== 'unconfigured') throw new Error('Search Console shows "' + gsc.state + '" without credentials');
  if (j.checks.find((c) => c.id === 'email').state === 'operational') throw new Error('e-mail may not be shown operational without a real test');
});
check('technical SEO audit runs and reports findings, passes and what needs external tools', async () => {
  const cookie = await signIn();
  const r = await post('/api/admin/audit', {}, { cookie });
  const j = await r.json();
  if (r.status !== 200) throw new Error('answered ' + r.status);
  const a = j.audit;
  if (a.pages < 100 || typeof a.score !== 'number' || !Array.isArray(a.findings) || !Array.isArray(a.passed) || a.external.length < 3) throw new Error('unexpected shape');
  const expected = Math.max(0, 100 - a.counts.high * 6 - a.counts.medium * 3 - a.counts.low);
  if (a.score !== expected) throw new Error('the score does not follow the stated formula');
  return `score ${a.score}, ${a.findings.length} findings over ${a.pages} pages`;
});

// ---------- AI search and GEO ----------
check('llms.txt and llms-full.txt are plain text, generated from the catalog, and every link in them works', async () => {
  const a = await call('/llms.txt'), b = await call('/llms-full.txt');
  if (a.status !== 200 || !/text\/plain/.test(a.headers.get('content-type') ?? '')) throw new Error('llms.txt answered ' + a.status);
  if (b.status !== 200) throw new Error('llms-full.txt answered ' + b.status);
  const t = await a.text(), f = await b.text();
  if (!t.startsWith('# NexxBuild')) throw new Error('llms.txt does not start with the site name');
  if (!/^> .{40,}/m.test(t)) throw new Error('no summary line');
  if (f.split('### ').length - 1 < 90) throw new Error('llms-full.txt has too few components');
  if (!f.includes('npx shadcn@latest add')) throw new Error('no install command');
  const links = [...new Set([...t.matchAll(/\]\((https?:\/\/[^)\s]+)\)/g)].map((m) => { const u = new URL(m[1]); return u.pathname + u.search; }))];
  for (const p of links) { const r = await call(p); if (r.status !== 200) throw new Error('broken link in llms.txt: ' + p + ' answered ' + r.status); }
  return links.length + ' links, ' + (f.split('### ').length - 1) + ' components';
});
check('robots.txt: search and AI answer crawlers are allowed, training crawlers follow the policy, private paths stay private for all', async () => {
  const t = await (await call('/robots.txt')).text();
  const group = (ua) => new RegExp('User-Agent: ' + ua + '\\n([\\s\\S]*?)(?=\\nUser-Agent:|\\nSitemap:|$)', 'i').exec(t)?.[1] ?? null;
  for (const ua of ['Googlebot', 'Bingbot', 'OAI-SearchBot', 'PerplexityBot', 'ChatGPT-User', 'Perplexity-User', 'Claude-SearchBot']) {
    const g = group(ua);
    if (g === null) throw new Error(ua + ' has no rule');
    if (/Disallow: \/\s*$/m.test(g)) throw new Error(ua + ' is blocked from the whole site');
    for (const p of ['/admin', '/api/', '/r/', '/preview/']) if (!g.includes('Disallow: ' + p)) throw new Error(ua + ' may read ' + p);
  }
  for (const ua of ['GPTBot', 'ClaudeBot', 'Google-Extended', 'CCBot']) {
    const g = group(ua);
    if (g === null) throw new Error(ua + ' has no rule');
    if (process.env.EXPECT_TRAINING !== 'allow' && !/Disallow: \/\s*$/m.test(g)) throw new Error(ua + ' should be blocked by the default policy');
  }
});
check('component pages carry install steps, dependencies and licence in server HTML', async () => {
  const t = await (await call('/components/animated-tabs')).text();
  for (const need of ['npx shadcn@latest add', 'Install and compatibility', 'Tailwind CSS', 'Licence', '/r/animated-tabs.json']) if (!t.includes(need)) throw new Error('missing "' + need + '"');
});
check('guides: each answers first, has TechArticle and breadcrumb data, and is in the sitemap', async () => {
  const idx = await (await call('/guides')).text();
  const slugs = [...new Set([...idx.matchAll(/href="\/guides\/([a-z0-9-]+)"/g)].map((m) => m[1]))];
  if (slugs.length < 3) throw new Error('expected at least 3 guides, found ' + slugs.length);
  const sm = await (await call('/sitemap.xml')).text();
  for (const s of slugs) {
    const t = await (await call('/guides/' + s)).text();
    if (!t.includes('"@type":"TechArticle"') || !t.includes('"datePublished"') || !t.includes('"BreadcrumbList"')) throw new Error(s + ' lacks structured data');
    if (!/<h1[^>]*>/.test(t) || !/<h2[^>]*>/.test(t)) throw new Error(s + ' lacks headings');
    if (!sm.includes('/guides/' + s)) throw new Error(s + ' is not in the sitemap');
  }
  return slugs.length + ' guides';
});
check('submit page and hire topic are pre-filled forms', async () => {
  const t = await (await call('/submit')).text();
  if (!t.includes('Component submission') || !t.includes('name="website"')) throw new Error('submit form incomplete');
  if (!(await (await call('/contact?topic=hire')).text()).includes('Hire NexxBuild')) throw new Error('hire topic does not pre-fill');
});
check('GEO admin page and API require sign-in; the audit and manual log work when signed in', async () => {
  if (![302, 303, 307, 308].includes((await call('/admin/geo')).status)) throw new Error('/admin/geo is open');
  if ((await call('/api/admin/geo', { method: 'POST', headers: { origin: base } })).status !== 401) throw new Error('geo API is open');
  if ((await call('/api/admin/geo/log', { method: 'POST', headers: { origin: base, 'content-type': 'application/json' }, body: '{}' })).status !== 401) throw new Error('geo log API is open');
  const cookie = await signIn();
  const page = await call('/admin/geo', { headers: { cookie } });
  if (page.status !== 200 || !(await page.text()).includes('AI referral traffic')) throw new Error('GEO page did not render');
  const r = await post('/api/admin/geo', {}, { cookie });
  const j = await r.json();
  if (r.status !== 200 || j.audit.checks.length < 9) throw new Error('GEO audit answered ' + r.status);
  const fails = j.audit.checks.filter((c) => c.state === 'fail');
  if (fails.length) throw new Error('GEO audit failures: ' + fails.map((f) => f.id + ': ' + f.detail).join(' | ').slice(0, 300));
  if ((await post('/api/admin/geo/log', { engine: 'Nope', prompt: 'x', outcome: 'cited' }, { cookie })).status !== 400) throw new Error('an invalid log entry was accepted');
  const add = await post('/api/admin/geo/log', { engine: 'ChatGPT', prompt: 'E2E: where can I find free React components?', outcome: 'not-found', note: 'e2e' }, { cookie });
  if (add.status !== 201) throw new Error('log entry answered ' + add.status);
  const id = (await add.json()).entry.id;
  const del = await call('/api/admin/geo/log', { method: 'DELETE', headers: { cookie, origin: base, 'content-type': 'application/json' }, body: JSON.stringify({ id }) });
  if (del.status !== 200) throw new Error('log delete answered ' + del.status);
  return j.audit.checks.filter((c) => c.state === 'pass').length + ' pass, ' + j.audit.checks.filter((c) => c.state === 'warn').length + ' warn';
});
check('the navigation has no Portfolio group and offers Hire us, Work with us and Add a component', async () => {
  const t = await (await call('/')).text();
  if (t.includes('>Portfolio<')) throw new Error('Portfolio group is still in the nav');
  for (const label of ['Hire us', 'Work with us', 'Add a component']) if (!t.includes(label)) throw new Error('nav lacks ' + label);
});

// ---------- support page and security fixes ----------
check('support page: donation link and QR code are real, memberships and shop say "coming soon", nothing is invented', async () => {
  const t = await (await call('/support')).text();
  if (!t.includes('https://buymeacoffee.com/nexxbuild')) throw new Error('no donation link');
  if (!/rel="noopener noreferrer"/.test(t)) throw new Error('external links lack rel=noopener noreferrer');
  if (!t.includes('/support/buymeacoffee-qr.png')) throw new Error('QR image is not on the page');
  const qr = await call('/support/buymeacoffee-qr.png');
  if (qr.status !== 200 || !/image[/]png/.test(qr.headers.get('content-type') ?? '')) throw new Error('QR image answered ' + qr.status);
  if ((await qr.arrayBuffer()).byteLength < 20000) throw new Error('QR image looks too small to scan');
  if ((t.match(/Coming soon/g) ?? []).length < 2) throw new Error('memberships and shop should say coming soon');
  const visible = t.split('<script').map((part, i) => (i === 0 ? part : part.slice(part.indexOf('</script>') + 9))).join('');
  if (/[$] ?[0-9]/.test(visible)) throw new Error('a price appears on the page');
  if (!/rel="canonical" href="[^"]*[/]support"/.test(t) || /noindex/.test(t)) throw new Error('support page canonical or indexability wrong');
});
check('rate limits cannot be dodged by forging X-Forwarded-For (the proxy-set X-Real-IP decides)', async () => {
  const codes = [];
  const realIp = '198.18.' + Math.floor(Math.random() * 250) + '.' + Math.floor(Math.random() * 250);
  for (let i = 0; i < 6; i++) codes.push((await call('/api/contact', { method: 'POST', headers: { origin: base, 'content-type': 'application/json', 'x-real-ip': realIp, 'x-forwarded-for': '10.0.0.' + (i + 1) }, body: JSON.stringify({ name: '', email: 'x', subject: '', message: '', website: '', t: '' }) })).status);
  if (codes.every((c) => c === 503)) skip('the form is off on this server');
  if (codes.indexOf(429) !== 5) throw new Error('forged forwarded addresses gave separate buckets: ' + codes.join(','));
});

check('contact form config endpoint: a signed token and an honest availability flag, never cached', async () => {
  const r = await call('/api/contact/form');
  const j = await r.json();
  if (r.status !== 200 || typeof j.available !== 'boolean') throw new Error('unexpected reply ' + r.status);
  if (j.available && !/^[0-9]{9,11}[.][A-Za-z0-9_-]+$/.test(j.token)) throw new Error('token has the wrong shape');
  if (!/no-store/.test(r.headers.get('cache-control') ?? '')) throw new Error('the token response is cacheable');
  const t = await (await call('/contact?topic=hire')).text();
  if (!t.includes('name="website"')) throw new Error('the form is not in the page HTML');
});

// ---------- brute force (last: it uses up a limit) ----------
check('sign-in: repeated requests for one address are rate limited', async () => {
  const email = `limit-${Date.now()}@example.org`;
  const codes = [];
  for (let i = 0; i < 5; i++) codes.push((await post('/api/admin/login/request', { email })).status);
  if (!codes.includes(429)) throw new Error('never limited: ' + codes.join(','));
});
check('sign-out clears the session', async () => {
  const cookie = await signIn();
  const r = await post('/api/admin/logout', {}, { cookie });
  if (r.status !== 200 || !/Max-Age=0/.test(cookieOf(r, 'nx_admin') ?? '')) throw new Error('cookie not cleared');
});

// ---------- run ----------
let failed = 0, skipped = 0;
for (const [name, fn] of results) {
  try { const note = await fn(); console.log('PASS', name + (note ? '  (' + note + ')' : '')); }
  catch (e) { if (e.skip) { skipped++; console.log('SKIP', name, '-', e.message); } else { failed++; console.log('FAIL', name, '-', e.message); } }
}
console.log(`\n${results.length - failed - skipped} passed, ${failed} failed, ${skipped} skipped, of ${results.length}`);
process.exit(failed ? 1 : 0);
