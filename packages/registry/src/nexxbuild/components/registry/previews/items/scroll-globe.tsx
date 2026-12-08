'use client';
import { ScrollGlobe, type GlobeVendor } from '../../../ui/scroll-globe/scroll-globe';

// Sample vendors. Scroll to turn the globe to the next one, drag it to turn it any way you like, tap a pin to open the vendor.
// Swap in your own names, pictures, places, descriptions and links.
const VENDORS: GlobeVendor[] = [
  { id: 'kumasi', name: 'Kejetia Market', place: 'Kumasi, Ghana', image: '/projects/kejetia-market.png', lat: 6.69, lon: -1.62, href: '#', description: 'Sample text. Say what this vendor sells, what makes it worth a visit and how people reach it.' },
  { id: 'laquila', name: "L'Aquila Meteo", place: "L'Aquila, Italy", image: '/projects/laquila-meteo.png', lat: 42.35, lon: 13.4, href: '#', description: 'Sample text. Say what this vendor sells, what makes it worth a visit and how people reach it.' },
  { id: 'guangzhou', name: 'Adom Import GH', place: 'Guangzhou, China', image: '/projects/adom-import-gh.png', lat: 23.13, lon: 113.26, href: '#', description: 'Sample text. Say what this vendor sells, what makes it worth a visit and how people reach it.' },
  { id: 'newyork', name: 'Qavero', place: 'New York, USA', image: '/projects/qavero.png', lat: 40.71, lon: -74.0, href: '#', description: 'Sample text. Say what this vendor sells, what makes it worth a visit and how people reach it.' },
  { id: 'saopaulo', name: 'Cadence', place: 'São Paulo, Brazil', image: '/projects/cadence.png', lat: -23.55, lon: -46.63, href: '#', description: 'Sample text. Say what this vendor sells, what makes it worth a visit and how people reach it.' },
  { id: 'nairobi', name: 'Afrimall', place: 'Nairobi, Kenya', image: '/projects/afrimall.png', lat: -1.29, lon: 36.82, href: '#', description: 'Sample text. Say what this vendor sells, what makes it worth a visit and how people reach it.' },
];

export default function Preview() {
  return <ScrollGlobe vendors={VENDORS} className="w-full" />;
}