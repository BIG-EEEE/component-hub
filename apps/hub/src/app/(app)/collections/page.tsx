import type { Metadata } from 'next';
import { PageHeader } from '@/components/PageHeader';
import { CollectionsView } from '@/components/CollectionsView';
import { catalog } from '@hub/registry';

export const metadata: Metadata = { title: 'Collections' };

export default function CollectionsPage() {
  return (
    <>
      <PageHeader title="Collections" lead="The components you saved, with one command to install them all. Your list lives in this browser." />
      <CollectionsView items={catalog} />
    </>
  );
}
