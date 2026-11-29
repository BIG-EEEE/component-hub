import type { Metadata } from 'next';
import { PageHeader } from '@/components/PageHeader';
import { NotesView } from '@/components/NotesView';

export const metadata: Metadata = { title: 'Notes' };

export default function NotesPage() {
  return (
    <>
      <PageHeader title="Notes" lead="Jot down ideas, snippets and which components to use where. Notes stay in this browser." />
      <NotesView />
    </>
  );
}
