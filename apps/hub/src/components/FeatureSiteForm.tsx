'use client';
import { Check, Loader2 } from 'lucide-react';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { cn } from '@/lib/cn';

type Preview = { title: string; description: string; host: string; image: string | null; icon: string | null };

/**
 * "Feature a website": Name of site (cut at 60 characters), Link of site, a dashed Preview box and a wide Send feature button.
 * As soon as the link looks complete the site is read live (its name, picture and description, like a link pasted into a chat); a loading
 * animation shows meanwhile and the card appears in the Preview box. Sending only submits it for review: nothing shows publicly until the
 * owner approves it. The server re-checks everything, including that the address is a real domain or a vercel.app address.
 */
export function FeatureSiteForm() {
  const id = useId();
  const [token, setToken] = useState('');
  const [available, setAvailable] = useState(true);
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [preview, setPreview] = useState<Preview | null>(null);
  const [looking, setLooking] = useState(false);
  const [urlError, setUrlError] = useState('');
  const [errors, setErrors] = useState<{ name?: string; url?: string }>({});
  const [state, setState] = useState<'idle' | 'sending' | 'done'>('idle');
  const [message, setMessage] = useState('');
  const seq = useRef(0);

  useEffect(() => { fetch('/api/contact/form').then((r) => r.json()).then((d) => { setToken(d.token ?? ''); setAvailable(d.available !== false); }).catch(() => undefined); }, []);

  // Read the site once the link looks complete and typing has paused.
  useEffect(() => {
    const v = url.trim();
    const mine = ++seq.current;
    setPreview(null); setUrlError('');
    if (v.length < 4 || !v.includes('.')) { setLooking(false); return; }
    setLooking(true);
    const t = setTimeout(async () => {
      try {
        const r = await fetch('/api/showcase/preview', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ url: v, t: token }) });
        const d = await r.json();
        if (mine !== seq.current) return;
        if (d.ok) setPreview(d.preview); else setUrlError(d.message ?? 'We could not read that website.');
      } catch { if (mine === seq.current) setUrlError('We could not read that website. Check your connection.'); }
      finally { if (mine === seq.current) setLooking(false); }
    }, 800);
    return () => clearTimeout(t);
  }, [url, token]);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (state === 'sending') return;
    setState('sending'); setErrors({}); setMessage('');
    const company = String(new FormData(e.currentTarget).get('company') ?? '');
    try {
      const r = await fetch('/api/showcase', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name, url, company, t: token }) });
      const d = await r.json();
      if (d.ok) { setState('done'); setMessage(d.message); return; }
      setErrors(d.errors ?? {}); setMessage(d.message ?? 'That did not go through.'); setState('idle');
    } catch { setMessage('That did not go through. Check your connection and try again.'); setState('idle'); }
  }

  if (state === 'done') {
    return (
      <div role="status" className="rounded-2xl border border-border bg-surface p-6">
        <span className="grid size-9 place-items-center rounded-full bg-accent text-on-accent"><Check size={18} strokeWidth={2} /></span>
        <p className="mt-3 text-[16px] font-medium">Sent for review</p>
        <p className="mt-1 max-w-[56ch] text-[14px] leading-relaxed text-text-secondary">{message}</p>
      </div>
    );
  }

  const field = 'h-11 w-full rounded-xl border bg-transparent px-3.5 text-[14px] outline-none transition-colors placeholder:text-text-muted focus:border-text-primary';
  return (
    <form onSubmit={submit} noValidate className="relative rounded-2xl border border-border bg-surface p-5 sm:p-6" aria-busy={state === 'sending'}>
      <div className="space-y-4">
        <div>
          <label htmlFor={id + 'n'} className="text-[13px] font-medium">Name of site</label>
          <input id={id + 'n'} value={name} onChange={(e) => setName(e.target.value.slice(0, 60))} maxLength={60} placeholder={preview?.title || 'Your site or product name'} className={cn(field, 'mt-1.5', errors.name ? 'border-red-500' : 'border-border')} aria-invalid={!!errors.name} />
          <p className="mt-1 text-right text-[11.5px] tabular-nums text-text-muted">{name.length}/60</p>
          {errors.name && <p className="text-[12px] text-red-500">{errors.name}</p>}
        </div>

        <div>
          <label htmlFor={id + 'u'} className="text-[13px] font-medium">Link of site</label>
          <input id={id + 'u'} value={url} onChange={(e) => setUrl(e.target.value)} inputMode="url" autoComplete="url" spellCheck={false} placeholder="yourname.com or your-app.vercel.app" className={cn(field, 'mt-1.5', errors.url || urlError ? 'border-red-500' : 'border-border')} aria-invalid={!!(errors.url || urlError)} />
          {(errors.url || urlError) ? <p className="mt-1 text-[12px] text-red-500">{errors.url || urlError}</p> : <p className="mt-1 text-[12px] text-text-muted">A real domain (.com, .org, .dev, .io and so on) or a vercel.app address.</p>}
        </div>

        <div>
          <p className="text-[13px] font-medium">Preview</p>
          <div className="mt-1.5 overflow-hidden rounded-2xl border border-dashed border-border" aria-live="polite" aria-busy={looking}>
            {preview ? (
              <div className="flex items-center gap-3 p-3">
                <div className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-lg bg-stage">
                  {preview.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={preview.image} alt="" className="size-full object-cover" />
                  ) : preview.icon ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={preview.icon} alt="" className="size-8 object-contain" />
                  ) : <span className="text-[20px] font-semibold text-text-muted">{(name || preview.title).slice(0, 1).toUpperCase()}</span>}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-[14px] font-medium">{name.trim() || preview.title}</p>
                  <p className="truncate text-[12.5px] text-text-muted">{preview.host.replace(/^www\./, '')}</p>
                </div>
              </div>
            ) : looking ? (
              <div role="status" aria-label="Reading your website" className="flex items-center gap-3 p-3">
                <div className="size-16 shrink-0 animate-pulse rounded-lg bg-surface-hover" />
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="h-3.5 w-1/2 animate-pulse rounded-full bg-surface-hover" />
                  <div className="h-3 w-1/3 animate-pulse rounded-full bg-surface-hover/70" />
                  <p className="flex items-center gap-1.5 text-[12px] text-text-muted"><Loader2 size={12} className="animate-spin" /> Reading your website...</p>
                </div>
              </div>
            ) : (
              <div className="px-4 py-5 text-center text-[13px] text-text-muted">Enter your link and your site photo and name will appear here.</div>
            )}
          </div>
        </div>
      </div>

      {/* A person never sees this field. */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden"><label>Company<input name="company" tabIndex={-1} autoComplete="off" /></label></div>

      {message && <p role="alert" className="mt-4 text-[13px] text-red-500">{message}</p>}
      {!available && <p className="mt-4 text-[13px] text-text-muted">This form is not connected on this server yet.</p>}
      <button type="submit" disabled={state === 'sending' || !available || !url.trim()} className="press mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-accent px-6 text-[14px] font-medium text-on-accent disabled:opacity-50">
        {state === 'sending' && <Loader2 size={15} className="animate-spin" />} Send feature
      </button>
      <p className="mt-3 text-center text-[12px] text-text-muted">We look at every site before it appears. Only send a site you own or run.</p>
    </form>
  );
}
