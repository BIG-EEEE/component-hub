// Runs every check and prints one table. Usage: node scripts/verify.mjs [--fast]   (--fast skips the production build)
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const root = path.resolve(import.meta.dirname, '..');
const fast = process.argv.includes('--fast');
const rows = [];
const run = (name, fn) => {
  const t = Date.now();
  try { const note = fn() || ''; rows.push([name, 'PASS', note, Date.now() - t]); }
  catch (e) { rows.push([name, 'FAIL', String(e.message || e).split('\n')[0].slice(0, 90), Date.now() - t]); }
};
const sh = (cmd, cwd = root) => execSync(cmd, { cwd, stdio: 'pipe', encoding: 'utf8' });
const read = (...p) => JSON.parse(fs.readFileSync(path.join(root, ...p), 'utf8'));

// the catalog the app ships, read from the generated module
const gen = fs.readFileSync(path.join(root, 'packages/registry/src/catalog.generated.ts'), 'utf8');
const catalog = JSON.parse(gen.slice(gen.indexOf('= [') + 2, gen.lastIndexOf('];') + 1));
const Ajv = require('ajv');
const ajv = new Ajv({ allErrors: true, strict: false, validateFormats: false });
const validate = ajv.compile(read('packages/contracts/schemas/catalog-item.schema.json'));

run('contracts: valid fixture passes', () => { if (!validate(read('packages/contracts/fixtures/catalog-item.valid.json'))) throw new Error('valid fixture rejected'); });
run('contracts: invalid fixture is rejected', () => { if (validate(read('packages/contracts/fixtures/catalog-item.invalid-no-license.json'))) throw new Error('fixture without licence was accepted'); });
run('catalog: every item matches the contract', () => {
  const bad = catalog.filter((c) => !validate(c)).map((c) => c.slug);
  if (bad.length) throw new Error('invalid: ' + bad.join(', '));
  return catalog.length + ' items';
});
run('catalog: unique slugs', () => { const s = new Set(catalog.map((c) => c.slug)); if (s.size !== catalog.length) throw new Error('duplicate slug'); });
run('catalog: every item has source files, a preview and its licence', () => {
  const miss = [];
  for (const c of catalog) {
    const base = 'packages/registry/src/' + c.source;
    for (const f of c.files) if (!fs.existsSync(path.join(root, base, f.path))) miss.push(c.slug + ':' + f.path);
    if (!fs.existsSync(path.join(root, base, 'components/registry/previews/items', c.slug + '.tsx'))) miss.push(c.slug + ':preview');
    if (!fs.existsSync(path.join(root, base, 'LICENSE'))) miss.push(c.source + ':LICENSE');
  }
  if (miss.length) throw new Error(miss.slice(0, 3).join('; '));
});
run('catalog: previews map covers the catalog', () => {
  const p = fs.readFileSync(path.join(root, 'packages/registry/src/previews.generated.ts'), 'utf8');
  const miss = catalog.filter((c) => !p.includes("'" + c.slug + "'"));
  if (miss.length) throw new Error('no preview entry: ' + miss.map((m) => m.slug).join(', '));
});
run('design: no shadows in the shell', () => {
  const hits = [];
  const walk = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else if (/\.(tsx?|css)$/.test(e.name)) {
        fs.readFileSync(p, 'utf8').split('\n').forEach((l, i) => {
          if (/shadow-(sm|md|lg|xl|2xl)|box-shadow:/.test(l) && !/none|inset/.test(l)) hits.push(e.name + ':' + (i + 1));
        });
      }
    }
  };
  ['apps/hub/src', 'packages/design-system'].forEach((d) => walk(path.join(root, d)));
  if (hits.length) throw new Error('shadow found at ' + hits.slice(0, 3).join(', '));
});
run('app: typecheck', () => { sh('npm run typecheck'); });
if (!fast) run('app: production build', () => { sh('npm run build'); return 'next build'; });

const w = [Math.max(...rows.map((r) => r[0].length)), 5, Math.max(...rows.map((r) => r[2].length), 4), 7];
const line = (a) => a.map((x, i) => String(x).padEnd(w[i])).join('  ');
console.log('\n' + line(['Check', 'State', 'Note', 'ms']) + '\n' + line(w.map((n) => '-'.repeat(n))));
rows.forEach((r) => console.log(line(r)));
const failed = rows.filter((r) => r[1] === 'FAIL').length;
console.log('\n' + (failed ? failed + ' check(s) failed' : 'All ' + rows.length + ' checks passed') + (fast ? ' (build skipped)' : ''));
process.exit(failed ? 1 : 0);
