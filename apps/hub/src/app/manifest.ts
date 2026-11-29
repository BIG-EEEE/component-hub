import type { MetadataRoute } from 'next';
import { site } from '@/site.config';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: site.name, short_name: site.name, description: site.tagline,
    start_url: '/', display: 'standalone', background_color: '#101012', theme_color: '#101012',
    icons: [{ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
  };
}
