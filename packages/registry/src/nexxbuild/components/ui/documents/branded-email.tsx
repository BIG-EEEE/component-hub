// Ported unchanged from the Afrimall branded e-mail (modern layout): white page, one column, hairline table.
// Table-based and inline-styled so it renders in Gmail, Outlook and Apple Mail: no JavaScript, no web fonts.
// To send it: renderToStaticMarkup(<BrandedEmail {...props} />) from react-dom/server, wrapped in an <html><body> shell.
import type { CSSProperties } from 'react';

const font = "Inter, -apple-system, 'Segoe UI', Helvetica, Arial, sans-serif";
const ink = '#15130f', muted = '#5f5b53', hair = '#e2e0d9';

export type EmailBrand = { name: string; legalName: string; address?: string; email?: string; phone?: string; website: string; host: string; logoUrl?: string; privacyUrl: string; termsUrl: string; copyright: string };
export type EmailBlock =
  | { type: 'line'; text: string }
  | { type: 'reference'; label: string; value: string }
  | { type: 'details'; title: string; rows: [string, string][] }
  | { type: 'action'; label: string; url: string }
  | { type: 'note'; text: string };
export type BrandedEmailProps = { brand: EmailBrand; preheader?: string; greeting?: string; blocks: EmailBlock[] };

const link: CSSProperties = { color: muted, textDecoration: 'none' };

export function BrandedEmail({ brand, preheader, greeting, blocks }: BrandedEmailProps) {
  return (
    <table role="presentation" width="100%" cellPadding={0} cellSpacing={0} border={0} style={{ background: '#ffffff' }}>
      <tbody><tr><td align="center" style={{ padding: '48px 20px 40px 20px' }}>
        {preheader && <div style={{ display: 'none', maxHeight: 0, overflow: 'hidden', opacity: 0, color: '#ffffff' }}>{preheader}</div>}
        <table role="presentation" width={560} cellPadding={0} cellSpacing={0} border={0} style={{ width: '100%', maxWidth: 560 }}>
          <tbody>
            <tr><td style={{ padding: '0 0 40px 0' }}>
              <a href={brand.website} style={{ textDecoration: 'none' }}>
                {brand.logoUrl
                  ? <img src={brand.logoUrl} width={132} alt={brand.name} style={{ display: 'block', border: 0, outline: 'none', height: 'auto' }} />
                  : <span style={{ fontFamily: font, fontSize: 20, fontWeight: 700, color: ink }}>{brand.name}</span>}
              </a>
            </td></tr>
            <tr><td style={{ fontFamily: font, fontSize: 16, lineHeight: 1.7, color: ink }}>
              {greeting && <h1 style={{ margin: '0 0 20px 0', fontSize: 22, lineHeight: 1.35, fontWeight: 600, color: ink }}>{greeting}</h1>}
              {blocks.map((b, i) => {
                if (b.type === 'line') return <p key={i} style={{ margin: '0 0 20px 0' }}>{b.text}</p>;
                if (b.type === 'reference') return (
                  <div key={i}>
                    <p style={{ margin: '8px 0 0 0', fontSize: 14, lineHeight: 1.4, color: muted }}>{b.label}</p>
                    <p style={{ margin: '2px 0 28px 0', fontSize: 24, lineHeight: 1.3, fontWeight: 700, letterSpacing: '0.01em', color: ink }}>{b.value}</p>
                  </div>
                );
                if (b.type === 'details') return (
                  <div key={i}>
                    <p style={{ margin: '12px 0 4px 0', fontSize: 15, fontWeight: 600, color: ink }}>{b.title}</p>
                    <table role="presentation" width="100%" cellPadding={0} cellSpacing={0} border={0} style={{ margin: '0 0 28px 0' }}>
                      <tbody>{b.rows.map(([k, v]) => (
                        <tr key={k}>
                          <td valign="top" width="36%" style={{ padding: '13px 16px 13px 0', borderBottom: '1px solid ' + hair, fontSize: 14, lineHeight: 1.5, color: muted }}>{k}</td>
                          <td valign="top" style={{ padding: '13px 0', borderBottom: '1px solid ' + hair, fontSize: 15, lineHeight: 1.5, color: ink, whiteSpace: 'pre-line' }}>{v}</td>
                        </tr>
                      ))}</tbody>
                    </table>
                  </div>
                );
                if (b.type === 'action') return (
                  <table key={i} role="presentation" cellPadding={0} cellSpacing={0} border={0} style={{ margin: '8px 0 28px 0' }}>
                    <tbody><tr><td {...({ bgcolor: ink } as object)} style={{ background: ink, borderRadius: 6 }}>
                      <a href={b.url} style={{ display: 'inline-block', padding: '14px 28px', fontFamily: font, fontSize: 15, fontWeight: 600, color: '#ffffff', textDecoration: 'none' }}>{b.label}</a>
                    </td></tr></tbody>
                  </table>
                );
                return <p key={i} style={{ margin: '0 0 20px 0', fontSize: 14, lineHeight: 1.6, color: muted }}>{b.text}</p>;
              })}
              <p style={{ margin: '12px 0 0 0' }}>Kind regards,<br /><strong style={{ fontWeight: 600 }}>{brand.name}</strong></p>
            </td></tr>
            <tr><td style={{ padding: '36px 0 0 0' }}>
              <div style={{ borderTop: '1px solid ' + hair, paddingTop: 20, fontFamily: font, fontSize: 13, lineHeight: 1.75, color: muted }}>
                <span style={{ color: ink, fontWeight: 600 }}>{brand.legalName}</span><br />
                {brand.address && <>{brand.address}<br /></>}
                {brand.email && <a href={'mailto:' + brand.email} style={link}>{brand.email}</a>}
                {brand.email && brand.phone && ' \u00a0\u00b7\u00a0 '}{brand.phone}
                {(brand.email || brand.phone) && <br />}
                <a href={brand.website} style={link}>{brand.host}</a> &nbsp;&middot;&nbsp; <a href={brand.privacyUrl} style={link}>Privacy</a> &nbsp;&middot;&nbsp; <a href={brand.termsUrl} style={link}>Terms</a>
                <br /><span style={{ color: '#8a867d' }}>{brand.copyright}</span>
              </div>
            </td></tr>
          </tbody>
        </table>
      </td></tr></tbody>
    </table>
  );
}
