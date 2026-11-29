import { requireAdmin } from '@/lib/auth';
import { SESSION_TTL_S, envAdmins, ownerEmail } from '@/lib/auth-core';
import { listAdmins, storage } from '@/lib/store';
import { AdminsManager } from '@/components/admin/Actions';
import { Card, PageHead, when } from '@/components/admin/ui';
import { site } from '@/site.config';

export const metadata = { title: 'Settings' };

export default async function Settings() {
  const me = await requireAdmin();
  const registered = listAdmins(), st = storage();
  const fromEnv = envAdmins();
  return (
    <>
      <PageHead title="Settings" lead="Who can sign in, how long sessions last, and where this site keeps its data." />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card title="Administrators" source="Everyone listed can sign in with an e-mailed code. There is no password and no public sign-up.">
          <ul className="mb-4 divide-y divide-border rounded-xl border border-border">
            {fromEnv.map((e) => <li key={e} className="flex items-center justify-between gap-3 px-3 py-2 text-[14px]"><span className="truncate">{e}</span><span className="text-[12px] text-text-muted">{e === ownerEmail() ? 'Owner · server environment' : 'Server environment'}</span></li>)}
            {registered.map((a) => <li key={a.email} className="flex items-center justify-between gap-3 px-3 py-2 text-[14px]"><span className="truncate">{a.email}</span><span className="text-[12px] text-text-muted">Added {when(a.addedAt)}</span></li>)}
          </ul>
          <AdminsManager removable={registered.map((a) => a.email)} canManage={me.role === 'owner'} />
          {!st.durable && me.role === 'owner' && <p className="mt-3 text-[12px] text-amber-600 dark:text-amber-400">Addresses added here are kept in this server&rsquo;s storage, which is not persistent right now. For a permanent admin, add the address to ADMIN_EMAILS.</p>}
        </Card>
        <Card title="Your session" source="Sessions are signed cookies (HttpOnly, SameSite=Strict). To sign everyone out at once, change ADMIN_SESSION_EPOCH on the server.">
          <dl className="grid grid-cols-[110px_1fr] gap-y-2 text-[14px]">
            <dt className="text-text-muted">Signed in as</dt><dd className="truncate">{me.sub}</dd>
            <dt className="text-text-muted">Role</dt><dd className="capitalize">{me.role}</dd>
            <dt className="text-text-muted">Started</dt><dd>{when(new Date(me.iat * 1000).toISOString())}</dd>
            <dt className="text-text-muted">Expires</dt><dd>{when(new Date(me.exp * 1000).toISOString())} ({Math.round(SESSION_TTL_S / 3600)} hours after sign-in)</dd>
          </dl>
        </Card>
        <Card title="Site" source="Set in the app configuration and environment, not here.">
          <dl className="grid grid-cols-[110px_1fr] gap-y-2 text-[14px]"><dt className="text-text-muted">Name</dt><dd>{site.name}</dd><dt className="text-text-muted">Address</dt><dd className="break-all">{site.url}</dd></dl>
        </Card>
        <Card title="Data storage" source="Contact messages, health history and the last audit are stored here.">
          <dl className="grid grid-cols-[110px_1fr] gap-y-2 text-[14px]"><dt className="text-text-muted">Persistent</dt><dd>{st.durable ? 'Yes' : 'No'}</dd><dt className="text-text-muted">Note</dt><dd className="text-text-secondary">{st.reason}</dd></dl>
        </Card>
      </div>
    </>
  );
}
