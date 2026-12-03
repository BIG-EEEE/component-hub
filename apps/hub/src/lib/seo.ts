// One place for everything search engines read: canonical URLs, titles, descriptions, Open Graph and JSON-LD.
// Structured data states only what the page itself shows. There are no ratings, reviews, prices or invented authors.
import type { Metadata } from 'next';
import type { CatalogItem } from '@hub/registry';
import { site } from '@/site.config';

/** An absolute URL on this site for a path like "/components". No trailing slash, so each page has one address. */
export const absolute = (path: string): string => site.url.replace(/\/+$/, '') + (path === '/' ? '' : path);

/** The link-preview image (app/opengraph-image.tsx). Pages that set their own openGraph replace the file-based image, so every page names it here. */
const SHARE_IMAGE = { url: '/opengraph-image', width: 1200, height: 630 };
export const shareImage = (alt: string) => ({ ...SHARE_IMAGE, url: absolute(SHARE_IMAGE.url), alt });

/** Metadata for a public page: canonical, Open Graph and Twitter built from the same title and description. */
export function pageMeta(o: { title: string; description: string; path: string }): Metadata {
  return {
    title: o.title,
    description: o.description,
    alternates: { canonical: absolute(o.path) },
    openGraph: { type: 'website', url: absolute(o.path), siteName: site.name, title: o.title, description: o.description, images: [shareImage(o.title)] },
    twitter: { card: 'summary_large_image', title: o.title, description: o.description, images: [absolute('/opengraph-image')] },
  };
}

/** For pages that must stay out of search results: admin, status. They are also blocked in robots.txt and by header. */
export const privatePage: Metadata = { robots: { index: false, follow: false, nocache: true } };

const SOURCE_LABEL: Record<string, string> = { easyui: 'easyui', magicui: 'Magic UI', '21st': '21st.dev', motion: site.name, nexxbuild: site.name };

/** "Animated Tabs · React component". The layout appends the site name. */
export const componentTitle = (c: CatalogItem): string => `${c.title} · React component`;

/**
 * 120 to 160 characters, different on every page because it starts from the component's own description:
 * that description (cut at a word) followed by one fixed sentence about what the page offers.
 */
export function componentDescription(c: CatalogItem): string {
  const tail = ` Free ${SOURCE_LABEL[c.source] ?? c.source} component for React and Tailwind CSS, with source code and an install command.`;
  let base = c.description.replace(/\s+/g, ' ').trim();
  const room = 160 - tail.length;
  if (base.length > room) {
    base = base.slice(0, room - 1);
    base = base.slice(0, base.lastIndexOf(' ') > 40 ? base.lastIndexOf(' ') : base.length).replace(/[\s,;:.\-–]+$/, '') + '…';
  }
  if (!/[.…!?]$/.test(base)) base += '.';
  return base + tail;
}

/** JSON for a <script type="application/ld+json">. "<" is escaped so content can never close the script tag. */
export const ldJson = (data: unknown): string => JSON.stringify(data).replace(/</g, '\\u003c');

const ORGS = new Set(['Magic UI', 'kokonutUI', site.name]);

export const organizationLd = () => ({ '@context': 'https://schema.org', '@type': 'Organization', name: site.name, url: absolute('/'), description: site.studio, knowsAbout: [...site.services], sameAs: [site.github] });

export const websiteLd = () => ({ '@context': 'https://schema.org', '@type': 'WebSite', name: site.name, url: absolute('/'), description: site.tagline });

export const breadcrumbLd = (trail: { name: string; path: string }[]) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: trail.map((t, i) => ({ '@type': 'ListItem', position: i + 1, name: t.name, item: absolute(t.path) })),
});

/** The component's source code as a CreativeWork (SoftwareSourceCode). Licence is named only when it is MIT. */
export const componentLd = (c: CatalogItem) => ({
  '@context': 'https://schema.org',
  '@type': 'SoftwareSourceCode',
  name: c.title,
  description: componentDescription(c),
  url: absolute('/components/' + c.slug),
  programmingLanguage: 'TypeScript',
  isAccessibleForFree: true,
  author: { '@type': ORGS.has(c.author) ? 'Organization' : 'Person', name: c.author.replace(/ \(21st\.dev\)$/, '') },
  ...(c.license === 'MIT' ? { license: 'https://opensource.org/licenses/MIT' } : {}),
  isPartOf: { '@type': 'WebSite', name: site.name, url: absolute('/') },
});

/** Every public page that belongs in the sitemap. */
export const PUBLIC_PAGES = ['', '/components', '/collections', '/themes', '/icons', '/references', '/mcp', '/about', '/projects', '/guides', '/contact', '/feature', '/support', '/privacy'] as const;
