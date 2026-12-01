import Script from 'next/script';
import type { ReactNode } from 'react';
import { AppFrame } from '@/components/shell/AppFrame';
import { catalog, countBySource, categories } from '@hub/registry';
import { site } from '@/site.config';

/** Every normal page sits in the app frame: the floating sidebar and the main panel. */
export default function AppLayout({ children }: { children: ReactNode }) {
  const palette = [
    { id: 'p-overview', label: 'Overview', hint: 'Page', href: '/' },
    { id: 'p-components', label: 'All components', hint: 'Page', href: '/components' },
    { id: 'p-mcp', label: 'MCP server', hint: 'Page', href: '/mcp' },
    ...catalog.map((c) => ({ id: c.slug, label: c.title, hint: c.category, href: `/components/${c.slug}` })),
  ];
  // Only our own work is listed as a source. Third-party libraries are credited on each component's page, not in the nav.
  const sourceCounts = [{ id: 'motion', label: site.name, live: true, count: countBySource('motion') }, { id: 'nexxbuild', label: site.name + ' kits', live: true, count: countBySource('nexxbuild') }];
  return (
    <>
      <Script src={site.analytics.plausibleSrc} strategy="afterInteractive" />
      <Script id="plausible-init" strategy="afterInteractive">{`window.plausible=window.plausible||function(){(plausible.q=plausible.q||[]).push(arguments)},plausible.init=plausible.init||function(i){plausible.o=i||{}};plausible.init()`}</Script>
      <AppFrame sources={sourceCounts} categories={categories()} palette={palette}>{children}</AppFrame>
    </>
  );
}
