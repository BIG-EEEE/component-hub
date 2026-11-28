import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..', '..');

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
  images: { remotePatterns: [{ protocol: 'https', hostname: 'images.unsplash.com' }, { protocol: 'https', hostname: 'marked.dev' }] },
};
export default nextConfig;
