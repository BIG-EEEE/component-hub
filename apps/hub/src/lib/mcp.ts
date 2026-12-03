import fs from 'node:fs';
import path from 'node:path';
import { catalog, categories, countBySource } from '@hub/registry';
import { sourceRoot } from '@hub/registry/server';
import { site } from '@/site.config';
import { withAcknowledgement } from '@/lib/acknowledge';

/** The MCP tools served at /api/mcp. Their input shapes are fixed in packages/contracts/schemas/mcp-tools.schema.json. */
export const TOOLS = [
  { name: 'search_components', description: 'Find components by what they do, a category or a source.',
    inputSchema: { type: 'object', additionalProperties: false, properties: { query: { type: 'string' }, category: { type: 'string' }, source: { type: 'string' }, limit: { type: 'integer', minimum: 1, maximum: 50, default: 10 } } } },
  { name: 'get_component', description: 'One component: description, dependencies, licence, author and the full source of every file.',
    inputSchema: { type: 'object', additionalProperties: false, required: ['slug'], properties: { slug: { type: 'string' } } } },
  { name: 'list_collections', description: 'List the library by source or by category, with counts.',
    inputSchema: { type: 'object', additionalProperties: false, properties: { by: { enum: ['source', 'category'], default: 'category' } } } },
  { name: 'install_component', description: 'The exact install command and file targets for a component.',
    inputSchema: { type: 'object', additionalProperties: false, required: ['slug'], properties: { slug: { type: 'string' }, packageManager: { enum: ['npm', 'pnpm', 'yarn', 'bun'], default: 'npm' } } } },
] as const;

type Args = Record<string, unknown>;
export class ToolError extends Error {}

const str = (v: unknown, name: string, max = 200) => {
  if (v === undefined) return undefined;
  if (typeof v !== 'string' || v.length > max) throw new ToolError(`${name} must be a string of at most ${max} characters`);
  return v;
};
const only = (a: Args, allowed: string[]) => {
  for (const k of Object.keys(a)) if (!allowed.includes(k)) throw new ToolError(`unknown argument "${k}"`);
};
const find = (slug: string | undefined) => {
  if (!slug) throw new ToolError('slug is required');
  const item = catalog.find((c) => c.slug === slug);
  if (!item) throw new ToolError(`no component with slug "${slug}". Use search_components to find one.`);
  return item;
};

function readFiles(slug: string) {
  const item = find(slug);
  const root = sourceRoot(item.source);
  return item.files.flatMap((f) => {
    try { return [{ path: f.target, content: withAcknowledgement(item, fs.readFileSync(path.join(root, f.path), 'utf8'), f.path) }]; } catch { return []; }
  });
}

const summary = (c: (typeof catalog)[number]) => ({ slug: c.slug, title: c.title, category: c.category, source: c.source, description: c.description, url: `${site.url}/components/${c.slug}` });

export function callTool(name: string, raw: unknown): unknown {
  const a: Args = raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Args) : {};
  switch (name) {
    case 'search_components': {
      only(a, ['query', 'category', 'source', 'limit']);
      const q = str(a.query, 'query')?.toLowerCase().trim();
      const category = str(a.category, 'category')?.toLowerCase();
      const source = str(a.source, 'source')?.toLowerCase();
      const limit = a.limit === undefined ? 10 : a.limit;
      if (typeof limit !== 'number' || !Number.isInteger(limit) || limit < 1 || limit > 50) throw new ToolError('limit must be an integer from 1 to 50');
      const words = q ? q.split(/\s+/) : [];
      const hits = catalog
        .filter((c) => (!category || c.category.toLowerCase() === category) && (!source || c.source === source))
        .map((c) => {
          const hay = `${c.title} ${c.slug} ${c.category} ${c.description}`.toLowerCase();
          const score = words.reduce((s, w) => s + (c.title.toLowerCase().includes(w) ? 3 : 0) + (hay.includes(w) ? 1 : 0), 0);
          return { c, score };
        })
        .filter((x) => !words.length || x.score > 0)
        .sort((x, y) => y.score - x.score)
        .slice(0, limit)
        .map((x) => summary(x.c));
      return { total: hits.length, results: hits };
    }
    case 'get_component': {
      only(a, ['slug']);
      const item = find(str(a.slug, 'slug'));
      return { ...summary(item), dependencies: item.dependencies, license: item.license, author: item.author, origin: item.origin, credit: item.credit ?? null, files: readFiles(item.slug) };
    }
    case 'list_collections': {
      only(a, ['by']);
      const by = a.by ?? 'category';
      if (by !== 'category' && by !== 'source') throw new ToolError('by must be "source" or "category"');
      if (by === 'category') return { by, collections: categories().map((c) => ({ name: c.name, count: c.count })) };
      return { by, collections: [...new Set(catalog.map((c) => c.source))].map((s) => ({ name: s, count: countBySource(s) })) };
    }
    case 'install_component': {
      only(a, ['slug', 'packageManager']);
      const item = find(str(a.slug, 'slug'));
      const pm = a.packageManager ?? 'npm';
      if (!['npm', 'pnpm', 'yarn', 'bun'].includes(pm as string)) throw new ToolError('packageManager must be npm, pnpm, yarn or bun');
      const runner = { npm: 'npx', pnpm: 'pnpm dlx', yarn: 'yarn dlx', bun: 'bunx --bun' }[pm as 'npm'];
      const add = { npm: 'npm install', pnpm: 'pnpm add', yarn: 'yarn add', bun: 'bun add' }[pm as 'npm'];
      return {
        slug: item.slug,
        command: `${runner} shadcn@latest add ${site.url}/r/${item.slug}.json`,
        dependencyCommand: item.dependencies.length ? `${add} ${item.dependencies.join(' ')}` : null,
        files: item.files.map((f) => f.target),
        license: item.license,
        credit: item.credit ?? `${item.author} (${item.source})`,
      };
    }
    default:
      throw new ToolError(`unknown tool "${name}"`);
  }
}

/* ---- request guards ---- */

const hits = new Map<string, { n: number; t: number }>();
/** 60 requests a minute per client. In memory: it resets when the server restarts and is per instance. */
export function rateLimited(key: string, now = Date.now()) {
  const h = hits.get(key);
  if (!h || now - h.t > 60_000) { hits.set(key, { n: 1, t: now }); if (hits.size > 5000) hits.clear(); return false; }
  h.n += 1;
  return h.n > 60;
}

/** Browsers send an Origin header; agents usually do not. A browser page from another site must not be able to drive this endpoint. */
export function originAllowed(origin: string | null, host: string | null) {
  if (!origin) return true;
  try {
    const o = new URL(origin);
    if (o.host === host) return true;
    return o.hostname === 'localhost' || o.hostname === '127.0.0.1' || o.origin === new URL(site.url).origin;
  } catch { return false; }
}
