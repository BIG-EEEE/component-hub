import type { ReactNode } from 'react';
export function PageHeader({ title, lead, actions }: { title: string; lead?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-[28px] font-semibold leading-tight tracking-[-0.03em]">{title}</h1>
        {lead && <p className="mt-1.5 max-w-[60ch] text-[14px] leading-relaxed text-text-secondary">{lead}</p>}
      </div>
      {actions}
    </div>
  );
}
