// One clean e-mail layout for everything the site sends, in the same plain style as the Afrimall and Bizma e-mails:
// a white page with no card, the wordmark at the top, plain text, a simple footer rule and a sign-off. Table-based with
// inline styles because mail clients ignore stylesheets. The logo is a PNG served from /email-logo.png on the live domain.
import { site } from '../site.config.ts';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const FONT = "Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const INK = '#0A0A0A', MUTED = '#5F5F66', LINE = '#E4E4E7', LIME = '#D5F36B';
const base = () => site.url.replace(/\/+$/, '');
const host = () => base().replace(/^https?:\/\//, '');

type Layout = { preheader: string; title: string; body: string };

function layout({ preheader, title, body }: Layout): string {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="x-apple-disable-message-reformatting"><meta name="color-scheme" content="light"><title>${esc(title)}</title></head>
<body style="margin:0;padding:0;background:#FFFFFF;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:#FFFFFF;">${esc(preheader)}</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#FFFFFF;"><tr><td align="center" style="padding:40px 20px;">
  <table role="presentation" width="560" cellspacing="0" cellpadding="0" border="0" style="width:100%;max-width:560px;">
    <tr><td style="padding:0 0 36px 0;"><a href="${base()}" style="text-decoration:none;"><img src="${base()}/email-logo.png" width="161" height="35" alt="${esc(site.name)}" style="display:block;border:0;outline:none;height:auto;font-family:${FONT};font-size:20px;font-weight:700;color:${INK};"></a></td></tr>
    <tr><td style="font-family:${FONT};font-size:16px;line-height:1.7;color:${INK};">${body}
      <p style="margin:12px 0 0 0;">Kind regards,<br><strong style="font-weight:600;">${esc(site.name)}</strong></p>
    </td></tr>
    <tr><td style="padding:36px 0 0 0;"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr><td style="border-top:1px solid ${LINE};padding-top:20px;font-family:${FONT};font-size:13px;line-height:1.75;color:${MUTED};">
      <span style="color:${INK};font-weight:600;">${esc(site.name)}</span> &middot; Websites, web apps, mobile apps, CRMs, HRMS, dashboards and landing pages<br>
      <a href="${base()}" style="color:${MUTED};text-decoration:none;">${esc(host())}</a> &nbsp;&middot;&nbsp; <a href="${base()}/privacy" style="color:${MUTED};text-decoration:none;">Privacy</a>
    </td></tr></table></td></tr>
  </table>
</td></tr></table>
</body></html>`;
}

const h1 = (t: string) => `<h1 style="margin:0 0 20px 0;font-size:22px;line-height:1.35;font-weight:600;color:${INK};">${esc(t)}</h1>`;
const p = (t: string, muted = false) => `<p style="margin:0 0 20px 0;${muted ? `font-size:14px;line-height:1.6;color:${MUTED};` : ''}">${t}</p>`;

/** The one-time sign-in code. */
export function signInEmail(code: string): { subject: string; text: string; html: string } {
  return {
    subject: `Your ${site.name} sign-in code: ${code}`,
    text: `Hello,\n\nYour ${site.name} sign-in code is ${code}.\n\nIt expires in 10 minutes and works once. If you did not ask for it, you can ignore this email.\n\nKind regards,\n${site.name}\n`,
    html: layout({
      preheader: `Your sign-in code is ${code}. It expires in 10 minutes.`,
      title: 'Your sign-in code',
      body:
        h1('Hello,') +
        p(`Use this code to sign in to the ${esc(site.name)} admin dashboard.`) +
        `<table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:8px 0 28px 0;"><tr><td bgcolor="${LIME}" style="background:${LIME};border-radius:6px;padding:14px 26px;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:32px;line-height:1;font-weight:700;letter-spacing:5px;color:${INK};">${esc(code)}</td></tr></table>` +
        p('This code expires in 10 minutes and works once. If you did not ask for it, you can ignore this email: nobody can sign in without it.', true),
    }),
  };
}

/** A contact or submission message, for whoever reads the inbox. */
export function contactEmail(m: { name: string; email: string; subject: string; message: string }): { subject: string; text: string; html: string } {
  return {
    subject: `New message: ${m.subject}`.slice(0, 150),
    text: `From: ${m.name} <${m.email}>\nSubject: ${m.subject}\n\n${m.message}\n`,
    html: layout({
      preheader: `${m.name}: ${m.subject}`,
      title: 'New message',
      body:
        h1('You have a new message') +
        p(`<strong style="font-weight:600;">${esc(m.name)}</strong> &lt;<a href="mailto:${esc(m.email)}" style="color:${INK};">${esc(m.email)}</a>&gt;<br><span style="color:${MUTED};">Subject:</span> ${esc(m.subject)}`) +
        `<div style="margin:0 0 24px 0;padding:0 0 0 16px;border-left:3px solid ${LIME};font-size:15px;line-height:1.7;white-space:pre-wrap;word-break:break-word;">${esc(m.message)}</div>` +
        p(`Reply to this email to answer ${esc(m.name)} directly. You can also read and manage it in the admin dashboard.`, true),
    }),
  };
}
