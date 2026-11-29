'use client';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Check, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useId, useState, type FormEvent } from 'react';
import { cn } from '@/lib/cn';

type Field = 'name' | 'email' | 'subject' | 'message';
const LIMITS = { name: 80, subject: 120, message: 4000 };

type Initial = { subject?: string; message?: string };

/**
 * The public contact form. The server re-checks everything; this only makes mistakes easy to fix.
 * The page is built ahead of time: the form is in the HTML, the signed token comes from /api/contact/form when it appears, and a
 * ?topic= in the address pre-fills the subject and message (until the address is known, the plain form is shown).
 */
export function ContactForm({ topics, initial }: { topics?: Record<string, Initial>; initial?: Initial }) {
  return <Suspense fallback={<Loader initial={initial} />}><WithTopic topics={topics} initial={initial} /></Suspense>;
}

function WithTopic({ topics, initial }: { topics?: Record<string, Initial>; initial?: Initial }) {
  const topic = useSearchParams().get('topic');
  return <Loader key={topic ?? 'general'} initial={topic && topics?.[topic] ? topics[topic] : initial} />;
}

function Loader({ initial }: { initial?: Initial }) {
  const [cfg, setCfg] = useState<{ token: string; available: boolean } | null>(null);
  useEffect(() => { fetch('/api/contact/form', { cache: 'no-store' }).then((r) => r.json()).then((j) => setCfg({ token: String(j.token ?? ''), available: Boolean(j.available) })).catch(() => setCfg({ token: '', available: true })); }, []);
  return <FormBody token={cfg?.token ?? ''} available={cfg ? cfg.available : true} initial={initial} />;
}

function FormBody({ token, available, initial }: { token: string; available: boolean; initial?: Initial }) {
  const reduced = useReducedMotion();
  const uid = useId();
  const [values, setValues] = useState({ name: '', email: '', subject: initial?.subject ?? '', message: initial?.message ?? '' });
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [failure, setFailure] = useState('');

  const set = (k: Field) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => { setValues((v) => ({ ...v, [k]: e.target.value })); if (errors[k]) setErrors((x) => ({ ...x, [k]: undefined })); };

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (busy) return;
    const formEl = e.currentTarget;
    const form = new FormData(formEl);
    const local: Partial<Record<Field, string>> = {};
    if (!values.name.trim()) local.name = 'Enter your name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(values.email.trim())) local.email = 'Enter a valid e-mail address.';
    if (values.subject.trim().length < 3) local.subject = 'Add a short subject.';
    if (values.message.trim().length < 10) local.message = 'Write at least 10 characters.';
    setErrors(local); setFailure('');
    if (Object.keys(local).length) { requestAnimationFrame(() => (formEl.querySelector('[aria-invalid="true"]') as HTMLElement | null)?.focus()); return; }

    setBusy(true);
    try {
      const res = await fetch('/api/contact', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...values, website: form.get('website') ?? '', t: token }) });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; message?: string; errors?: Partial<Record<Field, string>> };
      if (res.ok && data.ok) { setDone(data.message ?? 'Thanks, your message was received.'); return; }
      if (data.errors) setErrors(data.errors);
      setFailure(data.message ?? 'Something went wrong. Please try again.');
    } catch { setFailure('Could not reach the server. Check your connection and try again.'); }
    finally { setBusy(false); }
  };

  const input = 'mt-1.5 w-full rounded-xl border bg-surface px-3.5 text-[15px] outline-none transition-colors placeholder:text-text-subtle focus:border-text-primary';
  const err = (k: Field) => (errors[k] ? 'border-red-500/60' : 'border-border');

  if (!available) {
    return <div className="rounded-2xl border border-border bg-surface p-6"><h2 className="text-[16px] font-medium">The contact form is not connected yet</h2><p className="mt-1.5 text-[14px] leading-relaxed text-text-muted">Messages cannot be delivered from this server right now. Please use GitHub or NexxBuild instead.</p></div>;
  }

  return (
    <AnimatePresence mode="wait" initial={false}>
      {done ? (
        <motion.div key="ok" initial={{ opacity: 0, y: reduced ? 0 : 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl border border-border bg-surface p-8 text-center" role="status">
          <div className="mx-auto mb-4 grid size-12 place-items-center rounded-full bg-emerald-500/15 text-emerald-500"><Check size={24} strokeWidth={2} /></div>
          <h2 className="text-[18px] font-semibold tracking-[-0.02em]">{done}</h2>
          <p className="mt-1.5 text-[14px] text-text-muted">If your message needs an answer, it will go to the address you gave.</p>
        </motion.div>
      ) : (
        <motion.form key="form" onSubmit={submit} noValidate initial={false} className="relative rounded-2xl border border-border bg-surface p-5 sm:p-6" aria-describedby={failure ? uid + 'fail' : undefined}>
          <h2 className="text-[16px] font-medium tracking-[-0.01em]">Send a message</h2>
          <p className="mt-1 text-[13px] text-text-muted">Fields marked <span aria-hidden>*</span><span className="sr-only">with an asterisk</span> are required.</p>
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={uid + 'n'} className="text-[13px] font-medium">Name <span aria-hidden className="text-text-muted">*</span></label>
              <input id={uid + 'n'} name="name" autoComplete="name" required maxLength={LIMITS.name} value={values.name} onChange={set('name')} aria-invalid={!!errors.name} aria-describedby={errors.name ? uid + 'ne' : undefined} className={cn(input, 'h-11', err('name'))} />
              {errors.name && <p id={uid + 'ne'} className="mt-1 text-[13px] text-red-500">{errors.name}</p>}
            </div>
            <div>
              <label htmlFor={uid + 'e'} className="text-[13px] font-medium">E-mail <span aria-hidden className="text-text-muted">*</span></label>
              <input id={uid + 'e'} name="email" type="email" inputMode="email" autoComplete="email" required maxLength={254} value={values.email} onChange={set('email')} aria-invalid={!!errors.email} aria-describedby={errors.email ? uid + 'ee' : undefined} className={cn(input, 'h-11', err('email'))} />
              {errors.email && <p id={uid + 'ee'} className="mt-1 text-[13px] text-red-500">{errors.email}</p>}
            </div>
          </div>
          <div className="mt-4">
            <label htmlFor={uid + 's'} className="text-[13px] font-medium">Subject <span aria-hidden className="text-text-muted">*</span></label>
            <input id={uid + 's'} name="subject" required maxLength={LIMITS.subject} value={values.subject} onChange={set('subject')} aria-invalid={!!errors.subject} aria-describedby={errors.subject ? uid + 'se' : undefined} className={cn(input, 'h-11', err('subject'))} />
            {errors.subject && <p id={uid + 'se'} className="mt-1 text-[13px] text-red-500">{errors.subject}</p>}
          </div>
          <div className="mt-4">
            <label htmlFor={uid + 'm'} className="text-[13px] font-medium">Message <span aria-hidden className="text-text-muted">*</span></label>
            <textarea id={uid + 'm'} name="message" required rows={6} maxLength={LIMITS.message} value={values.message} onChange={set('message')} aria-invalid={!!errors.message} aria-describedby={uid + 'mh'} className={cn(input, 'resize-y py-3 leading-relaxed', err('message'))} />
            <p id={uid + 'mh'} className="mt-1 flex justify-between text-[12px] text-text-muted"><span className={errors.message ? 'text-[13px] text-red-500' : ''}>{errors.message ?? ''}</span><span className="tnum">{values.message.length} / {LIMITS.message}</span></p>
          </div>
          {/* A person never sees this field. A bot that fills it is ignored. */}
          <div className="absolute -left-[9999px] h-0 w-0 overflow-hidden" aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off" defaultValue="" /></label></div>
          {failure && <p id={uid + 'fail'} role="alert" className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-[13px]">{failure}</p>}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <p className="max-w-[46ch] text-[12px] leading-relaxed text-text-muted">We use your name, e-mail and message only to read and answer it. See the <Link href="/privacy" className="underline underline-offset-4 hover:text-text-primary">privacy page</Link>.</p>
            <button type="submit" disabled={busy} className="press inline-flex h-11 items-center gap-2 rounded-xl bg-accent px-5 text-[14px] font-medium text-on-accent outline-none focus-visible:ring-2 focus-visible:ring-signal disabled:opacity-60">{busy && <Loader2 size={16} className="animate-spin" />}{busy ? 'Sending…' : 'Send message'}</button>
          </div>
        </motion.form>
      )}
    </AnimatePresence>
  );
}
