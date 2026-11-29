'use client';
import { useEffect } from 'react';
import { ClothingRailHero, type RailGarment } from '../../../ui/ProductRailGallery';

// Photos are the site owner's own hoodies, cut out and placed on one shared canvas per piece (public/clothes in the hub).
// Pieces without a back view reuse the front.
const ITEMS: RailGarment[] = [
  { id: 'black', name: 'Black oversized hoodie', kind: 'hoodie', color: '#101012', tag: '$88', description: 'Heavyweight fleece with a deep kangaroo pocket.', details: ['Heavyweight fleece', 'Oversized fit', 'Kangaroo pocket'], image: '/clothes/hoodie-1.webp', backImage: '/clothes/hoodie-1-back.webp' },
  { id: 'cream', name: 'Cream oversized hoodie', kind: 'hoodie', color: '#EAE3D6', tag: '$88', description: 'Flat drawcords and a ribbed hem.', details: ['Heavyweight fleece', 'Oversized fit', 'Flat drawcords'], image: '/clothes/hoodie-2.webp', backImage: '/clothes/hoodie-2-back.webp' },
  { id: 'forest', name: 'Forest green oversized hoodie', kind: 'hoodie', color: '#2F4A36', tag: '$88', description: 'Brushed inside, boxy through the body.', details: ['Brushed fleece', 'Oversized fit', 'Kangaroo pocket'], image: '/clothes/hoodie-3.webp', backImage: '/clothes/hoodie-3-back.webp' },
  { id: 'cobalt', name: 'Cobalt blue oversized hoodie', kind: 'hoodie', color: '#0F2FC8', tag: '$88', description: 'A saturated, dropped-shoulder cut.', details: ['Heavyweight fleece', 'Dropped shoulder', 'Kangaroo pocket'], image: '/clothes/hoodie-4.webp' },
  { id: 'rust', name: 'Rust oversized hoodie', kind: 'hoodie', color: '#B24A22', tag: '$88', description: 'Washed colour with ribbed cuffs.', details: ['Heavyweight fleece', 'Ribbed cuffs', 'Kangaroo pocket'], image: '/clothes/hoodie-5.webp', backImage: '/clothes/hoodie-5-back.webp' },
  { id: 'lavender', name: 'Lavender oversized hoodie', kind: 'hoodie', color: '#B79FE8', tag: '$88', description: 'A double-layer hood in soft lavender.', details: ['Heavyweight fleece', 'Double-layer hood', 'Kangaroo pocket'], image: '/clothes/hoodie-6.webp', backImage: '/clothes/hoodie-6-back.webp' },
];

export default function Preview() {
  // Load and decode every front and back photo up front, so turning a piece never shows a photo that is still arriving.
  useEffect(() => {
    for (const item of ITEMS) for (const src of [item.image, item.backImage]) {
      if (!src) continue;
      const img = new Image();
      img.src = src;
      img.decode?.().catch(() => {});
    }
  }, []);
  return (
    <div className="w-full">
      <ClothingRailHero items={ITEMS} eyebrow="New season" heading="Hoodies" caption="Brush along the rail, slide a hanger, lift a piece to see the back." autoplay className="rounded-[2rem]" />
    </div>
  );
}
