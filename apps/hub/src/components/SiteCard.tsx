import { ArrowUpRight } from 'lucide-react';
import type { PublicSite } from '@/lib/showcase';

/**
 * A featured website, as drawn: its picture, the name just beneath, up to two of our components it uses (optional) and a View site button.
 * Only the button links out, so the card is never a link inside a link.
 */
export function SiteCard({ site }: { site: PublicSite }) {
  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-border bg-surface">
      <div className="relative aspect-[1.91/1] overflow-hidden bg-stage">
        {site.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={site.image} alt="" loading="lazy" decoding="async" className="size-full object-cover" />
        ) : (
          <div className="grid size-full place-items-center">
            {site.icon ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={site.icon} alt="" loading="lazy" decoding="async" className="size-12 rounded-xl object-contain" />
            ) : <span className="text-[28px] font-semibold text-text-muted">{site.name.slice(0, 1).toUpperCase()}</span>}
          </div>
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-2 border-t border-border p-3 sm:p-4">
        <p className="truncate text-[14px] font-medium" title={site.name}>{site.name}</p>
        {site.components.length > 0 && (
          <ul className="flex flex-wrap gap-1.5" aria-label="Components used">
            {site.components.map((c) => <li key={c} className="max-w-full truncate rounded-full bg-surface-hover px-2 py-0.5 text-[11.5px] text-text-secondary">{c}</li>)}
          </ul>
        )}
        <a href={site.url} target="_blank" rel="noopener noreferrer" className="press mt-auto inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-border text-[13px] font-medium hover-fine:bg-surface-hover">
          View site <ArrowUpRight size={14} strokeWidth={1.8} />
        </a>
      </div>
    </article>
  );
}

/** The empty state: dashed placeholder cards (four across on a desktop, two on a phone) and the words "No sites yet". */
export function NoSitesYet() {
  return (
    <div>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4" aria-hidden>
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className={'overflow-hidden rounded-2xl border border-dashed border-border ' + (i > 1 ? 'hidden lg:block' : '')}>
            <div className="aspect-[1.91/1] bg-surface-hover/60" />
            <div className="space-y-2 p-3 sm:p-4">
              <div className="h-3 w-2/3 rounded-full bg-surface-hover" />
              <div className="h-3 w-1/3 rounded-full bg-surface-hover/70" />
              <div className="h-9 rounded-full bg-surface-hover/50" />
            </div>
          </div>
        ))}
      </div>
      <p className="mt-5 text-center text-[14px] font-medium">No sites yet</p>
    </div>
  );
}
