'use client';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, Check, Loader2, Mail, ShieldCheck, Sparkles } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { OTPInput } from '@hub/registry/otp-input';
import { cn } from '@/lib/cn';

type Step = 'email' | 'code' | 'done';

/** johndoe@gmail.com becomes jo•••@gmail.com, so the page confirms where the code went without printing the whole address. */
const mask = (e: string) => e.replace(/^(.{1,2})[^@]*(@.*)$/, (_, a: string, b: string) => a + '•••' + b);

const post = async (url: string, body: unknown) => {
  const res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const data = (await res.json().catch(() => ({}))) as { ok?: boolean; message?: string; devCode?: string; redirect?: string };
  return { status: res.status, ...data };
};

/** Sign-in in two moves: an e-mail, then the 6-digit code that was sent to it. */
export function LoginForm() {
  const reduced = useReducedMotion();
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [shake, setShake] = useState(0);
  const [devCode, setDevCode] = useState('');
  const [wait, setWait] = useState(0);
  const typing = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => { if (wait <= 0) return; const t = setTimeout(() => setWait((w) => w - 1), 1000); return () => clearTimeout(t); }, [wait]);
  useEffect(() => () => { if (typing.current) clearInterval(typing.current); }, []);

  const request = async (e?: FormEvent) => {
    e?.preventDefault();
    if (busy) return;
    setBusy(true); setError('');
    const r = await post('/api/admin/login/request', { email });
    setBusy(false);
    if (r.status !== 200) { setError(r.message ?? 'Something went wrong. Try again.'); setShake((n) => n + 1); return; }
    setDevCode(r.devCode ?? ''); setCode(''); setWait(30); setStep('code');
  };

  const verify = async (value: string) => {
    if (busy) return;
    setBusy(true); setError('');
    const r = await post('/api/admin/login/verify', { email, code: value });
    if (r.status === 200 && r.ok) {
      setStep('done');
      setTimeout(() => { window.location.assign(r.redirect ?? '/admin'); }, reduced ? 200 : 900);
      return;
    }
    setBusy(false);
    setError(r.message ?? 'That code is not right.');
    setShake((n) => n + 1);
    setCode('');
  };

  /** Development only: types the code in digit by digit, so the entry can be seen working without leaving the page. */
  const autofill = () => {
    if (!devCode || typing.current) return;
    let i = 0;
    setCode('');
    typing.current = setInterval(() => {
      i += 1;
      setCode(devCode.slice(0, i));
      if (i >= devCode.length) { clearInterval(typing.current!); typing.current = null; void verify(devCode); }
    }, reduced ? 0 : 110);
  };

  const shakeAnim = reduced || shake === 0 ? { x: 0 } : { x: [0, -10, 9, -6, 4, 0] };

  return (
    <div className="w-full max-w-[400px]">
      <AnimatePresence mode="wait" initial={false}>
        {step === 'email' && (
          <motion.form key="email" onSubmit={request} initial={{ opacity: 0, y: reduced ? 0 : 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: reduced ? 0 : -8 }} transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }} noValidate>
            <div className="mb-6 grid size-12 place-items-center rounded-2xl border border-border bg-surface"><ShieldCheck size={22} strokeWidth={1.6} /></div>
            <h1 className="text-[24px] font-semibold tracking-[-0.03em]">Admin sign-in</h1>
            <p className="mt-1.5 text-[14px] leading-relaxed text-text-muted">Enter your registered e-mail. If it is on the list, we send you a 6-digit code. There is no password.</p>
            <label htmlFor="admin-email" className="mt-6 block text-[13px] font-medium">E-mail</label>
            <motion.div animate={shakeAnim} transition={{ duration: 0.4 }} key={'e' + shake}>
              <div className={cn('mt-1.5 flex h-12 items-center gap-2.5 rounded-xl border bg-surface px-3.5 transition-colors focus-within:border-text-primary', error ? 'border-red-500/60' : 'border-border')}>
                <Mail size={16} strokeWidth={1.6} className="text-text-muted" aria-hidden />
                <input id="admin-email" type="email" inputMode="email" autoComplete="email" autoFocus required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" aria-invalid={!!error} aria-describedby={error ? 'admin-error' : undefined}
                  className="h-full min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-text-subtle" />
              </div>
            </motion.div>
            {error && <p id="admin-error" role="alert" className="mt-2 text-[13px] text-red-500">{error}</p>}
            <button type="submit" disabled={busy || !email.includes('@')} className="press mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-accent text-[14px] font-medium text-on-accent outline-none transition-opacity focus-visible:ring-2 focus-visible:ring-signal disabled:opacity-50">
              {busy ? <Loader2 size={16} className="animate-spin" /> : null}{busy ? 'Sending…' : 'Send code'}
            </button>
          </motion.form>
        )}

        {step === 'code' && (
          <motion.div key="code" initial={{ opacity: 0, y: reduced ? 0 : 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: reduced ? 0 : -8 }} transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}>
            <button type="button" onClick={() => { setStep('email'); setError(''); setCode(''); }} className="press -ml-1 mb-4 inline-flex h-8 items-center gap-1.5 rounded-lg px-1.5 text-[13px] text-text-muted hover:text-text-primary"><ArrowLeft size={14} strokeWidth={1.6} /> Use a different e-mail</button>
            <h1 className="text-[24px] font-semibold tracking-[-0.03em]">Enter your code</h1>
            <p className="mt-1.5 text-[14px] leading-relaxed text-text-muted">If <span className="text-text-secondary">{mask(email)}</span> is registered, a 6-digit code is on its way. It works once and expires in 10 minutes.</p>

            <motion.div key={'c' + shake} animate={shakeAnim} transition={{ duration: 0.4 }} className="mt-6">
              <OTPInput length={6} value={code} onChange={setCode} onComplete={verify} autoFocus disabled={busy} aria-label="6-digit sign-in code" className="justify-between gap-1.5"
                boxClassName={cn('!h-14 !w-full min-w-0 !rounded-xl !text-xl border-border bg-surface text-text-primary dark:border-border dark:bg-surface dark:text-text-primary focus:border-text-primary', error && 'border-red-500/60 dark:border-red-500/60')} />
            </motion.div>
            <div className="mt-3 flex min-h-5 items-center justify-between text-[13px]">
              <span role="alert" className="text-red-500">{error}</span>
              {busy && <span className="inline-flex items-center gap-1.5 text-text-muted"><Loader2 size={13} className="animate-spin" /> Checking…</span>}
            </div>

            {devCode && (
              <button type="button" onClick={autofill} className="press mt-4 inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-border text-[13px] text-text-secondary hover:border-border-hover">
                <Sparkles size={14} strokeWidth={1.6} /> Development: fill in <span className="font-mono tracking-widest">{devCode}</span>
              </button>
            )}

            <p className="mt-5 text-[13px] text-text-muted">
              Nothing arrived?{' '}
              {wait > 0 ? <span className="tnum">Send again in {wait}s</span> : <button type="button" onClick={() => request()} className="text-text-primary underline underline-offset-4">Send a new code</button>}
            </p>
          </motion.div>
        )}

        {step === 'done' && (
          <motion.div key="done" initial={{ opacity: 0, scale: reduced ? 1 : 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: 'spring', duration: 0.5, bounce: 0.25 }} className="text-center">
            <motion.div initial={{ scale: reduced ? 1 : 0.4 }} animate={{ scale: 1 }} transition={{ type: 'spring', duration: 0.6, bounce: 0.5 }} className="mx-auto mb-5 grid size-16 place-items-center rounded-full bg-emerald-500/15 text-emerald-500"><Check size={30} strokeWidth={2} /></motion.div>
            <h1 className="text-[22px] font-semibold tracking-[-0.03em]">Signed in</h1>
            <p className="mt-1.5 text-[14px] text-text-muted">Opening the dashboard…</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
