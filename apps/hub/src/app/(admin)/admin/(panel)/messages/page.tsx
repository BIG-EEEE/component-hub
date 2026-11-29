import Link from 'next/link';
import { requireAdmin } from '@/lib/auth';
import { getMessage, listMessages, messageCounts, storage, type MessageStatus } from '@/lib/store';
import { mailStatus } from '@/lib/email';
import { AutoRead, MessageActions } from '@/components/admin/Actions';
import { Card, Empty, PageHead, when } from '@/components/admin/ui';
import { cn } from '@/lib/cn';

export const metadata = { title: 'Contact Messages' };

const FILTERS = [['inbox', 'Inbox'], ['unread', 'Unread'], ['read', 'Read'], ['archived', 'Archived'], ['all', 'All']] as const;

export default async function Messages({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; open?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const status = (FILTERS.some(([k]) => k === sp.status) ? sp.status : 'inbox') as MessageStatus | 'all' | 'inbox';
  const q = (sp.q ?? '').slice(0, 100);
  const list = listMessages({ q, status });
  const open = sp.open ? getMessage(sp.open) : undefined;
  const counts = messageCounts(), store = storage(), mail = mailStatus();
  const href = (o: Record<string, string>) => '/admin/messages?' + new URLSearchParams({ ...(q ? { q } : {}), status, ...o }).toString();

  return (
    <>
      <PageHead title="Contact Messages" lead="Messages from the public contact form. They are not visible to anyone who is not signed in as an admin." />
      {!store.durable && <div className="mb-4 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-[13px] leading-relaxed">Messages are <b>not kept</b> on this server: {store.reason} Until that is fixed the contact form only works if e-mail notifications are configured.</div>}
      {!mail.contactNotifications && <p className="mb-4 text-[13px] text-text-muted">E-mail notifications are off, so new messages appear here only. Set the e-mail variables listed under Integrations to turn them on.</p>}

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filter">
          {FILTERS.map(([k, label]) => (
            <Link key={k} role="tab" aria-selected={status === k} href={href({ status: k })} className={cn('press inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[13px]', status === k ? 'border-transparent bg-accent text-on-accent' : 'border-border text-text-secondary hover-fine:border-border-hover')}>
              {label}{k === 'unread' && counts.unread > 0 && <span className="tnum text-[12px] opacity-70">{counts.unread}</span>}
            </Link>
          ))}
        </div>
        <form action="/admin/messages" method="get" className="ml-auto flex gap-2">
          <input type="hidden" name="status" value={status} />
          <label htmlFor="mq" className="sr-only">Search messages</label>
          <input id="mq" name="q" defaultValue={q} placeholder="Search messages" className="h-9 w-full min-w-0 rounded-lg border border-border bg-surface px-3 text-[14px] outline-none placeholder:text-text-subtle focus:border-text-primary sm:w-56" />
        </form>
      </div>

      {list.length === 0 ? (
        <Empty title={q ? 'No messages match' : 'No messages here'} text={q ? 'Try a different search or filter.' : 'Messages sent through the contact page will appear here.'} />
      ) : (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
          <ul className="space-y-2">
            {list.map((m) => (
              <li key={m.id}>
                <Link href={href({ open: m.id })} className={cn('press block rounded-2xl border p-4 hover-fine:border-border-hover', open?.id === m.id ? 'border-text-primary bg-surface' : 'border-border bg-surface')}>
                  <span className="flex items-center justify-between gap-3"><span className={cn('truncate text-[14px]', m.status === 'unread' ? 'font-semibold' : 'font-medium')}>{m.subject}</span>{m.status === 'unread' && <span className="size-2 shrink-0 rounded-full bg-red-500" aria-label="Unread" />}</span>
                  <span className="mt-0.5 block truncate text-[12px] text-text-muted">{m.name} · {when(m.createdAt)}{m.status === 'archived' ? ' · archived' : ''}</span>
                  <span className="mt-1.5 line-clamp-2 text-[13px] text-text-secondary">{m.message}</span>
                </Link>
              </li>
            ))}
          </ul>
          {open ? (
            <Card className="self-start">
              <AutoRead id={open.id} unread={open.status === 'unread'} />
              <h2 className="text-[18px] font-semibold tracking-[-0.02em]">{open.subject}</h2>
              <p className="mt-1 text-[13px] text-text-muted">From {open.name} · <a href={`mailto:${open.email}`} className="underline underline-offset-4 hover:text-text-primary">{open.email}</a> · {when(open.createdAt)}</p>
              <p className="mt-5 whitespace-pre-wrap break-words text-[14px] leading-relaxed">{open.message}</p>
              <div className="mt-6 border-t border-border pt-4"><MessageActions id={open.id} status={open.status} /></div>
            </Card>
          ) : <Empty title="Select a message" text="Pick one from the list to read it." />}
        </div>
      )}
    </>
  );
}
