'use client';
import { CheckCircle2, ChevronDown, Loader2, XCircle } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { CopyButton } from '@/components/CopyButton';
import { cn } from '@/lib/cn';

type FieldState = { name: string; secret: boolean; source: 'admin' | 'server' | null; value?: string };
type State = { fields: FieldState[]; serviceEmail?: string | null };
type Result = { ok: boolean; message: string; hint?: string };

const LABELS: Record<string, { label: string; placeholder: string; help?: string; area?: boolean }> = {
  PLAUSIBLE_API_KEY: { label: 'Stats API key', placeholder: 'Paste the key from Plausible', help: 'Stored encrypted. It is never shown again.' },
  PLAUSIBLE_SITE_ID: { label: 'Site in Plausible', placeholder: 'nexxbuild.org', help: 'Exactly as it appears in Plausible, without https://.' },
  PLAUSIBLE_HOST: { label: 'Host (only if you run Plausible yourself)', placeholder: 'https://plausible.io', help: 'Leave empty for Plausible Cloud. Must start with https://.' },
  GSC_SERVICE_ACCOUNT_JSON: { label: 'Service-account key (JSON)', placeholder: '{ "type": "service_account", "client_email": "...", "private_key": "..." }', help: 'Paste the whole file you downloaded from Google Cloud. Stored encrypted. It is never shown again.', area: true },
  GSC_SITE_URL: { label: 'Property in Search Console', placeholder: 'sc-domain:nexxbuild.org', help: 'sc-domain:nexxbuild.org for a domain property, or https://nexxbuild.org/ (with the slash) for a URL-prefix one.' },
};
const input = 'w-full min-w-0 rounded-lg border border-border bg-surface px-3 text-[14px] outline-none focus-visible:ring-2 focus-visible:ring-signal';
const SRC = { admin: 'Saved here', server: 'Set on the server', none: 'Not set' } as const;

/** Add, test and remove one integration's settings. Secret values go to the server and never come back. */
export function IntegrationForm({ id, initial, children }: { id: 'plausible' | 'gsc'; initial: State; children: ReactNode }) {
  const router = useRouter();
  const [state, setState] = useState(initial);
  const [values, setValues] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<'test' | 'save' | 'clear' | null>(null);
  const [result, setResult] = useState<Result | null>(null);

  const call = async (action: 'test' | 'save' | 'clear') => {
    const res = await fetch('/api/admin/integrations', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id, action, values }) });
    return { ok: res.ok, data: (await res.json().catch(() => ({}))) as { error?: string; result?: Result; state?: State } };
  };
  const run = async (action: 'test' | 'save' | 'clear') => {
    setBusy(action); setResult(null);
    try {
      const { ok, data } = await call(action);
      if (!ok) { setResult({ ok: false, message: data.error ?? 'Something went wrong.' }); return; }
      if (action === 'test') { setResult(data.result ?? null); return; }
      if (data.state) setState(data.state);
      setValues({});
      router.refresh();
      if (action === 'clear') { setResult({ ok: true, message: 'Removed what was saved here. Anything set on the server still applies.' }); return; }
      // After saving, check it straight away so a wrong value shows up now and not on a dashboard later.
      const t = await call('test');
      setResult(t.ok && t.data.result ? { ...t.data.result, message: 'Saved. ' + t.data.result.message } : { ok: false, message: 'Saved, but the test could not run.' });
    } catch { setResult({ ok: false, message: 'Could not reach the server.' }); }
    finally { setBusy(null); }
  };
  const dirty = Object.values(values).some((v) => v.trim());
  const hasSaved = state.fields.some((f) => f.source === 'admin');

  return (
    <div className="mt-5 border-t border-border pt-5">
      <details className="group mb-5 rounded-xl border border-border">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-4 text-[14px] font-medium outline-none focus-visible:ring-2 focus-visible:ring-signal">
          How to set this up<ChevronDown size={15} strokeWidth={1.6} className="text-text-muted transition-transform duration-200 group-open:rotate-180" />
        </summary>
        <div className="border-t border-border px-4 py-4 text-[13.5px] leading-relaxed text-text-secondary">{children}</div>
      </details>

      {id === 'gsc' && state.serviceEmail && (
        <div className="mb-5 rounded-xl border border-border bg-bg p-3">
          <p className="text-[13px] text-text-muted">Add this e-mail as a user of your property in Search Console (Settings, then Users and permissions):</p>
          <div className="mt-2 flex items-center gap-2"><code className="min-w-0 flex-1 truncate font-mono text-[12.5px]">{state.serviceEmail}</code><CopyButton text={state.serviceEmail} label="Copy e-mail" /></div>
        </div>
      )}

      <form onSubmit={(e) => { e.preventDefault(); if (dirty) void run('save'); }} className="grid gap-4">
        {state.fields.map((f) => {
          const l = LABELS[f.name]!;
          const src = f.source ? SRC[f.source] : SRC.none;
          const placeholder = f.secret && f.source ? 'Saved. Leave empty to keep it, or paste a new one.' : f.source && f.value ? f.value : l.placeholder;
          return (
            <label key={f.name} className="block text-[13px] text-text-muted">
              <span className="flex items-center justify-between gap-3"><span>{l.label}</span><span className={cn('rounded-full px-2 py-0.5 text-[11.5px]', f.source ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400' : 'bg-surface-hover')}>{src}</span></span>
              {l.area
                ? <textarea value={values[f.name] ?? ''} onChange={(e) => setValues((v) => ({ ...v, [f.name]: e.target.value }))} rows={5} spellCheck={false} autoComplete="off" placeholder={placeholder} className={cn(input, 'mt-1 resize-y py-2 font-mono text-[12.5px]')} />
                : <input type={f.secret ? 'password' : 'text'} value={values[f.name] ?? ''} onChange={(e) => setValues((v) => ({ ...v, [f.name]: e.target.value }))} spellCheck={false} autoComplete="off" placeholder={placeholder} className={cn(input, 'mt-1 h-10')} />}
              {l.help && <span className="mt-1 block text-[12px]">{l.help}</span>}
            </label>
          );
        })}

        <div className="flex flex-wrap items-center gap-2">
          <button type="button" disabled={busy !== null} onClick={() => void run('test')} className="press inline-flex h-10 items-center gap-2 rounded-lg border border-border px-4 text-[13px] font-medium outline-none hover-fine:bg-surface-hover focus-visible:ring-2 focus-visible:ring-signal disabled:opacity-60">
            {busy === 'test' && <Loader2 size={14} className="animate-spin" />}Test connection
          </button>
          <button type="submit" disabled={busy !== null || !dirty} className="press inline-flex h-10 items-center gap-2 rounded-lg bg-accent px-4 text-[13px] font-medium text-on-accent outline-none focus-visible:ring-2 focus-visible:ring-signal disabled:opacity-50">
            {busy === 'save' && <Loader2 size={14} className="animate-spin" />}Save and test
          </button>
          {hasSaved && (
            <button type="button" disabled={busy !== null} onClick={() => void run('clear')} className="press inline-flex h-10 items-center rounded-lg px-3 text-[13px] text-text-muted outline-none hover-fine:text-red-500 focus-visible:ring-2 focus-visible:ring-signal disabled:opacity-60">Remove saved values</button>
          )}
        </div>

        <div role="status" aria-live="polite">
          {result && (
            <div className={cn('flex items-start gap-2.5 rounded-xl border p-3 text-[13.5px]', result.ok ? 'border-emerald-500/30 bg-emerald-500/10' : 'border-red-500/30 bg-red-500/10')}>
              {result.ok ? <CheckCircle2 size={17} strokeWidth={1.8} className="mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-400" /> : <XCircle size={17} strokeWidth={1.8} className="mt-0.5 shrink-0 text-red-500" />}
              <div className="min-w-0"><p className="font-medium">{result.message}</p>{result.hint && <p className="mt-1 text-text-secondary">{result.hint}</p>}</div>
            </div>
          )}
        </div>
      </form>
    </div>
  );
}
