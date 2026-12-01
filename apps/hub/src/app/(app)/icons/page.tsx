import Link from 'next/link';
import type { Metadata } from 'next';
import { IconBrowser } from '@/components/IconBrowser';
import { PageHeader } from '@/components/PageHeader';
import { pageMeta } from '@/lib/seo';

export const metadata: Metadata = pageMeta({
  title: 'Free SVG icons',
  description: '300 free, original SVG icons on a 24px grid with one consistent stroke style. Search them, copy the SVG or React code, and use them in any project.',
  path: '/icons',
});

export default function IconsPage() {
  return (
    <>
      <PageHeader title="300 free SVG icons" lead="Modern outline icons for interface, commerce, communication, files, devices, business, nature, security and code. Click one to copy it." />
      <IconBrowser />
      <section className="mt-12 max-w-[72ch]">
        <h2 className="mb-2 text-[16px] font-medium tracking-[-0.01em]">Use them as a React component</h2>
        <p className="text-[14px] leading-relaxed text-text-secondary">Install the whole set once, then draw any icon by name. It takes its size from <code className="font-mono">size</code> and its colour from the text around it.</p>
        <pre className="mt-3 overflow-x-auto rounded-xl border border-border bg-surface p-4 font-mono text-[12.5px] leading-relaxed"><code>{'npx shadcn@latest add https://nexxbuild.org/r/nexx-icons.json\n\nimport { NexxIcon } from \'@/components/icons/nexx-icon\';\n\n<NexxIcon name="rocket" size={20} />'}</code></pre>
        <p className="mt-3 text-[13px] text-text-muted">See the <Link href="/components/nexx-icons" className="text-text-secondary underline underline-offset-4 hover:text-text-primary">component page</Link> for the source.</p>
      </section>
    </>
  );
}
