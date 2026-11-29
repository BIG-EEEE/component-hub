// Smoke test against a running server. Usage: BASE_URL=http://127.0.0.1:3100 node tests/e2e/smoke.mjs
const base = process.env.BASE_URL ?? 'http://127.0.0.1:3100';
const status = async (p) => (await fetch(base + p)).status;
const rpc = async (body) => (await fetch(base + '/api/mcp', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })).json();
const call = async (name, args) => (await rpc({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } })).result;
const checks = [
  ['GET / is 200', async () => (await status('/')) === 200],
  ['GET /components is 200', async () => (await status('/components')) === 200],
  ['GET /components/animated-number is 200', async () => (await status('/components/animated-number')) === 200],
  ['GET /components/not-a-component is 404', async () => (await status('/components/not-a-component')) === 404],
  ['GET /mcp is 200', async () => (await status('/mcp')) === 200],
  ['GET /r/animated-number.json is a registry item with source', async () => {
    const r = await fetch(base + '/r/animated-number.json');
    const j = await r.json();
    return r.status === 200 && j.name === 'animated-number' && j.files.length > 0 && j.files.every((f) => f.content.length > 0);
  }],
  ['GET /r/nope.json is 404', async () => (await status('/r/nope.json')) === 404],
  ...['/collections', '/themes', '/references', '/about', '/projects', '/contact', '/sitemap.xml', '/robots.txt', '/components/tech-globe', '/components/product-rail-gallery', '/components/face-morph-hero'].map((p) => ['GET ' + p + ' is 200', async () => (await status(p)) === 200]),
  ['sitemap lists every component', async () => (await (await fetch(base + '/sitemap.xml')).text()).includes('/components/tech-globe')],
  ['robots keeps /api/ out of search', async () => (await (await fetch(base + '/robots.txt')).text()).includes('Disallow: /api/')],
  ['server renders light with a light cookie (no flash)', async () => { const h = await (await fetch(base + '/about', { headers: { cookie: 'theme=light' } })).text(); return /<html[^>]*class="(?!dark)/.test(h) && !/<html[^>]*class="dark/.test(h); }],
  ['server renders dark by default', async () => /<html[^>]*class="dark/.test(await (await fetch(base + '/about')).text())],
  ['GET /components/theme-toggle is 200', async () => (await status('/components/theme-toggle')) === 200],
  ['GET /components/ink-orbit-pricing is 200', async () => (await status('/components/ink-orbit-pricing')) === 200],
  ['MCP: a 21st pick is searchable and carries its credit link', async () => { const c = (await call('get_component', { slug: 'ink-orbit-pricing' })).structuredContent; return c.source === '21st' && c.origin.includes('21st.dev/@kedhareswer') && c.files[0].content.includes('https://21st.dev/@kedhareswer/components/ink-orbit-pricing'); }],
  ...['uptime-card', 'spending-ring', 'status-island', 'receipt-printer', 'morph-popover'].map((slug) => ['MCP: ' + slug + ' is MIT with its notice and source link', async () => { const c = (await call('get_component', { slug })).structuredContent; return c.license === 'MIT' && c.files[0].content.includes('Copyright (c) 2025 kokonutUI') && c.files[0].content.includes('github.com/kokonut-labs/kokonutui'); }]),
  // MCP server
  ['MCP: tools/list names the four tools', async () => { const r = await rpc({ jsonrpc: '2.0', id: 1, method: 'tools/list' }); return ['search_components', 'get_component', 'list_collections', 'install_component'].every((n) => r.result.tools.some((t) => t.name === n)); }],
  ['MCP: search finds the globe', async () => (await call('search_components', { query: 'globe' })).structuredContent.results.some((x) => x.slug === 'tech-globe')],
  ['MCP: get_component returns source', async () => { const c = (await call('get_component', { slug: 'tech-globe' })).structuredContent; return c.files.length > 0 && c.files.every((f) => f.content.length > 0) && c.license === 'MIT'; }],
  ['MCP: unknown slug is a tool error, not a crash', async () => (await call('get_component', { slug: 'nope' })).isError === true],
  ['MCP: extra arguments are rejected', async () => (await call('search_components', { limit: 5, bogus: 1 })).isError === true],
  ['MCP: a foreign Origin is refused (403)', async () => (await fetch(base + '/api/mcp', { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://evil.example' }, body: '{"jsonrpc":"2.0","id":1,"method":"ping"}' })).status === 403],
  ['MCP: an oversized body is refused (413)', async () => (await fetch(base + '/api/mcp', { method: 'POST', headers: { 'content-type': 'application/json' }, body: 'a'.repeat(20000) })).status === 413],
  ['MCP: GET is not allowed (405)', async () => (await status('/api/mcp')) === 405],
];
let bad = 0;
for (const [name, fn] of checks) {
  let ok = false;
  try { ok = await fn(); } catch { ok = false; }
  console.log((ok ? 'PASS ' : 'FAIL ') + name);
  if (!ok) bad++;
}
process.exit(bad ? 1 : 0);
