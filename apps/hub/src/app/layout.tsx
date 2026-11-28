import type { Metadata } from 'next';
import { GeistSans } from 'geist/font/sans';
import { GeistMono } from 'geist/font/mono';
import './globals.css';
import { AppFrame } from '@/components/shell/AppFrame';
import { catalog, sources, countBySource, categories } from '@hub/registry';
import { site } from '@/site.config';

export const metadata: Metadata = {
  title: { default: site.name, template: `%s · ${site.name}` },
  description: site.tagline,
};

// Runs before paint so there is no theme flash. Dark is the default.
const themeInit = `try{var t=localStorage.getItem('theme');if(t==='light')document.documentElement.classList.remove('dark')}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const palette = [
    { id: 'p-overview', label: 'Overview', hint: 'Page', href: '/' },
    { id: 'p-components', label: 'All components', hint: 'Page', href: '/components' },
    { id: 'p-mcp', label: 'MCP server', hint: 'Page', href: '/mcp' },
    ...catalog.map((c) => ({ id: c.slug, label: c.title, hint: c.category, href: `/components/${c.slug}` })),
  ];
  const sourceCounts = sources.map((s) => ({ id: s.id, label: s.label, live: s.live, count: countBySource(s.id) }));
  return (
    <html lang="en" className={`dark ${GeistSans.variable} ${GeistMono.variable}`} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeInit }} /></head>
      <body><AppFrame sources={sourceCounts} categories={categories()} palette={palette}>{children}</AppFrame></body>
    </html>
  );
}
