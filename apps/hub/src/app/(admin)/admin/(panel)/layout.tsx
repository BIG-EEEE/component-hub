import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { AdminFrame } from '@/components/admin/AdminFrame';
import { requireAdmin } from '@/lib/auth';
import { messageCounts, siteCounts } from '@/lib/store';
import { privatePage } from '@/lib/seo';

export const metadata: Metadata = { title: { default: 'Admin', template: '%s · Admin' }, ...privatePage };
export const dynamic = 'force-dynamic';

/** Every admin page sits in this frame. The layout checks the session, and each page checks it again itself. */
export default async function PanelLayout({ children }: { children: ReactNode }) {
  const admin = await requireAdmin();
  return <AdminFrame email={admin.sub} role={admin.role} unread={messageCounts().unread} pending={siteCounts().pending}>{children}</AdminFrame>;
}
