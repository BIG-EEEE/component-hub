import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { PageHeader } from '@/components/PageHeader';
import { StatusBoard } from '@/components/StatusBoard';
import { getChecks, publicView, resolveOrigin } from '@/lib/health';
import { site } from '@/site.config';

// A live page has no lasting content for search, so it stays out of results (it is also left out of the sitemap).
export const metadata: Metadata = { title: 'Status', description: `Whether ${site.name}, its component API and its MCP server are answering right now.`, robots: { index: false, follow: true } };
export const dynamic = 'force-dynamic';

export default async function StatusPage() {
  const { checks } = await getChecks(resolveOrigin((await headers()).get('host'), site.url), 60_000);
  return (
    <>
      <PageHeader title="Status" lead={`Whether ${site.name} is answering right now. These are live checks made by the server when you open this page.`} />
      <StatusBoard initial={publicView(checks)} />
    </>
  );
}
