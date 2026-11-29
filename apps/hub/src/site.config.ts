// One place to rename the product / owner. Everything in the shell reads from here.
export const site = {
  name: 'NexxBuild',
  tagline: 'A hand-picked library of UI components, with an MCP server for your coding agent.',
  owner: 'NexxBuild',
  /** What the studio builds, in its own words. Used on the About and Contact pages, in structured data and in llms.txt. */
  services: ['Websites for businesses', 'Products for funded startups', 'CRMs', 'Web apps', 'Mobile apps', 'HRMS', 'Software and internal tools', 'Dashboards', 'Landing pages'],
  studio: 'NexxBuild is a studio that builds websites for businesses and software for funded startups: CRMs, web apps, mobile apps, HRMS, dashboards, landing pages and more.',
  ownerHandle: 'nexxbuild.org',
  // Explicit setting wins; on Vercel the production address is provided at build time; otherwise local.
  url: process.env.NEXT_PUBLIC_SITE_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? 'https://' + process.env.VERCEL_PROJECT_PRODUCTION_URL : 'http://localhost:3100'),
  github: 'https://github.com/BIG-EEEE',
  /**
   * Buy Me a Coffee is the only place money is handled: NexxBuild stores no payment details. Memberships and the shop are not set up on
   * the account yet (checked 2026-11-29), so their URLs are null and /support says "coming soon". Fill them in once they exist.
   */
  /** Cookie-free visitor statistics (Plausible). The script is public by design; it is loaded on public pages only, never in the admin area. */
  analytics: { plausibleSrc: 'https://plausible.io/js/pa-mHYkAFUb30t6iwUl7zh8W.js' },
  support: { url: 'https://buymeacoffee.com/nexxbuild', membershipUrl: null as string | null, shopUrl: null as string | null },
} as const;
