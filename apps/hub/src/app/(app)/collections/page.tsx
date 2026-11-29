import type { Metadata } from 'next';
import { PageHeader } from '@/components/PageHeader';
import { pageMeta } from '@/lib/seo';
import { CollectionsView } from '@/components/CollectionsView';
import { catalog } from '@hub/registry';

export const metadata: Metadata = pageMeta({ title: 'Collections', description: 'Save the components you like and install them all with one command. Your list stays in your own browser and nothing is uploaded.', path: '/collections' });

export default function CollectionsPage() {
  return (
    <>
      <PageHeader title="Collections" lead="The components you saved, with one command to install them all. Your list lives in this browser." />
      <CollectionsView items={catalog} />
    </>
  );
}
