import type { ReactNode } from 'react';
import { AppFrame } from '@/components/shell/AppFrame';
import { catalog, sources, countBySource, categories } from '@hub/registry';

/** Every normal page sits in the app frame: the floating sidebar and the main panel. */
export default function AppLayout({ children }: { children: ReactNode }) {
  const palette = [
    { id: 'p-overview', label: 'Overview', hint: 'Page', href: '/' },
    { id: 'p-components', label: 'All components', hint: 'Page', href: '/components' },
    { id: 'p-mcp', label: 'MCP server', hint: 'Page', href: '/mcp' },
    ...catalog.map((c) => ({ id: c.slug, label: c.title, hint: c.category, href: `/components/${c.slug}` })),
  ];
  const sourceCounts = sources.map((s) => ({ id: s.id, label: s.label, live: s.live, count: countBySource(s.id) }));
  return <AppFrame sources={sourceCounts} categories={categories()} palette={palette}>{children}</AppFrame>;
}
