// Imports a curated set of Magic UI components (MIT, github.com/magicuidesign/magicui) from its public shadcn registry.
// Source files are copied unchanged except for import paths. Anything that needs something we cannot resolve is skipped
// and reported, never half-imported. A demo file that starts with "// hand-written demo" is kept as it is.
// Run from packages/registry:  node scripts/import-magicui.mjs
import fs from 'node:fs';
import path from 'node:path';

const BASE = 'https://magicui.design';
const OUT = 'src/magicui';

const PICKS = `marquee border-beam shimmer-button animated-beam number-ticker blur-fade dock aurora-text morphing-text hyper-text text-reveal typing-animation magic-card neon-gradient-card shine-border orbiting-circles ripple particles light-rays retro-grid dot-pattern grid-pattern animated-list animated-shiny-text rainbow-button pulsating-button sparkles-text word-rotate globe animated-gradient-text meteors flickering-grid avatar-circles spinning-text animated-circular-progress-bar`.split(/\s+/);

// Local fixes to upstream files. Each one is a bug, not a style choice. Keep this list short and explain every entry.
const PATCHES = {
  // two random squares can share a cell, so the key x-y is not unique and React warns
  'grid-pattern.tsx': [["squares.map(([x, y]) => (", "squares.map(([x, y], i) => ("], ["key={`${x}-${y}`}", "key={`${x}-${y}-${i}`}"]],
};

const get = async (name) => {
  const r = await fetch(`${BASE}/r/${name}.json`);
  if (!r.ok) throw new Error(`${name}: HTTP ${r.status}`);
  return r.json();
};

const toCss = (obj, pad = '') => Object.entries(obj).map(([k, v]) =>
  typeof v === 'string' ? `${pad}${k}: ${v};` : `${pad}${k} {\n${toCss(v, pad + '  ')}\n${pad}}`).join('\n');

const ui = (s) => s.replaceAll('@/lib/utils', '../../lib/utils').replace(/@\/registry\/magicui\/([\w-]+)/g, './$1');
const demo = (s) => s.replaceAll('@/lib/utils', '../../../../lib/utils').replace(/@\/registry\/magicui\/([\w-]+)/g, '../../../ui/$1');
const stray = (s) => [...s.matchAll(/from\s+["'](@\/[^"']+)["']/g)].map((m) => m[1]);

for (const d of ['components/ui', 'components/registry/previews/items', 'lib']) fs.mkdirSync(path.join(OUT, d), { recursive: true });

const items = [];
const skipped = [];
const themeVars = {};
const keyframes = {};
const rootVars = {};
const darkVars = {};
const npmDeps = new Set();

async function importUi(name, seen = new Set()) {
  if (seen.has(name)) return [];
  seen.add(name);
  const item = await get(name);
  const helpers = [];
  for (const dep of item.registryDependencies ?? []) {
    const m = String(dep).match(/^@magicui\/([\w-]+)$/) ?? String(dep).match(/magicui\.design\/r\/([\w-]+)\.json$/);
    if (!m) throw new Error(`needs ${dep}, which is not a Magic UI component`);
    helpers.push(...await importUi(m[1], seen));
  }
  const files = [];
  for (const f of item.files) {
    let content = ui(f.content ?? '');
    for (const [from, to] of PATCHES[path.basename(f.path)] ?? []) content = content.split(from).join(to);
    const bad = stray(content);
    if (bad.length) throw new Error(`imports ${bad.join(', ')}`);
    const base = path.basename(f.path);
    fs.writeFileSync(path.join(OUT, 'components/ui', base), content);
    files.push(base);
  }
  Object.assign(keyframes, item.css ?? {});
  Object.assign(themeVars, item.cssVars?.theme ?? {});
  Object.assign(rootVars, item.cssVars?.light ?? {});
  Object.assign(darkVars, item.cssVars?.dark ?? {});
  (item.dependencies ?? []).forEach((d) => npmDeps.add(d));
  return [...helpers, { name, title: item.title, description: item.description, files, dependencies: item.dependencies ?? [] }];
}

for (const pick of PICKS) {
  try {
    const chain = await importUi(pick);
    const main = chain.find((c) => c.name === pick);
    if (!main) { skipped.push([pick, 'already imported as a helper']); continue; }

    // the upstream example becomes the live preview, unless a hand-written demo is already in place
    const demoPath = path.join(OUT, 'components/registry/previews/items', `${pick}.tsx`);
    const own = fs.existsSync(demoPath) && fs.readFileSync(demoPath, 'utf8').startsWith('// hand-written demo');
    let ex = { dependencies: [] };
    if (!own) {
      ex = await get(`${pick}-demo`);
      const exFile = ex.files[0];
      let code = demo(exFile.content ?? '');
      const bad = stray(code);
      if (bad.length) throw new Error(`demo imports ${bad.join(', ')}`);
      if (/@\/registry\/example\//.test(exFile.content)) throw new Error('demo imports another example');
      const exported = code.match(/export\s+(?:default\s+)?(?:async\s+)?(?:function|const)\s+(\w+)/);
      if (!exported) throw new Error('demo has no exported component');
      if (!/export\s+default/.test(code)) code += `\nexport default ${exported[1]};\n`;
      if (!/^\s*['"]use client['"]/.test(code)) code = `'use client';\n` + code;
      fs.writeFileSync(demoPath, code);
      (ex.dependencies ?? []).forEach((d) => npmDeps.add(d));
    }

    const allFiles = [...new Set(chain.flatMap((c) => c.files))];
    items.push({
      name: pick, title: main.title, description: main.description,
      dependencies: [...new Set(chain.flatMap((c) => c.dependencies).concat(ex.dependencies ?? []))],
      origin: `${BASE}/docs/components/${pick}`,
      files: [...allFiles.map((b) => ({ path: `src/components/ui/${b}`, target: `components/ui/${b}` })), { path: 'src/lib/utils.ts', target: 'lib/utils.ts' }],
    });
  } catch (e) {
    skipped.push([pick, String(e.message).slice(0, 90)]);
  }
}

fs.writeFileSync(path.join(OUT, 'registry.json'), JSON.stringify({ name: 'magicui', items }, null, 2) + '\n');

const css = [
  '/* GENERATED by scripts/import-magicui.mjs from the Magic UI registry (MIT). Animations the imported components need. */',
  Object.keys(themeVars).length ? `@theme inline {\n${Object.entries(themeVars).map(([k, v]) => `  --${k}: ${v};`).join('\n')}\n}` : '',
  toCss(keyframes),
  Object.keys(rootVars).length ? `:root {\n${Object.entries(rootVars).map(([k, v]) => `  --${k}: ${v};`).join('\n')}\n}` : '',
  Object.keys(darkVars).length ? `.dark {\n${Object.entries(darkVars).map(([k, v]) => `  --${k}: ${v};`).join('\n')}\n}` : '',
].filter(Boolean).join('\n\n') + '\n';
fs.writeFileSync(path.join(OUT, 'magicui.generated.css'), css);

console.log(`imported ${items.length} of ${PICKS.length}: ${items.map((i) => i.name).join(' ')}`);
console.log('skipped:', skipped.map(([n, r]) => `${n} (${r})`).join('; ') || 'none');
console.log('npm dependencies seen:', [...npmDeps].join(' '));
