import type { MetadataRoute } from 'next';
import { CRAWLERS, PRIVATE_PATHS, trainingPolicy } from '@/lib/geo';
import { absolute } from '@/lib/seo';

// Search and user-action crawlers (including the AI answer engines that cite and link to pages) are allowed. Model-training crawlers
// follow AI_TRAINING_CRAWLERS, "block" by default. Every purpose is listed in lib/geo.ts and docs/geo-strategy.md.
// A named group replaces the "*" group for that crawler, so the private paths are repeated in each one.
// /status is not listed: it carries a noindex meta tag, which search engines can only read if they may crawl the page.
export default function robots(): MetadataRoute.Robots {
  const training = trainingPolicy();
  const named = CRAWLERS.map((c) =>
    c.kind === 'training' && training === 'block'
      ? { userAgent: c.agent, disallow: '/' }
      : { userAgent: c.agent, allow: '/', disallow: PRIVATE_PATHS },
  );
  return { rules: [{ userAgent: '*', allow: '/', disallow: PRIVATE_PATHS }, ...named], sitemap: absolute('/sitemap.xml') };
}
