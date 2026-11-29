import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { ThemeToggle } from '@hub/registry/motion/theme-toggle';
import { LoginForm } from '@/components/admin/LoginForm';
import { Mark } from '@/components/Mark';
import { getAdmin } from '@/lib/auth';
import { adminConfig } from '@/lib/auth-core';
import { site } from '@/site.config';
import { privatePage } from '@/lib/seo';

export const metadata: Metadata = { title: 'Admin sign-in', ...privatePage };
export const dynamic = 'force-dynamic';

export default async function AdminLogin() {
  if (await getAdmin()) redirect('/admin');
  const ready = adminConfig().configured;
  return (
    <main className="relative grid min-h-dvh place-items-center bg-[var(--bg)] p-4">
      <div className="absolute right-4 top-4"><ThemeToggle /></div>
      <div className="w-full max-w-[460px] rounded-3xl border border-border bg-panel p-6 sm:p-9">
        <div className="mb-8 flex items-center gap-2.5"><Mark size={28} /><span className="text-[15px] font-semibold tracking-tight">{site.name}<span className="ml-2 font-medium text-text-muted">Admin</span></span></div>
        {ready ? <LoginForm /> : (
          <div>
            <h1 className="text-[22px] font-semibold tracking-[-0.03em]">Admin is not set up</h1>
            <p className="mt-2 text-[14px] leading-relaxed text-text-muted">This server has no registered administrator yet. The owner configures one in the server environment, as described in the admin setup guide.</p>
          </div>
        )}
      </div>
    </main>
  );
}
