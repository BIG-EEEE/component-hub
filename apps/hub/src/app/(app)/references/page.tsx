import type { Metadata } from 'next';
import { ArrowUpRight } from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import { pageMeta } from '@/lib/seo';

export const metadata: Metadata = pageMeta({ title: 'References', description: 'Interface references worth studying, each linked to its page on marked.dev. A reading list for building better components; nothing here is copied.', path: '/references' });

// Links only. The pictures and the work belong to their authors: open the reference on marked.dev to see it.
type Ref = { title: string; by: string; handle: string; note: string; tags: string[]; url: string };
const REFS: Ref[] = [
  { title: 'A dark revenue dashboard with hover readouts', by: 'Babayanski', handle: 'Babayanski_12', note: 'KPI cards, a forecast line and quota bars with a breakdown tooltip.', tags: ['Dashboard', 'Chart', 'Tooltip'], url: 'https://marked.dev/ref/608ee0ae-b1d6-5c6d-b667-3bacb5e1123b' },
  { title: 'A dark collections dashboard for real estate', by: 'Rakibul', handle: 'rakibulism', note: 'Collection totals, weekly collections against schedule and an overdue table.', tags: ['Dashboard', 'Chart', 'Table'], url: 'https://marked.dev/ref/b0fb77f9-ea33-5fe5-99c7-9858ff5a8781' },
  { title: 'An AI visibility dashboard in three views', by: 'rico', handle: '_heyrico', note: 'A light analytics product with a score and coloured bars per platform.', tags: ['Dashboard', 'Chart', 'Data'], url: 'https://marked.dev/ref/019cfe36-4da3-5c57-bac5-640173cdab15' },
  { title: 'A budget page with category progress', by: 'Jubayer', handle: 'jubayer6910', note: 'Spending against budget, a burn-rate gauge and progress bars per category.', tags: ['Dashboard', 'Chart', 'Table'], url: 'https://marked.dev/ref/31104c1b-d002-5f15-8c52-687c062eda7c' },
  { title: 'A dashboard that previews its empty widgets', by: 'Max Podgorski', handle: 'maximepodgorski', note: 'Each empty widget shows the shape of what will fill it.', tags: ['Empty', 'Widget', 'Dashboard'], url: 'https://marked.dev/ref/c4286114-1706-5a7d-b180-21e32ea7c44c' },
  { title: 'A company preview beside its CRM table', by: 'DejvDesign', handle: 'dejvdesign', note: 'A record opens beside the list so the rows stay visible.', tags: ['Record', 'Panel', 'Open'], url: 'https://marked.dev/ref/33f6eba2-119b-53f4-b172-9a45e458d430' },
  { title: 'A dark analytics dashboard with blue charts', by: 'rico', handle: '_heyrico', note: 'Blue bar charts, a colour-coded breakdown and a compact sidebar.', tags: ['Dashboard', 'Chart', 'Data'], url: 'https://marked.dev/ref/d35e498d-432e-5e04-adbc-d13d31f67c13' },
  { title: 'A finance dashboard with agent activity', by: 'Charles Postiaux', handle: 'PostiauxCharles', note: 'Balances and recipients beside an assistant conversation with inline actions.', tags: ['Dashboard', 'Card', 'Chat'], url: 'https://marked.dev/ref/487a4094-fdba-5b7a-953f-d2a219309be0' },
  { title: 'A sidebar with three transitions to compare', by: 'Adam', handle: '_adamboyle', note: 'A dashboard sidebar dragged closed and open with snap, cascade and stroll.', tags: ['Sidebar', 'Drag', 'Transition'], url: 'https://marked.dev/ref/2f0ad1b7-f164-59ac-ac34-ab9ccddfa41b' },
  { title: 'A clean transactions dashboard', by: 'Akanksha', handle: 'uiakanksha_', note: 'Collected, failed, pending and refunded totals over a filterable table.', tags: ['Dashboard', 'Table', 'Filter'], url: 'https://marked.dev/ref/3ea60bb7-1288-58ee-9fcb-a0d529f342e9' },
];

const SITES = [
  { name: 'marked.dev', note: 'A library of interface references.', url: 'https://marked.dev' },
  { name: 'easyui.site', note: 'Source of the easyui components in this library (MIT).', url: 'https://easyui.site' },
  { name: 'Magic UI', note: 'Source of the Magic UI components in this library (MIT).', url: 'https://magicui.design' },
  { name: '21st.dev', note: 'A marketplace of community components.', url: 'https://21st.dev' },
];

export default function ReferencesPage() {
  return (
    <>
      <PageHeader title="References" lead="Interfaces worth studying. Each links to its page on marked.dev, where the author and the full work are. Nothing here is copied." />
      <section className="mb-10 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {REFS.map((r) => (
          <a key={r.url} href={r.url} target="_blank" rel="noreferrer" className="press group flex flex-col rounded-2xl border border-border bg-surface p-5 outline-none hover-fine:border-border-hover focus-visible:ring-2 focus-visible:ring-signal">
            <div className="flex items-start justify-between gap-3">
              <p className="text-[14px] font-medium leading-snug">{r.title}</p>
              <ArrowUpRight size={16} strokeWidth={1.6} className="mt-0.5 shrink-0 text-text-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none" />
            </div>
            <p className="mt-2 flex-1 text-[13px] leading-relaxed text-text-muted">{r.note}</p>
            <p className="mt-4 text-[12px] text-text-secondary">{r.by} <span className="text-text-muted">@{r.handle}</span></p>
            <div className="mt-2 flex flex-wrap gap-1.5">{r.tags.map((t) => <span key={t} className="rounded-md bg-surface-hover px-2 py-0.5 text-[11px] text-text-secondary">{t}</span>)}</div>
          </a>
        ))}
      </section>
      <h2 className="mb-4 text-[16px] font-medium tracking-[-0.01em]">Where the components come from</h2>
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {SITES.map((s) => (
          <li key={s.url}><a href={s.url} target="_blank" rel="noreferrer" className="press flex items-center justify-between rounded-xl border border-border bg-surface px-4 py-3 outline-none hover-fine:border-border-hover focus-visible:ring-2 focus-visible:ring-signal">
            <span><span className="block text-[14px] font-medium">{s.name}</span><span className="block text-[12px] text-text-muted">{s.note}</span></span>
            <ArrowUpRight size={15} strokeWidth={1.6} className="text-text-muted" />
          </a></li>
        ))}
      </ul>
    </>
  );
}
