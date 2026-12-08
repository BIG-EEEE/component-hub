import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { catalog, bySlug } from '@hub/registry';
import { Preview } from '@/components/Preview';

// A component on its own, with no app shell. The Preview tab loads this inside an iframe of the chosen
// width, so the component's own media queries see a real tablet or phone viewport.
export const metadata: Metadata = { title: 'Preview', robots: { index: false, follow: false } };

export function generateStaticParams() { return catalog.map((c) => ({ slug: c.slug })); }

export default async function EmbeddedPreview({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!bySlug(slug)) notFound();
  // Auth screens are full pages: no stage padding, they fill the frame.
  // The scroll globe is driven by the page's own scroll, so it gets the whole page too.
  if (slug.startsWith('scroll-')) return <div className="h-dvh overflow-y-auto overscroll-contain"><Preview slug={slug} detail /></div>;
  if (slug.startsWith('auth-')) return <div className="h-dvh"><Preview slug={slug} detail /></div>;
  return (
    <div className="grid min-h-dvh w-full place-items-center bg-stage p-4">
      <div className="relative grid min-h-[320px] w-full place-items-center">
        <Preview slug={slug} detail />
      </div>
    </div>
  );
}
