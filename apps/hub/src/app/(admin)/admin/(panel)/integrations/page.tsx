import { requireAdmin } from '@/lib/auth';
import { adminConfig, otpDelivery } from '@/lib/auth-core';
import { analyticsStatus, gscStatus } from '@/lib/integrations';
import { mailStatus } from '@/lib/email';
import { storage } from '@/lib/store';
import { Card, PageHead, StateBadge } from '@/components/admin/ui';

export const metadata = { title: 'Integrations' };

type Row = { name: string; state: string; text: string; vars: string[]; missing: string[]; guide: string };

export default async function Integrations() {
  await requireAdmin();
  const gsc = gscStatus(), an = analyticsStatus(), mail = mailStatus(), st = storage(), cfg = adminConfig(), otp = otpDelivery();
  const rows: Row[] = [
    { name: 'Google Search Console', state: gsc.connected ? 'operational' : 'unconfigured', text: gsc.note, vars: ['GSC_SITE_URL', 'GSC_SERVICE_ACCOUNT_JSON'], missing: gsc.missing, guide: 'docs/admin-setup.md#google-search-console' },
    { name: 'Website analytics (Plausible)', state: an.connected ? 'operational' : 'unconfigured', text: an.note + ' The tracking script is added to public pages only when NEXT_PUBLIC_PLAUSIBLE_DOMAIN is set.', vars: ['NEXT_PUBLIC_PLAUSIBLE_DOMAIN', 'PLAUSIBLE_API_KEY', 'PLAUSIBLE_SITE_ID', 'PLAUSIBLE_HOST'], missing: an.missing, guide: 'docs/admin-setup.md#analytics' },
    { name: 'E-mail (Resend)', state: mail.configured ? 'unchecked' : 'unconfigured', text: 'Sends sign-in codes and, if CONTACT_TO_EMAIL is set, a notice for each contact message. A real delivery is never simulated.', vars: ['RESEND_API_KEY', 'CONTACT_FROM_EMAIL', 'OTP_FROM_EMAIL', 'CONTACT_TO_EMAIL'], missing: mail.missing, guide: 'docs/admin-setup.md#e-mail' },
    { name: 'Message storage', state: st.durable ? 'operational' : 'degraded', text: st.reason, vars: ['DATA_DIR'], missing: [], guide: 'docs/admin-setup.md#storage' },
    { name: 'Admin sign-in', state: cfg.configured ? 'operational' : 'down', text: `${cfg.admins} registered in the environment. Codes are delivered by ${otp === 'email' ? 'e-mail' : otp === 'console' ? 'the server console (development only)' : 'nothing yet, so sign-in cannot start in production'}.`, vars: ['ADMIN_EMAILS', 'ADMIN_SESSION_SECRET', 'ADMIN_SESSION_EPOCH'], missing: cfg.problems, guide: 'docs/admin-setup.md#sign-in' },
  ];
  return (
    <>
      <PageHead title="Integrations" lead="What is connected, what is missing, and the server variables each one needs. Values are never shown here and never reach the browser." />
      <div className="space-y-4">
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
