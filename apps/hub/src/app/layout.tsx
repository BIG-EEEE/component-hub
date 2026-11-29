import type { Metadata, Viewport } from 'next';
import { GeistSans } from 'geist/font/sans';
import localFont from 'next/font/local';
import Script from 'next/script';
import './globals.css';
import { site } from '@/site.config';
import { absolute, ldJson, organizationLd, shareImage, websiteLd } from '@/lib/seo';

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  applicationName: site.name,
  authors: [{ name: site.owner, url: site.github }],
  robots: { index: true, follow: true },
  title: { default: site.name, template: `%s · ${site.name}` },
  description: site.tagline,
  openGraph: { type: 'website', siteName: site.name, title: site.name, description: site.tagline, images: [shareImage(site.name)] },
  twitter: { card: 'summary_large_image', title: site.name, description: site.tagline, images: [absolute('/opengraph-image')] },
};

// Zoom stays allowed (accessibility); the page stops widening because fields are 16px on touch screens, see globals.css.
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover' };

// Geist Mono is the same file the geist package ships, but it is not preloaded: code and labels use it below the first paint, and preloading it
// competes with the sans font and the page's own scripts on slow connections.
const GeistMono = localFont({ src: '../../../../node_modules/geist/dist/fonts/geist-mono/GeistMono-Variable.woff2', variable: '--font-geist-mono', preload: false, display: 'swap', adjustFontFallback: false, weight: '100 900', fallback: ['ui-monospace', 'SFMono-Regular', 'Roboto Mono', 'Menlo', 'Monaco', 'Liberation Mono', 'DejaVu Sans Mono', 'Courier New', 'monospace'] });

// Dark is the default and is what the static HTML says. A tiny blocking script in <head> switches to light before the first paint when the visitor chose it
// (cookie `theme`, or an older localStorage choice). Reading the cookie on the server instead would make every page render on demand, so it is done here.
const THEME = `try{var m=document.cookie.match(/(?:^|; )theme=(light|dark)/),t=m?m[1]:localStorage.getItem('theme');if(t==='light'){var e=document.documentElement;e.classList.remove('dark');e.style.colorScheme='light'}}catch(_){}`;

/** The bare document. The app shell lives in (app)/layout.tsx so embedded previews can render without it. */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`dark ${GeistSans.variable} ${GeistMono.variable}`} style={{ colorScheme: 'dark' }} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: THEME }} /></head>
      {/* Browser extensions such as Grammarly add attributes to <body> before React loads, which logs a hydration warning. */}
      <body suppressHydrationWarning>
        {/* Who and what this site is, for search engines. Only facts the site states about itself. */}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(organizationLd()) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(websiteLd()) }} />
        {/* Cookie-free visitor statistics, only when a Plausible domain is configured. */}
        {process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN && (
          <Script defer strategy="afterInteractive" data-domain={process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN} src={`${(process.env.NEXT_PUBLIC_PLAUSIBLE_HOST ?? 'https://plausible.io').replace(/\/+$/, '')}/js/script.js`} />
        )}
        {children}
      </body>
    </html>
  );
}
