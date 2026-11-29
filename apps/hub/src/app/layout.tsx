import type { Metadata, Viewport } from 'next';
import { GeistSans } from 'geist/font/sans';
import { GeistMono } from 'geist/font/mono';
import Script from 'next/script';
import { cookies } from 'next/headers';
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

// Dark is the default. The theme lives in a cookie, so the server renders it on the first byte and nothing flashes.
// This script only migrates a choice saved before cookies existed (localStorage): it sets the cookie once, then reloads if it was light.
const migrate = `try{if(document.cookie.indexOf('theme=')<0){var t=localStorage.getItem('theme');if(t==='light'||t==='dark'){document.cookie='theme='+t+';path=/;max-age=31536000;samesite=lax';if(t==='light')location.reload()}}}catch(e){}`;

/** The bare document. The app shell lives in (app)/layout.tsx so embedded previews can render without it. */
export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const light = (await cookies()).get('theme')?.value === 'light';
  return (
    <html lang="en" className={`${light ? '' : 'dark '}${GeistSans.variable} ${GeistMono.variable}`} style={{ colorScheme: light ? 'light' : 'dark' }} suppressHydrationWarning>
      {/* Browser extensions such as Grammarly add attributes to <body> before React loads, which logs a hydration warning. */}
      <body suppressHydrationWarning>
        <Script id="theme-init" strategy="beforeInteractive">{migrate}</Script>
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
