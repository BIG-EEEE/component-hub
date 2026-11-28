// One place to rename the product / owner. Everything in the shell reads from here.
export const site = {
  name: 'Component Hub',
  tagline: 'A hand-picked library of UI components, with an MCP server for your coding agent.',
  owner: 'Emmanuel',
  ownerHandle: '@BIG-EEEE',
  url: process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3100',
  github: 'https://github.com/BIG-EEEE',
} as const;
