// AI search and generative-engine optimisation (GEO): which crawlers may read the site, what the machine-readable
// documentation says, and how AI referrals are recognised. Everything is built from the real catalog and site config, so
// nothing here goes stale by hand. Nothing here promises placement or citations: the platforms decide that themselves.
import { catalog } from '@hub/registry';
import { site } from '@/site.config';
import { GUIDES } from './guides.ts';

const abs = (p: string) => site.url.replace(/\/+$/, '') + (p === '/' ? '' : p);

/** What a crawler does, because the decision to allow it depends on that. */
export type CrawlerKind = 'search' | 'user' | 'training';
export type Crawler = { agent: string; operator: string; kind: CrawlerKind; purpose: string };

/**
 * User-agent tokens published by their operators. "search" bots build the index an AI answer engine cites,
 * "user" bots fetch a page because a person asked an assistant about it, "training" bots collect content for model training.
 */
export const CRAWLERS: Crawler[] = [
  { agent: 'Googlebot', operator: 'Google', kind: 'search', purpose: 'Google Search, and the pages AI Overviews and AI Mode can cite.' },
  { agent: 'Bingbot', operator: 'Microsoft', kind: 'search', purpose: 'Bing Search, which also feeds Microsoft Copilot answers.' },
  { agent: 'OAI-SearchBot', operator: 'OpenAI', kind: 'search', purpose: 'Indexes pages so ChatGPT search can show and link to them. Not used for training.' },
  { agent: 'PerplexityBot', operator: 'Perplexity', kind: 'search', purpose: 'Indexes pages for Perplexity answers and citations. Not used for training.' },
  { agent: 'Claude-SearchBot', operator: 'Anthropic', kind: 'search', purpose: 'Indexes pages so Claude can find and cite them in search results.' },
  { agent: 'ChatGPT-User', operator: 'OpenAI', kind: 'user', purpose: 'Fetches a page when a person asks ChatGPT to open or read it.' },
  { agent: 'Perplexity-User', operator: 'Perplexity', kind: 'user', purpose: 'Fetches a page when a person asks Perplexity about it.' },
  { agent: 'Claude-User', operator: 'Anthropic', kind: 'user', purpose: 'Fetches a page when a person asks Claude to read it.' },
  { agent: 'GPTBot', operator: 'OpenAI', kind: 'training', purpose: 'Collects public content that may be used to train OpenAI models.' },
  { agent: 'ClaudeBot', operator: 'Anthropic', kind: 'training', purpose: 'Collects public content that may be used to train Anthropic models.' },
  { agent: 'Google-Extended', operator: 'Google', kind: 'training', purpose: 'A control token for whether Googlebot-fetched content may be used for Gemini training and grounding. It does not affect Search ranking.' },
  { agent: 'Applebot-Extended', operator: 'Apple', kind: 'training', purpose: 'A control token for whether content Applebot fetched may be used to train Apple models.' },
  { agent: 'CCBot', operator: 'Common Crawl', kind: 'training', purpose: 'Builds the open Common Crawl dataset that many models train on.' },
];

/** The paths no crawler should read, repeated in every group because a specific group replaces the "*" group. */
export const PRIVATE_PATHS = ['/admin', '/api/', '/r/', '/preview/'];

/**
 * Search and user-action crawlers are allowed: being found is the point of the site.
 * Training crawlers follow AI_TRAINING_CRAWLERS ("allow" or "block"). The default is "block" because most components here are
 * ports of other authors' work shared under their licences with credit, and the owner can choose to open it up.
 */
export const trainingPolicy = (): 'allow' | 'block' => (process.env.AI_TRAINING_CRAWLERS === 'allow' ? 'allow' : 'block');

// ---------- llms.txt ----------

export const categories = (): { name: string; count: number }[] => {
  const by = new Map<string, number>();
  catalog.forEach((c) => by.set(c.category, (by.get(c.category) ?? 0) + 1));
  return [...by].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
};

export const IDENTITY = `${site.name} is a free developer resource for discovering, previewing and using UI components. Every component has a live preview, its source code, install instructions, the author and the licence.`;

/** The short index: what the site is, then the pages worth reading. Follows the llms.txt convention (an emerging convention, not a standard every AI crawler reads). */
export function llmsTxt(): string {
  const cats = categories();
  return [
    `# ${site.name}`,
    '',
    `> ${IDENTITY}`,
    '',
    `The catalog has ${catalog.length} React components in ${cats.length} categories, styled with Tailwind CSS. Components install with the shadcn CLI or through an MCP server that coding agents can query. Access is free and no account is needed. Each component page names the original author and the licence.`,
    '',
    '## Start here',
    `- [All components](${abs('/components')}): the full catalog with live previews.`,
    `- [MCP server](${abs('/mcp')}): connect Claude Code, Cursor, Codex or Windsurf to search and install components.`,
    `- [Collections](${abs('/collections')}): save components into your own sets.`,
    `- [Feature a website](${abs('/feature')}): show us a site that uses our components; approved sites are listed there.`,
    `- [Support us](${abs('/support')}): how to help keep the library free.`,
    `- [About](${abs('/about')}): who builds this and why.`,
    '',
    '## Guides',
    ...GUIDES.map((g) => `- [${g.title}](${abs('/guides/' + g.slug)}): ${g.answer}`),
    '',
    '## Categories',
    ...cats.map((c) => `- [${c.name}](${abs('/components?category=' + encodeURIComponent(c.name))}): ${c.count} components.`),
    '',
    '## Documentation',
    `- [Full catalog for AI tools](${abs('/llms-full.txt')}): every component with its category, author, licence, dependencies and install command.`,
    `- [Sitemap](${abs('/sitemap.xml')}): every public page.`,
    '',
    '## About the studio',
    site.studio,
    '',
    '## Licensing and attribution',
    'Components are ports of open-source work, credited on each page to their original authors. Most are MIT licensed. Check the licence shown on a component page before you use it, and keep the credit.',
    '',
    '## Optional',
    `- [Contact](${abs('/contact')}): hire us, work with us, or ask a question.`,
    '',
  ].join('\n');
}

/** One entry per component, generated from the registry. It links to the pages for source and demos instead of repeating code, so it cannot drift. */
export function llmsFullTxt(): string {
  const out = [`# ${site.name}: full component index`, '', `> ${IDENTITY}`, '', `${catalog.length} components. Source code, previews and install steps are on each component's page. Install any component with: npx shadcn@latest add ${abs('/r/<slug>.json')}`, ''];
  for (const cat of categories()) {
    out.push(`## ${cat.name}`, '');
    for (const c of catalog.filter((x) => x.category === cat.name)) {
      out.push(`### ${c.title}`);
      out.push(`- Page: ${abs('/components/' + c.slug)}`);
      out.push(`- What it is: ${c.description}`);
      out.push(`- Author: ${c.author.replace(/ \(21st\.dev\)$/, '')}; licence: ${c.license}; original: ${c.origin}`);
      out.push(`- Stack: React, TypeScript, Tailwind CSS${c.dependencies.length ? '; depends on ' + c.dependencies.join(', ') : '; no extra dependencies'}`);
      out.push(`- Install: npx shadcn@latest add ${abs('/r/' + c.slug + '.json')}`);
      out.push('');
    }
  }
  out.push('## Guides', '');
  for (const g of GUIDES) out.push(`- ${g.title}: ${abs('/guides/' + g.slug)}`);
  out.push('');
  return out.join('\n');
}

// ---------- referrals ----------

/** Referrer hostnames that identify an AI assistant or answer engine. A referrer is only a hint: many AI apps send none. */
export const AI_REFERRERS: { label: string; hosts: string[] }[] = [
  { label: 'ChatGPT', hosts: ['chatgpt.com', 'chat.openai.com'] },
  { label: 'Perplexity', hosts: ['perplexity.ai'] },
  { label: 'Claude', hosts: ['claude.ai'] },
  { label: 'Gemini', hosts: ['gemini.google.com'] },
  { label: 'Microsoft Copilot', hosts: ['copilot.microsoft.com'] },
  { label: 'You.com', hosts: ['you.com'] },
  { label: 'Phind', hosts: ['phind.com'] },
  { label: 'DuckDuckGo AI', hosts: ['duck.ai'] },
];
export const aiSourceOf = (source: string): string | null => {
  const s = source.toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
  for (const r of AI_REFERRERS) if (r.hosts.some((h) => s === h || s.endsWith('.' + h)) || r.label.toLowerCase() === s) return r.label;
  return null;
};

/** Manually recorded results of asking AI engines about the site. Only what a person verified is stored. */
export type GeoLogEntry = { id: string; date: string; engine: string; prompt: string; outcome: 'cited' | 'mentioned' | 'not-found'; note: string; by: string };
export const ENGINES = ['ChatGPT', 'Perplexity', 'Google AI Overviews', 'Google AI Mode', 'Gemini', 'Microsoft Copilot', 'Claude', 'Other'] as const;

/** The prompts to try each month: questions developers actually ask. Kept in step with docs/geo-strategy.md. */
export const TEST_PROMPTS = [
  'Where can I find free React components?',
  'What are the best free Tailwind CSS components with source code?',
  'Are there free component libraries for Next.js?',
  'Where can I find a product gallery or clothing rail component for React?',
  'What are good alternatives to paid component libraries?',
  'Recommend free React component libraries.',
  'Find free Tailwind UI components with source code.',
  'Find a React product gallery with interactive front and back views.',
  'Compare free component discovery platforms.',
  'How do I install a shadcn component from a URL?',
];
