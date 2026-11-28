// Smoke test against a running server. Usage: BASE_URL=http://127.0.0.1:3100 node tests/e2e/smoke.mjs
const base = process.env.BASE_URL ?? 'http://127.0.0.1:3100';
const status = async (p) => (await fetch(base + p)).status;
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
];
let bad = 0;
for (const [name, fn] of checks) {
  let ok = false;
  try { ok = await fn(); } catch { ok = false; }
  console.log((ok ? 'PASS ' : 'FAIL ') + name);
  if (!ok) bad++;
}
process.exit(bad ? 1 : 0);
