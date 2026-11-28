import type { MetadataRoute } from 'next';
import { site } from '@/site.config';

export default function robots(): MetadataRoute.Robots {
  return {
    // The API, the shadcn registry files and the bare preview frames are for tools, not for search results.
    rules: { userAgent: '*', allow: '/', disallow: ['/api/', '/r/', '/preview/'] },
    sitemap: `${site.url}/sitemap.xml`,
  };
}
