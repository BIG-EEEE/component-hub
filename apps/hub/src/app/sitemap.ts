import type { MetadataRoute } from 'next';
import { catalog } from '@hub/registry';
import { site } from '@/site.config';

const PAGES = ['', '/components', '/collections', '/notes', '/themes', '/references', '/mcp', '/about', '/projects', '/contact'];

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    ...PAGES.map((p) => ({ url: site.url + p, lastModified: now, priority: p === '' ? 1 : 0.7 })),
    ...catalog.map((c) => ({ url: `${site.url}/components/${c.slug}`, lastModified: now, priority: 0.6 })),
  ];
}
