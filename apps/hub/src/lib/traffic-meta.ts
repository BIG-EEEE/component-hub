// Names, logos and flags for the traffic the admin shows. Pure helpers, no I/O, safe on the server and in the browser.
// Logos live in /public/logos/sources (brand marks from simple-icons and the Iconify "logos" set, both CC0; the marks belong to their owners and are shown only to identify where a visit came from).
// Flags live in /public/flags (flag-icons, MIT).
import { ISO3_TO_2 } from './country-codes';

export type SourceKind = 'search' | 'ai' | 'social' | 'dev' | 'direct' | 'other';
export type SourceMeta = { label: string; logo: string | null; kind: SourceKind };

/** Plausible's visit:source names, normalised (lower case, letters and digits only), mapped to a logo file in /logos/sources. */
const SOURCES: Record<string, [label: string, logo: string, kind: SourceKind]> = {
  google: ['Google', 'google', 'search'], googleorganic: ['Google', 'google', 'search'], bing: ['Bing', 'bing', 'search'], duckduckgo: ['DuckDuckGo', 'duckduckgo', 'search'], yahoo: ['Yahoo', 'yahoo', 'search'], ecosia: ['Ecosia', 'ecosia', 'search'], brave: ['Brave Search', 'brave', 'search'],
  baidu: ['Baidu', 'baidu', 'search'], yandex: ['Yandex', 'yandex', 'search'], qwant: ['Qwant', 'qwant', 'search'], startpage: ['Startpage', 'startpage', 'search'], kagi: ['Kagi', 'kagi', 'search'], naver: ['Naver', 'naver', 'search'],
  chatgpt: ['ChatGPT', 'chatgpt', 'ai'], openai: ['ChatGPT', 'chatgpt', 'ai'], chatgptcom: ['ChatGPT', 'chatgpt', 'ai'], perplexity: ['Perplexity', 'perplexity', 'ai'], perplexityai: ['Perplexity', 'perplexity', 'ai'], claude: ['Claude', 'claude', 'ai'], claudeai: ['Claude', 'claude', 'ai'], anthropic: ['Claude', 'claude', 'ai'],
  gemini: ['Gemini', 'gemini', 'ai'], googlegemini: ['Gemini', 'gemini', 'ai'], bard: ['Gemini', 'gemini', 'ai'], copilot: ['Copilot', 'copilot', 'ai'], microsoftcopilot: ['Copilot', 'copilot', 'ai'], deepseek: ['DeepSeek', 'deepseek', 'ai'], mistral: ['Mistral', 'mistral', 'ai'], lechat: ['Mistral', 'mistral', 'ai'], kimi: ['Kimi', 'kimi', 'ai'],
  twitter: ['X', 'x', 'social'], x: ['X', 'x', 'social'], tco: ['X', 'x', 'social'], facebook: ['Facebook', 'facebook', 'social'], fb: ['Facebook', 'facebook', 'social'], instagram: ['Instagram', 'instagram', 'social'], linkedin: ['LinkedIn', 'linkedin', 'social'], youtube: ['YouTube', 'youtube', 'social'], reddit: ['Reddit', 'reddit', 'social'],
  tiktok: ['TikTok', 'tiktok', 'social'], pinterest: ['Pinterest', 'pinterest', 'social'], whatsapp: ['WhatsApp', 'whatsapp', 'social'], telegram: ['Telegram', 'telegram', 'social'], tme: ['Telegram', 'telegram', 'social'], discord: ['Discord', 'discord', 'social'], slack: ['Slack', 'slack', 'social'],
  mastodon: ['Mastodon', 'mastodon', 'social'], bluesky: ['Bluesky', 'bluesky', 'social'], bsky: ['Bluesky', 'bluesky', 'social'], threads: ['Threads', 'threads', 'social'], quora: ['Quora', 'quora', 'social'], medium: ['Medium', 'medium', 'social'], substack: ['Substack', 'substack', 'social'], wechat: ['WeChat', 'wechat', 'social'], vk: ['VK', 'vk', 'social'], line: ['LINE', 'line', 'social'], weibo: ['Weibo', 'weibo', 'social'],
  github: ['GitHub', 'github', 'dev'], hackernews: ['Hacker News', 'hackernews', 'dev'], newsycombinator: ['Hacker News', 'hackernews', 'dev'], ycombinator: ['Hacker News', 'hackernews', 'dev'], producthunt: ['Product Hunt', 'producthunt', 'dev'], devto: ['DEV', 'devto', 'dev'], stackoverflow: ['Stack Overflow', 'stackoverflow', 'dev'],
  apple: ['Apple', 'apple', 'other'], microsoft: ['Microsoft', 'copilot', 'search'],
  npm: ['npm', 'npm', 'dev'], npmjs: ['npm', 'npm', 'dev'], vercel: ['Vercel', 'vercel', 'dev'], figma: ['Figma', 'figma', 'dev'], dribbble: ['Dribbble', 'dribbble', 'dev'], behance: ['Behance', 'behance', 'dev'],
};

const norm = (s: string) => s.toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\.(com|org|net|io|ai|co|app|so|me|ru|cn|cc)(\/.*)?$/, '').replace(/[^a-z0-9]/g, '');

/** Name, logo file and kind for a traffic source. Unknown sources keep their own name and get no logo (the UI draws an initial). */
export function sourceMeta(raw: string): SourceMeta {
  const name = (raw ?? '').trim();
  if (!name || /^direct/i.test(name) || /^\(none\)$/i.test(name)) return { label: 'Direct', logo: null, kind: 'direct' };
  const hit = SOURCES[norm(name)];
  return hit ? { label: hit[0], logo: `/logos/sources/${hit[1]}.svg`, kind: hit[2] } : { label: name, logo: null, kind: 'other' };
}

export const KIND_LABEL: Record<SourceKind, string> = { search: 'Search engines', ai: 'AI assistants', social: 'Social', dev: 'Developer sites', direct: 'Direct', other: 'Other' };

const regionNames = typeof Intl !== 'undefined' && 'DisplayNames' in Intl ? new Intl.DisplayNames(['en'], { type: 'region' }) : null;

/** Country from a Plausible code (alpha-2) or a Search Console code (alpha-3). Flags are served from /flags; a few special codes have none. */
export function countryInfo(raw: string): { code: string; name: string; flag: string } {
  const c = (raw ?? '').trim();
  const code = c.length === 3 ? (ISO3_TO_2[c.toLowerCase()] ?? c.toUpperCase()) : c.toUpperCase();
  let name = code;
  try { name = regionNames?.of(code) ?? code; } catch { /* keep the code */ }
  if (code === 'ZZ' || code === 'XX') name = 'Unknown';
  return { code, name, flag: `/flags/${code.toLowerCase()}.webp` };
}
