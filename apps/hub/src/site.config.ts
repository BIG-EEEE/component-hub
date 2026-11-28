// One place to rename the product / owner. Everything in the shell reads from here.
export const site = {
  name: 'Component Hub',
  tagline: 'A hand-picked library of UI components, with an MCP server for your coding agent.',
  owner: 'Emmanuel',
  ownerHandle: '@BIG-EEEE',
  // Explicit setting wins; on Vercel the production address is provided at build time; otherwise local.
  url: process.env.NEXT_PUBLIC_SITE_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? 'https://' + process.env.VERCEL_PROJECT_PRODUCTION_URL : 'http://localhost:3100'),
  github: 'https://github.com/BIG-EEEE',
  /** Where the "Buy me a coffee" row goes. Leave empty until a page exists: the row then shows Soon and links nowhere. */
  support: '',
} as const;
