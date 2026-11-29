import type { MetadataRoute } from 'next';
import { catalog } from '@hub/registry';
import { GUIDES } from '@/lib/guides';
import { PUBLIC_PAGES, absolute } from '@/lib/seo';

/**
 * Built from the catalog every time it is requested, so adding a component adds its URL with no manual step.
 * No lastModified: nothing here knows the true date a page last changed, and a made-up date misleads crawlers.
 * Left out on purpose: /admin, /api, /r, /preview and /status (see robots.ts).
 */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...PUBLIC_PAGES.map((p) => ({ url: absolute(p || '/'), priority: p === '' ? 1 : 0.7 })),
    ...GUIDES.map((g) => ({ url: absolute('/guides/' + g.slug), priority: 0.6 })),
    ...catalog.map((c) => ({ url: absolute('/components/' + c.slug), priority: 0.6 })),
  ];
}
