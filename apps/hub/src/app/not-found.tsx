import Link from 'next/link';
import { site } from '@/site.config';

// Next sends a 404 status and a noindex tag with this page, so a missing URL is never indexed.
export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center bg-[var(--bg)] p-6 text-center">
      <div className="max-w-md">
        <p className="font-mono text-[13px] text-text-muted">404</p>
        <h1 className="mt-2 text-[28px] font-semibold tracking-[-0.03em]">This page does not exist</h1>
        <p className="mt-2 text-[14px] leading-relaxed text-text-secondary">The address may be mistyped, or the component may have moved. Try the full list, or go back to the start.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/components" className="press inline-flex h-10 items-center rounded-full bg-accent px-5 text-[14px] font-medium text-on-accent">Browse components</Link>
          <Link href="/" className="press inline-flex h-10 items-center rounded-full border border-border px-5 text-[14px] text-text-primary">{site.name} home</Link>
        </div>
      </div>
    </main>
  );
}
