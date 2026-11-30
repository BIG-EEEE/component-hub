// Validation, storage, the SEO audit's rules, the integrations (with a mocked network) and the HTTP helpers. Run: node --test tests/unit/
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const lib = (f) => new URL('../../apps/hub/src/lib/' + f, import.meta.url).href;
const contact = await import(lib('contact.ts'));
const store = await import(lib('store.ts'));
const audit = await import(lib('audit-core.ts'));
const integ = await import(lib('integrations.ts'));
const http = await import(lib('http.ts'));
const email = await import(lib('email.ts'));
const { rateLimit, resetRateLimits } = await import(lib('ratelimit.ts'));

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'hub-libs-'));
test.beforeEach(() => { process.env.DATA_DIR = tmp; process.env.ADMIN_SESSION_SECRET = 's'.repeat(48); delete process.env.FORM_SECRET; process.env.NODE_ENV = 'development'; resetRateLimits(); });
test.after(() => fs.rmSync(tmp, { recursive: true, force: true }));

// ---------- rate limiter ----------
test('rate limiter: allows the limit, refuses the next, recovers after the window', () => {
  const t0 = 1_000_000;
  for (let i = 0; i < 3; i++) assert.equal(rateLimit('k', 3, 1000, t0 + i).ok, true);
  const blocked = rateLimit('k', 3, 1000, t0 + 10);
  assert.equal(blocked.ok, false); assert.ok(blocked.retryAfter >= 1);
  assert.equal(rateLimit('other', 3, 1000, t0 + 10).ok, true, 'keys are independent');
  assert.equal(rateLimit('k', 3, 1000, t0 + 1500).ok, true, 'the window slides');
});

// ---------- contact validation ----------
const good = { name: 'Ada Lovelace', email: 'ADA@Example.com ', subject: 'A question', message: 'Hello, I have a question about a component.' };
test('contact: a valid message is accepted and normalised', () => {
  const r = contact.validateContact(good);
  assert.equal(r.ok, true);
  assert.equal(r.value.email, 'ada@example.com');
});
test('contact: each field is validated on the server', () => {
  const bad = contact.validateContact({ name: '', email: 'nope', subject: 'x', message: 'short' });
  assert.equal(bad.ok, false);
  assert.deepEqual(Object.keys(bad.errors).sort(), ['email', 'message', 'name', 'subject']);
  assert.equal(contact.validateContact({ ...good, message: 'x'.repeat(4001) }).ok, false);
  assert.equal(contact.validateContact({ ...good, name: 'n'.repeat(81) }).ok, false);
  assert.equal(contact.validateContact({ ...good, email: 'a@b' }).ok, false);
  assert.equal(contact.validateContact({ ...good, email: 'a b@c.com' }).ok, false);
  assert.equal(contact.validateContact({ ...good, email: 'a@c.com,b@c.com' }).ok, false, 'two recipients are not one address');
  assert.equal(contact.validateContact({ name: 5, email: null, subject: {}, message: [] }).ok, false, 'wrong types');
});
test('contact: control characters and header injection are stripped, line breaks kept in the message only', () => {
  const r = contact.validateContact({ ...good, name: 'Ada\r\nBcc: x@y.com', subject: 'Hi\u0000there\nsecond', message: 'line one\r\nline two\u0007' });
  assert.equal(r.ok, true);
  assert.doesNotMatch(r.value.name, /[\r\n]/);
  assert.doesNotMatch(r.value.subject, /[\r\n\u0000]/);
  assert.equal(r.value.message, 'line one\nline two');
});
test('contact: markup is not interpreted (it is stored as text and escaped when shown)', () => {
  const r = contact.validateContact({ ...good, message: '<script>alert(1)</script> hello there friend' });
  assert.equal(r.ok, true);
  assert.equal(r.value.message.includes('<script>'), true, 'kept as plain text; React escapes it on display');
});
test('contact bot checks: the signed form token needs time, a real signature and an age under two hours', () => {
  const t = contact.formToken(1_000_000_000_000);
  assert.match(t, /^\d+\.[\w-]+$/);
  assert.equal(contact.formTokenOk(t, 1_000_000_001_000), false, 'one second: a bot posting instantly');
  assert.equal(contact.formTokenOk(t, 1_000_000_005_000), true, 'five seconds');
  assert.equal(contact.formTokenOk(t, 1_000_000_000_000 + 3 * 3600_000), false, 'three hours old');
  const [ts, mac] = t.split('.');
  assert.equal(contact.formTokenOk(ts + '.' + mac.slice(0, -2) + 'AA', 1_000_000_005_000), false, 'tampered');
  assert.equal(contact.formTokenOk(String(Number(ts) - 100) + '.' + mac, 1_000_000_005_000), false, 'timestamp changed');
  assert.equal(contact.formTokenOk(undefined), false);
  delete process.env.ADMIN_SESSION_SECRET;
  assert.equal(contact.formTokenOk(undefined), true, 'with no secret only the hidden field is used');
});
test('contact: IPs are stored only as a keyed one-way hash', () => {
  const h = contact.hashIp('203.0.113.9');
  assert.match(h, /^[0-9a-f]{16}$/);
  assert.notEqual(h, contact.hashIp('203.0.113.10'));
  assert.equal(h.includes('203'), false);
});

// ---------- storage ----------
test('store: messages are added, searched, filtered, updated and deleted', async () => {
  const a = await store.addMessage({ name: 'A', email: 'a@x.com', subject: 'Pricing question', message: 'How much?', ipHash: 'h1' });
  const b = await store.addMessage({ name: 'B', email: 'b@x.com', subject: 'Bug report', message: 'The tabs break', ipHash: 'h2' });
  assert.equal(a.status, 'unread');
  assert.equal(store.listMessages().length >= 2, true);
  assert.equal(store.listMessages({ q: 'pricing' }).some((m) => m.id === a.id), true);
  assert.equal(store.listMessages({ q: 'pricing' }).some((m) => m.id === b.id), false);
  await store.updateMessage(a.id, 'read');
  assert.equal(store.getMessage(a.id).status, 'read');
  await store.updateMessage(a.id, 'archived');
  assert.equal(store.listMessages().some((m) => m.id === a.id), false, 'archived is out of the inbox');
  assert.equal(store.listMessages({ status: 'archived' }).some((m) => m.id === a.id), true);
  assert.equal(store.listMessages({ status: 'all' }).some((m) => m.id === a.id), true);
  assert.equal(await store.deleteMessage(a.id), true);
  assert.equal(await store.deleteMessage(a.id), false);
  assert.equal(store.getMessage(a.id), undefined);
  await store.deleteMessage(b.id);
});
test('store: simultaneous writes do not lose messages', async () => {
  const before = store.messageCounts().total;
  await Promise.all(Array.from({ length: 12 }, (_, i) => store.addMessage({ name: 'N' + i, email: 'n@x.com', subject: 'Concurrent ' + i, message: 'm'.repeat(12), ipHash: 'h' })));
  assert.equal(store.messageCounts().total, before + 12);
});
test('store: where data lives, and whether it is honest about surviving', () => {
  assert.equal(store.storage().durable, true);
  delete process.env.DATA_DIR; process.env.VERCEL = '1';
  const v = store.storage();
  assert.equal(v.durable, false); assert.match(v.reason, /temporary/i);
  delete process.env.VERCEL; process.env.NODE_ENV = 'production';
  assert.equal(store.storage().durable, false, 'production without DATA_DIR is not reported as durable');
  process.env.DATA_DIR = tmp;
  assert.equal(store.storage().durable, true);
  assert.equal(store.writable(), true);
});
test('store: files are written with owner-only permissions (where the OS supports it)', async () => {
  await store.addMessage({ name: 'P', email: 'p@x.com', subject: 'Perms check', message: 'm'.repeat(12), ipHash: 'h' });
  const mode = fs.statSync(path.join(tmp, 'messages.json')).mode & 0o777;
  if (process.platform !== 'win32') assert.equal(mode, 0o600);
});

// ---------- the SEO audit's rules ----------
const html = (o = {}) => `<!doctype html><html><head><title>${o.title ?? 'A page title that is fine'}</title>
${o.noDesc ? '' : `<meta name="description" content="${o.desc ?? 'A description that is long enough to be useful to a person reading search results today.'}"/>`}
${o.canonical === null ? '' : `<link rel="canonical" href="${o.canonical ?? 'https://x.test/a'}"/>`}
${o.robots ? `<meta name="robots" content="${o.robots}"/>` : ''}
${o.ld ?? '<script type="application/ld+json">{"@type":"BreadcrumbList"}</script>'}</head><body>${o.h1 ?? '<h1>Hello</h1>'}${o.img ?? '<img src="/a.png" alt="x"/>'}<a href="/b">b</a><a href="https://other.test/">o</a><a href="#top">t</a></body></html>`;
test('audit: a good page reads cleanly', () => {
  const f = audit.parsePage('/a', 200, html());
  assert.equal(f.title, 'A page title that is fine');
  assert.equal(f.h1, 1); assert.equal(f.jsonLd.valid, 1); assert.deepEqual(f.jsonLd.types, ['BreadcrumbList']);
  assert.deepEqual(f.links, ['/b', 'https://other.test/']);
  assert.deepEqual(audit.analyse([f], (p) => p), []);
});
test('audit: each kind of problem is found, with a severity', () => {
  const find = (h, path = '/a') => audit.analyse([audit.parsePage(path, 200, h)], (p) => p);
  assert.ok(find(html({ title: '' })).some((x) => x.check === 'Missing title' && x.severity === 'high'));
  assert.ok(find(html({ noDesc: true })).some((x) => x.check === 'Missing description'));
  assert.ok(find(html({ canonical: null })).some((x) => x.check === 'Missing canonical'));
  assert.ok(find(html({ canonical: 'https://x.test/other' })).some((x) => x.check === 'Canonical points elsewhere'));
  assert.ok(find(html({ robots: 'noindex, follow' })).some((x) => x.check === 'Public page set to noindex'));
  assert.ok(find(html({ h1: '<h1>a</h1><h1>b</h1>' })).some((x) => x.check === 'Heading structure'));
  assert.ok(find(html({ h1: '' })).some((x) => x.check === 'Heading structure'));
  assert.ok(find(html({ img: '<img src="/a.png"/><img src="/b.png" alt=""/>' })).some((x) => x.check === 'Image without alt' && /1 of 2/.test(x.message)), 'alt="" counts as decorative, a missing alt does not');
  assert.ok(find(html({ ld: '<script type="application/ld+json">{not json}</script>' })).some((x) => x.check === 'Invalid structured data'));
  assert.ok(find(html({ desc: 'short' })).some((x) => x.check === 'Description length'));
  assert.ok(audit.analyse([audit.parsePage('/gone', 404, '')], (p) => p).some((x) => x.check === 'Page does not load'));
});
test('audit: duplicate titles and descriptions are reported on every page that shares them', () => {
  const a = audit.parsePage('/a', 200, html({ title: 'Same', canonical: 'https://x.test/a' }));
  const b = audit.parsePage('/b', 200, html({ title: 'Same', canonical: 'https://x.test/b' }));
  const f = audit.analyse([a, b], (p) => p);
  assert.equal(f.filter((x) => x.check === 'Duplicate title').length, 2);
  assert.equal(f.filter((x) => x.check === 'Duplicate description').length, 2);
});
test('audit: robots.txt rules are read for the * agent only', () => {
  const robots = 'User-agent: Googlebot\nDisallow: /secret\n\nUser-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\n';
  assert.equal(audit.robotsBlocks(robots, '/admin'), true);
  assert.equal(audit.robotsBlocks(robots, '/admin/seo'), true);
  assert.equal(audit.robotsBlocks(robots, '/api/mcp'), true);
  assert.equal(audit.robotsBlocks(robots, '/secret'), false, 'a rule for another agent does not apply');
  assert.equal(audit.robotsBlocks(robots, '/components'), false);
});
test('audit: the score is the stated formula and never below zero', () => {
  assert.equal(audit.scoreOf({ high: 0, medium: 0, low: 0 }), 100);
  assert.equal(audit.scoreOf({ high: 1, medium: 2, low: 3 }), 100 - 6 - 6 - 3);
  assert.equal(audit.scoreOf({ high: 50, medium: 0, low: 0 }), 0);
});

// ---------- integrations, with a mocked network ----------
test('integrations: nothing is "connected" without real credentials, and the status says what is missing', () => {
  delete process.env.GSC_SITE_URL; delete process.env.GSC_SERVICE_ACCOUNT_JSON; delete process.env.GSC_CLIENT_EMAIL; delete process.env.GSC_PRIVATE_KEY;
  delete process.env.PLAUSIBLE_API_KEY; delete process.env.PLAUSIBLE_SITE_ID; delete process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN;
  const g = integ.gscStatus(), a = integ.analyticsStatus();
  assert.equal(g.connected, false); assert.ok(g.missing.length >= 2);
  assert.equal(a.connected, false); assert.match(a.missing.join(' '), /PLAUSIBLE_API_KEY/);
});
test('integrations: Search Console signs a service-account JWT and queries with it (transport mocked)', async () => {
  const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
  process.env.GSC_SITE_URL = 'sc-domain:example.com';
  process.env.GSC_SERVICE_ACCOUNT_JSON = JSON.stringify({ client_email: 'svc@proj.iam.gserviceaccount.com', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }) });
  assert.equal(integ.gscStatus().connected, true);
  const calls = [];
  const f = async (url, init) => {
    calls.push({ url: String(url), init });
    if (String(url).startsWith('https://oauth2.googleapis.com/token')) {
      const assertion = new URLSearchParams(init.body).get('assertion');
      const [h, c, s] = assertion.split('.');
      assert.equal(crypto.verify('RSA-SHA256', Buffer.from(h + '.' + c), publicKey, Buffer.from(s, 'base64url')), true, 'the JWT is signed with the service account key');
      assert.equal(JSON.parse(Buffer.from(c, 'base64url').toString()).scope, 'https://www.googleapis.com/auth/webmasters.readonly', 'read-only scope');
      return Response.json({ access_token: 'tok123', expires_in: 3600 });
    }
    return Response.json({ rows: [{ keys: ['react tabs'], clicks: 12, impressions: 340, ctr: 0.035, position: 8.2 }] });
  };
  const rows = await integ.gscQuery({ startDate: '2026-11-01', endDate: '2026-11-28', dimensions: ['query'], rowLimit: 5 }, f);
  assert.equal(rows[0].clicks, 12);
  const q = calls.at(-1);
  assert.match(q.url, /webmasters\/v3\/sites\/sc-domain%3Aexample\.com\/searchAnalytics\/query$/);
  assert.equal(q.init.headers.authorization, 'Bearer tok123');
  assert.deepEqual(JSON.parse(q.init.body), { startDate: '2026-11-01', endDate: '2026-11-28', dimensions: ['query'], rowLimit: 5 });
  const failing = async (url) => (String(url).includes('oauth2') ? Response.json({ access_token: 't', expires_in: 3600 }) : new Response('{}', { status: 403 }));
  await assert.rejects(integ.gscQuery({ startDate: 'a', endDate: 'b', dimensions: [] }, failing), /returned 403/);
});
test('integrations: Plausible is queried server side with a bearer key and the chosen dates', async () => {
  process.env.PLAUSIBLE_API_KEY = 'pk_test'; process.env.PLAUSIBLE_SITE_ID = 'example.com'; process.env.PLAUSIBLE_HOST = 'https://stats.example.org/';
  let seen;
  const f = async (url, init) => { seen = { url: String(url), init }; return Response.json({ results: [{ metrics: [10, 12, 30], dimensions: [] }] }); };
  const r = await integ.plausibleQuery({ metrics: ['visitors', 'visits', 'pageviews'], range: ['2026-11-01', '2026-11-28'] }, f);
  assert.equal(r.results[0].metrics[2], 30);
  assert.equal(seen.url, 'https://stats.example.org/api/v2/query');
  assert.equal(seen.init.headers.authorization, 'Bearer pk_test');
  const body = JSON.parse(seen.init.body);
  assert.equal(body.site_id, 'example.com'); assert.deepEqual(body.date_range, ['2026-11-01', '2026-11-28']);
  delete process.env.PLAUSIBLE_API_KEY;
  await assert.rejects(integ.plausibleQuery({ metrics: ['visitors'], range: '7d' }, f), /not configured/);
});
test('integrations: date ranges end two days ago (Search Console lags) and fall back to 28 days', () => {
  const d = integ.rangeDates('7d', new Date('2026-11-29T12:00:00Z'));
  assert.equal(d.endDate, '2026-11-27'); assert.equal(d.startDate, '2026-11-21'); assert.equal(d.days, 7);
  assert.equal(integ.rangeDates('nonsense', new Date('2026-11-29T12:00:00Z')).days, 28);
  assert.equal(integ.rangeDates('90d').days, 90);
});

// ---------- integrations saved in the admin ----------
const secrets = await import(lib('secrets.ts'));
test('secrets: sealed values round-trip, are not readable on disk, and fail if changed or sealed under another secret', () => {
  const s = secrets.seal({ PLAUSIBLE_API_KEY: 'pk_live_abc' });
  assert.ok(!s.includes('pk_live_abc'));
  assert.deepEqual(secrets.open(s), { PLAUSIBLE_API_KEY: 'pk_live_abc' });
  assert.equal(secrets.open(s.slice(0, -2) + 'AA'), null, 'a changed value is refused');
  assert.equal(secrets.open('garbage'), null);
  process.env.ADMIN_SESSION_SECRET = 'x'.repeat(48);
  assert.equal(secrets.open(s), null, 'another secret cannot read it');
});
test('integrations: values saved in the admin win over the environment, are encrypted in the file, and can be removed', async () => {
  fs.rmSync(path.join(tmp, 'integrations.json'), { force: true });
  process.env.PLAUSIBLE_API_KEY = 'from-env'; process.env.PLAUSIBLE_SITE_ID = 'env.example';
  assert.equal(integ.val('PLAUSIBLE_API_KEY'), 'from-env'); assert.equal(integ.source('PLAUSIBLE_API_KEY'), 'server');
  await store.saveIntegrationValues({ PLAUSIBLE_API_KEY: 'from-admin-123' });
  assert.equal(integ.val('PLAUSIBLE_API_KEY'), 'from-admin-123'); assert.equal(integ.source('PLAUSIBLE_API_KEY'), 'admin');
  assert.equal(integ.val('PLAUSIBLE_SITE_ID'), 'env.example', 'unsaved fields still come from the environment');
  const raw = fs.readFileSync(path.join(tmp, 'integrations.json'), 'utf8');
  assert.ok(!raw.includes('from-admin-123'), 'the key is not on disk in clear text');
  const state = JSON.stringify(integ.integrationState('plausible'));
  assert.ok(!state.includes('from-admin-123') && !state.includes('from-env'), 'secrets never appear in what the browser receives');
  await store.saveIntegrationValues({ PLAUSIBLE_API_KEY: '' });
  assert.equal(integ.val('PLAUSIBLE_API_KEY'), 'from-env', 'removing the saved value falls back to the environment');
  delete process.env.PLAUSIBLE_API_KEY; delete process.env.PLAUSIBLE_SITE_ID;
});
test('integrations: a Plausible host must be a public https address', () => {
  assert.equal(integ.safeHost('https://stats.example.org/path'), 'https://stats.example.org');
  for (const bad of ['http://stats.example.org', 'https://localhost', 'https://127.0.0.1', 'https://169.254.169.254', 'https://10.0.0.5', 'https://[::1]', 'https://user:pw@stats.example.org', 'https://intranet', 'https://box.internal', 'ftp://x.example.org', 'nonsense'])
    assert.equal(integ.safeHost(bad), null, bad);
});
test('integrations: testing Plausible explains each way it can fail, and a good key reports the visitors', async () => {
  const cfg = (o) => (n) => o[n];
  const good = { PLAUSIBLE_API_KEY: 'k', PLAUSIBLE_SITE_ID: 'nexxbuild.org' };
  const reply = (status, body) => async () => new Response(JSON.stringify(body), { status });
  assert.match((await integ.testPlausible(cfg({ PLAUSIBLE_SITE_ID: 'a.com' }))).message, /Enter the Stats API key/);
  const ok = await integ.testPlausible(cfg(good), reply(200, { results: [{ metrics: [7], dimensions: [] }] }));
  assert.equal(ok.ok, true); assert.match(ok.message, /7 visitors/);
  assert.equal((await integ.testPlausible(cfg(good), reply(200, { results: [{ metrics: [0] }] }))).hint !== undefined, true);
  assert.match((await integ.testPlausible(cfg(good), reply(401, {}))).message, /did not accept the API key/);
  const bad = await integ.testPlausible(cfg(good), reply(400, { error: 'Invalid site' }));
  assert.match(bad.message, /Invalid site/); assert.match(bad.hint, /spelled exactly/);
  assert.match((await integ.testPlausible(cfg({ ...good, PLAUSIBLE_HOST: 'http://10.0.0.1' }))).message, /public address/);
  assert.match((await integ.testPlausible(cfg(good), async () => { throw new Error('down'); })).message, /Could not reach/);
});
test('integrations: testing Search Console points to the exact step that is missing', async () => {
  const { privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
  const json = JSON.stringify({ type: 'service_account', client_email: 'svc@p.iam.gserviceaccount.com', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }) });
  const cfg = { GSC_SERVICE_ACCOUNT_JSON: json, GSC_SITE_URL: 'sc-domain:nexxbuild.org' };
  const c = (o) => (n) => o[n];
  const api = (status, body) => async (url) => (String(url).includes('oauth2') ? Response.json({ access_token: 't', expires_in: 3600 }) : new Response(JSON.stringify(body), { status }));
  assert.match((await integ.testGsc(c({ GSC_SITE_URL: 'x' }))).message, /service-account key/);
  assert.match((await integ.testGsc(c({ GSC_SERVICE_ACCOUNT_JSON: json }))).message, /property/);
  const ok = await integ.testGsc(c(cfg), api(200, { rows: [{ keys: ['2026-11-20'], clicks: 1 }] }));
  assert.equal(ok.ok, true);
  const noUser = await integ.testGsc(c(cfg), api(403, { error: { message: 'User does not have sufficient permission for site' } }));
  assert.match(noUser.message, /not a user of that property/); assert.match(noUser.hint, /svc@p\.iam\.gserviceaccount\.com/);
  assert.match((await integ.testGsc(c(cfg), api(403, { error: { message: 'Google Search Console API has not been used in project 1 before or it is disabled' } }))).message, /switched off/);
  assert.match((await integ.testGsc(c(cfg), api(404, {}))).message, /does not know that property/);
  const refused = await integ.testGsc(c(cfg), async () => new Response(JSON.stringify({ error: 'invalid_grant', error_description: 'Invalid JWT Signature.' }), { status: 400 }));
  assert.match(refused.message, /did not accept this service account/);
  assert.match((await integ.testGsc(c({ ...cfg, GSC_SERVICE_ACCOUNT_JSON: JSON.stringify({ client_email: 'a@b.c', private_key: 'not a key' }) }), api(200, {}))).message, /private key/);
});

// ---------- http helpers ----------
test('http: same-origin check refuses missing or foreign origins', () => {
  const mk = (origin, host = 'site.test') => new Request('http://site.test/x', { method: 'POST', headers: { ...(origin ? { origin } : {}), host } });
  assert.equal(http.sameOrigin(mk('http://site.test')), true);
  assert.equal(http.sameOrigin(mk('https://evil.test')), false);
  assert.equal(http.sameOrigin(mk(undefined)), false, 'a request with no Origin (a script) is refused');
  assert.equal(http.sameOrigin(mk('not a url')), false);
});
test('http: client address comes from the proxy, never from the caller-controlled start of the forwarded list', () => {
  assert.equal(http.clientIp(new Request('http://x/', { headers: { 'x-forwarded-for': '9.9.9.9, 10.0.0.1' } })), '10.0.0.1');
  assert.equal(http.clientIp(new Request('http://x/')), 'unknown');
});
test('http: JSON bodies are size-limited and must be objects', async () => {
  const post = (body, extra = {}) => new Request('http://x/', { method: 'POST', body, headers: extra });
  assert.deepEqual(await http.readJson(post('{"a":1}')), { a: 1 });
  assert.equal(await http.readJson(post('[1,2]')), null);
  assert.equal(await http.readJson(post('not json')), null);
  assert.equal(await http.readJson(post('{"a":"' + 'x'.repeat(5000) + '"}'), 100), null);
});

// ---------- e-mail: never pretends ----------
test('email: reports honestly what is configured and returns false when nothing was sent', async () => {
  for (const k of ['RESEND_API_KEY', 'CONTACT_FROM_EMAIL', 'OTP_FROM_EMAIL', 'CONTACT_TO_EMAIL']) delete process.env[k];
  assert.equal(email.mailStatus().configured, false);
  assert.equal(await email.sendContactNotification({ name: 'a', email: 'a@b.co', subject: 's', message: 'm' }), false);
  process.env.NODE_ENV = 'production';
  assert.equal(await email.sendSignInCode('a@b.co', '123456'), false, 'no provider in production: nothing is sent, and nothing is printed');
  process.env.RESEND_API_KEY = 're_x'; process.env.CONTACT_FROM_EMAIL = 'c@b.co';
  assert.equal(email.mailStatus().configured, true);
  assert.equal(email.mailStatus().contactNotifications, false, 'no recipient yet');
});
test('email: with a provider it posts to Resend, and a refusal is reported as not sent', async () => {
  process.env.RESEND_API_KEY = 're_x'; process.env.CONTACT_FROM_EMAIL = 'c@b.co'; process.env.CONTACT_TO_EMAIL = 'me@b.co';
  const real = globalThis.fetch; let body, auth;
  try {
    globalThis.fetch = async (url, init) => { assert.equal(url, 'https://api.resend.com/emails'); body = JSON.parse(init.body); auth = init.headers.authorization; return new Response('{}', { status: 200 }); };
    assert.equal(await email.sendContactNotification({ name: 'Ada', email: 'ada@x.co', subject: 'Hi', message: 'Body here' }), true);
    assert.equal(auth, 'Bearer re_x'); assert.equal(body.to[0], 'me@b.co'); assert.equal(body.reply_to, 'ada@x.co');
    globalThis.fetch = async () => new Response('{}', { status: 422 });
    assert.equal(await email.sendContactNotification({ name: 'Ada', email: 'ada@x.co', subject: 'Hi', message: 'Body here' }), false);
    globalThis.fetch = async () => { throw new Error('network down'); };
    assert.equal(await email.sendContactNotification({ name: 'Ada', email: 'ada@x.co', subject: 'Hi', message: 'Body here' }), false);
  } finally { globalThis.fetch = real; }
});

test('clientIp: the proxy-set X-Real-IP wins, and only the LAST X-Forwarded-For entry is trusted (the first is forgeable)', async () => {
  const { clientIp } = await import(new URL('../../apps/hub/src/lib/http.ts', import.meta.url).href);
  const req = (h) => new Request('http://x.test/', { headers: h });
  assert.equal(clientIp(req({ 'x-real-ip': '198.51.100.7', 'x-forwarded-for': '6.6.6.6, 198.51.100.7' })), '198.51.100.7');
  assert.equal(clientIp(req({ 'x-forwarded-for': '6.6.6.6, 203.0.113.9' })), '203.0.113.9', 'a forged first entry is ignored');
  assert.equal(clientIp(req({ 'x-forwarded-for': '203.0.113.9' })), '203.0.113.9');
  assert.equal(clientIp(req({})), 'unknown');
});
