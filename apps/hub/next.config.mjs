import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..', '..');

const isProd = process.env.NODE_ENV === 'production';
const plausible = (process.env.NEXT_PUBLIC_PLAUSIBLE_HOST ?? 'https://plausible.io').replace(/\/+$/, '');

// Content-Security-Policy. It allows what the pages really use and nothing wider:
//  - scripts: this site, plus Next's own inline bootstrap scripts and the theme script ('unsafe-inline': removing it needs a per-request
//    nonce, which turns every page dynamic; recorded as a known limitation in docs/security-audit.md). 'unsafe-eval' only in development.
//  - images: this site, data/blob, and the two outside hosts the library shows pictures from.
//  - frames: this site only, because component previews are framed from /preview/<slug>.
const csp = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "form-action 'self'",
  "frame-ancestors 'self'",
  `script-src 'self' 'unsafe-inline'${isProd ? '' : " 'unsafe-eval'"} ${plausible}`,
  "style-src 'self' 'unsafe-inline'",
  // Hosts the ported demos load sample pictures from (found by scanning every page for CSP violations).
  "img-src 'self' data: blob: https://images.unsplash.com https://marked.dev https://avatar.vercel.sh https://picsum.photos https://avatars.githubusercontent.com",
  "font-src 'self' data:",
  `connect-src 'self' ${plausible}${isProd ? '' : ' ws: wss:'}`,
  "frame-src 'self'",
  "worker-src 'self' blob:",
  "media-src 'self' blob: data:",
].join('; ');

const securityHeaders = [
  { key: 'Content-Security-Policy', value: csp },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()' },
  ...(isProd ? [{ key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' }] : []),
];

/** One app, two homes: Vercel (Root Directory = apps/hub, zero config) or a VPS (STANDALONE=1 npm run build, then node apps/hub/.next/standalone/apps/hub/server.js). */
const nextConfig = {
  transpilePackages: ['@hub/registry', '@hub/design-system'],
  outputFileTracingRoot: root,
  turbopack: { root },
  allowedDevOrigins: ['127.0.0.1', 'localhost', '172.20.10.4'],
  outputFileTracingIncludes: {
    '/components/[slug]': ['../../packages/registry/src/**/*'],
    '/r/[name]': ['../../packages/registry/src/**/*'],
  },
  output: process.env.STANDALONE === '1' ? 'standalone' : undefined,
  reactStrictMode: true,
  poweredByHeader: false,
  // The old "Add a component" page became "Feature your website".
  async redirects() { return [{ source: '/submit', destination: '/feature', permanent: true }]; },
  async headers() {
    return [
      { source: '/:path*', headers: securityHeaders },
      // The admin area and its API are private: never indexed, never cached, whatever a page's own metadata says.
      { source: '/admin/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' }, { key: 'Cache-Control', value: 'no-store' }] },
      { source: '/api/admin/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }, { key: 'Cache-Control', value: 'no-store' }] },
    ];
  },
  images: { remotePatterns: [{ protocol: 'https', hostname: 'images.unsplash.com' }, { protocol: 'https', hostname: 'marked.dev' }] },
};
export default nextConfig;
