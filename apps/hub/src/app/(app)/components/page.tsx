import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageHeader } from '@/components/PageHeader';
import { ComponentsBrowser } from '@/components/ComponentsBrowser';
import { catalog } from '@hub/registry';

export const metadata: Metadata = { title: 'Components' };

export default function ComponentsPage() {
  return (
    <>
      <PageHeader title="Components" lead={catalog.length + ' hand-picked components. Every card is the real component running live. Open one for its source, install command and licence.'} />
      <Suspense><ComponentsBrowser items={catalog} /></Suspense>
    </>
  );
}
