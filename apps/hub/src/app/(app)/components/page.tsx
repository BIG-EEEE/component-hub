import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageHeader } from '@/components/PageHeader';
import { pageMeta } from '@/lib/seo';
import { ComponentsBrowser } from '@/components/ComponentsBrowser';
import { catalog } from '@hub/registry';

export const metadata: Metadata = pageMeta({ title: 'Components', description: `Browse ${catalog.length} free React and Tailwind CSS components: motion, charts, navigation, text effects and more. Every card is live; open one for source and install.`, path: '/components' });

export default function ComponentsPage() {
  return (
    <>
      <PageHeader title="Components" lead={catalog.length + ' hand-picked components. Every card is the real component running live. Open one for its source, install command and licence.'} />
      <Suspense><ComponentsBrowser items={catalog} /></Suspense>
    </>
  );
}
