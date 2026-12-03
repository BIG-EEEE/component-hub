/**
 * Components that are not ours are not advertised on the pages (no author, source or "original" link in the info box).
 * Their acknowledgement lives where the licence wants it: in the code itself, as a comment at the top of each file,
 * in what the page shows, in what the install command writes and in what the MCP server hands to an agent.
 */
export type Attributed = { source: string; author: string; license: string; origin: string; credit?: string };

/** Only the `nexxbuild` source is ours. */
export const isOwned = (source: string) => source === 'nexxbuild';

const COMMENTABLE = /\.(tsx?|jsx?|mjs|cjs|css)$/;

export function acknowledgement(item: Attributed): string {
  const text = item.credit ?? `Ported from the open-source ${item.source} library by ${item.author}, ${item.license} licence (${item.origin}).`;
  return `/**\n * Acknowledgement: ${text.replace(/\*\//g, '* /')} Keep this notice; the licence text ships with the source.\n */\n`;
}

/** Puts the acknowledgement at the top of a file of someone else's, once. Our own components and non-code files pass through unchanged. */
export function withAcknowledgement(item: Attributed, code: string, fileName: string): string {
  if (isOwned(item.source) || !COMMENTABLE.test(fileName)) return code;
  if (/acknowledg(e)?ment/i.test(code.slice(0, 800))) return code;
  return acknowledgement(item) + code;
}
