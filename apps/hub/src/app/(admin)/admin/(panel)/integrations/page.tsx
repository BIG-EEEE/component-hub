import { requireAdmin } from '@/lib/auth';
import { adminConfig, otpDelivery } from '@/lib/auth-core';
import { IntegrationForm } from '@/components/admin/IntegrationForm';
import { analyticsStatus, gscStatus, integrationState } from '@/lib/integrations';
import { mailStatus } from '@/lib/email';
import { storage } from '@/lib/store';
import { Card, PageHead, StateBadge } from '@/components/admin/ui';

export const metadata = { title: 'Integrations' };

type Row = { name: string; state: string; text: string; vars: string[]; missing: string[]; guide: string };

export default async function Integrations() {
  await requireAdmin();
  const gsc = gscStatus(), an = analyticsStatus(), mail = mailStatus(), st = storage(), cfg = adminConfig(), otp = otpDelivery();
  const link = 'underline underline-offset-2 hover-fine:text-text-primary';
  const ext = { target: '_blank', rel: 'noopener noreferrer' } as const;
  const rows: Row[] = [
    { name: 'E-mail (Resend)', state: mail.configured ? 'unchecked' : 'unconfigured', text: 'Sends sign-in codes and, if CONTACT_TO_EMAIL is set, a notice for each contact message. A real delivery is never simulated.', vars: ['RESEND_API_KEY', 'CONTACT_FROM_EMAIL', 'OTP_FROM_EMAIL', 'CONTACT_TO_EMAIL'], missing: mail.missing, guide: 'docs/admin-setup.md#e-mail' },
    { name: 'Message storage', state: st.durable ? 'operational' : 'degraded', text: st.reason, vars: ['DATA_DIR'], missing: [], guide: 'docs/admin-setup.md#storage' },
    { name: 'Admin sign-in', state: cfg.configured ? 'operational' : 'down', text: `${cfg.admins} registered in the environment. Codes are delivered by ${otp === 'email' ? 'e-mail' : otp === 'console' ? 'the server console (development only)' : 'nothing yet, so sign-in cannot start in production'}.`, vars: ['ADMIN_EMAILS', 'ADMIN_SESSION_SECRET', 'ADMIN_SESSION_EPOCH'], missing: cfg.problems, guide: 'docs/admin-setup.md#sign-in' },
  ];
  return (
    <>
      <PageHead title="Integrations" lead="Connect Plausible and Search Console here, test them, and see what else is set up. Secrets are encrypted on the server and are never shown again after you save them." />
      <div className="space-y-4">
        <Card>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0"><h2 className="text-[16px] font-medium tracking-[-0.01em]">Website analytics (Plausible)</h2><p className="mt-1 max-w-[70ch] text-[13px] leading-relaxed text-text-muted">{an.note} This feeds the visitor numbers and the AI referral traffic on AI Search &amp; GEO. The tracking script on the public pages is already installed.</p></div>
            <StateBadge state={an.connected ? 'operational' : 'unconfigured'} />
          </div>
          <IntegrationForm id="plausible" initial={integrationState('plausible')}>
            <ol className="list-decimal space-y-1.5 pl-5">
              <li>Open <a href="https://plausible.io/sites" {...ext} className={link}>plausible.io</a> and sign in. Make sure your site is listed there exactly as <code className="font-mono">nexxbuild.org</code>.</li>
              <li>Click your name (top right), then <b className="font-medium text-text-primary">Settings</b>, then <b className="font-medium text-text-primary">API Keys</b>.</li>
              <li>Click <b className="font-medium text-text-primary">New API Key</b>, choose the <b className="font-medium text-text-primary">Stats API</b> type, give it a name such as &ldquo;NexxBuild admin&rdquo;, and create it.</li>
              <li>Copy the key (Plausible shows it once) and paste it into <b className="font-medium text-text-primary">Stats API key</b> below.</li>
              <li>Enter <code className="font-mono">nexxbuild.org</code> as the site. Leave the host empty unless you run Plausible on your own server.</li>
              <li>Click <b className="font-medium text-text-primary">Save and test</b>. A green message means it works.</li>
            </ol>
          </IntegrationForm>
        </Card>
        <Card>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0"><h2 className="text-[16px] font-medium tracking-[-0.01em]">Google Search Console</h2><p className="mt-1 max-w-[70ch] text-[13px] leading-relaxed text-text-muted">{gsc.note} Read only: this can never change anything in your Search Console.</p></div>
            <StateBadge state={gsc.connected ? 'operational' : 'unconfigured'} />
          </div>
          <IntegrationForm id="gsc" initial={integrationState('gsc')}>
            <ol className="list-decimal space-y-1.5 pl-5">
              <li>Open <a href="https://console.cloud.google.com/projectcreate" {...ext} className={link}>Google Cloud</a> and create a project (any name), or pick one you already have.</li>
              <li>Open <a href="https://console.cloud.google.com/apis/library/searchconsole.googleapis.com" {...ext} className={link}>the Search Console API page</a> and click <b className="font-medium text-text-primary">Enable</b>.</li>
              <li>Open <a href="https://console.cloud.google.com/iam-admin/serviceaccounts" {...ext} className={link}>Service accounts</a>, click <b className="font-medium text-text-primary">Create service account</b>, name it (for example &ldquo;nexxbuild-search&rdquo;) and finish. It needs no roles.</li>
              <li>Open the new account, go to <b className="font-medium text-text-primary">Keys</b>, then <b className="font-medium text-text-primary">Add key</b>, <b className="font-medium text-text-primary">Create new key</b>, choose <b className="font-medium text-text-primary">JSON</b>. A file downloads.</li>
              <li>Open that file in a text editor, copy everything, and paste it into <b className="font-medium text-text-primary">Service-account key</b> below.</li>
              <li>In <a href="https://search.google.com/search-console" {...ext} className={link}>Search Console</a> open <b className="font-medium text-text-primary">Settings</b>, then <b className="font-medium text-text-primary">Users and permissions</b>, then <b className="font-medium text-text-primary">Add user</b>. Paste the service account&rsquo;s e-mail (shown here once the key is saved) with Restricted access.</li>
              <li>Enter the property as listed in Search Console, for example <code className="font-mono">sc-domain:nexxbuild.org</code>, then click <b className="font-medium text-text-primary">Save and test</b>.</li>
            </ol>
          </IntegrationForm>
        </Card>
        {rows.map((r) => (
          <Card key={r.name}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0"><h2 className="text-[16px] font-medium tracking-[-0.01em]">{r.name}</h2><p className="mt-1 max-w-[70ch] text-[13px] leading-relaxed text-text-muted">{r.text}</p></div>
              <StateBadge state={r.state} />
            </div>
            <div className="mt-4 flex flex-wrap gap-1.5">{r.vars.map((v) => <code key={v} className="rounded-md border border-border px-2 py-0.5 font-mono text-[12px] text-text-secondary">{v}</code>)}</div>
            {r.missing.length > 0 && <p className="mt-3 text-[13px] text-amber-600 dark:text-amber-400">Missing: {r.missing.join(', ')}</p>}
            <p className="mt-3 text-[12px] text-text-muted">Setup steps: <code className="font-mono">{r.guide}</code></p>
          </Card>
        ))}
      </div>
    </>
  );
}
