// E-mail through Resend's HTTPS API (no SDK, no dependency). Environment:
//   RESEND_API_KEY      the API key (server only)
//   OTP_FROM_EMAIL      the sender for sign-in codes, e.g. "NexxBuild <login@yourdomain.com>"; falls back to CONTACT_FROM_EMAIL
//   CONTACT_FROM_EMAIL  the sender for contact notifications
//   CONTACT_TO_EMAIL    where contact notifications go
// Nothing here pretends: a function returns true only when Resend accepted the message.
import { contactEmail, signInEmail } from './email-template.ts';
import { otpDelivery } from './auth-core.ts';

export type MailStatus = { provider: 'resend' | null; configured: boolean; contactNotifications: boolean; missing: string[] };

export function mailStatus(): MailStatus {
  const missing: string[] = [];
  if (!process.env.RESEND_API_KEY) missing.push('RESEND_API_KEY');
  if (!process.env.CONTACT_FROM_EMAIL && !process.env.OTP_FROM_EMAIL) missing.push('CONTACT_FROM_EMAIL (or OTP_FROM_EMAIL)');
  const configured = !!process.env.RESEND_API_KEY && !!(process.env.CONTACT_FROM_EMAIL ?? process.env.OTP_FROM_EMAIL);
  return { provider: configured ? 'resend' : null, configured, contactNotifications: configured && !!process.env.CONTACT_TO_EMAIL, missing };
}

type Mail = { from: string; to: string; subject: string; text: string; html?: string; replyTo?: string };

async function send(mail: Mail): Promise<boolean> {
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'content-type': 'application/json' },
      body: JSON.stringify({ from: mail.from, to: [mail.to], subject: mail.subject, text: mail.text, html: mail.html, reply_to: mail.replyTo }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) console.error('[mail] provider refused the message, status', res.status);
    return res.ok;
  } catch (e) {
    console.error('[mail] send failed:', (e as Error).name);
    return false;
  }
}


/** Delivers a sign-in code. In development without a provider the code is printed to the server console, and never in production. */
export async function sendSignInCode(to: string, code: string): Promise<boolean> {
  const mode = otpDelivery();
  if (mode === 'console') { console.log(`\n[admin sign-in] code for ${to}: ${code}  (development only, expires in 10 minutes)\n`); return true; }
  if (mode !== 'email') return false;
  const from = (process.env.OTP_FROM_EMAIL ?? process.env.CONTACT_FROM_EMAIL) as string;
  const m = signInEmail(code);
  return send({ from, to, subject: m.subject, text: m.text, html: m.html });
}

/** Tells the owner a contact message arrived. Returns false (and the caller says so) when no provider or recipient is configured. */
export async function sendContactNotification(m: { name: string; email: string; subject: string; message: string }): Promise<boolean> {
  const st = mailStatus();
  if (!st.contactNotifications) return false;
  const from = (process.env.CONTACT_FROM_EMAIL ?? process.env.OTP_FROM_EMAIL) as string;
  const t = contactEmail(m);
  return send({ from, to: process.env.CONTACT_TO_EMAIL as string, replyTo: m.email, subject: t.subject, text: t.text, html: t.html });
}
