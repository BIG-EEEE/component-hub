// Ported unchanged from the Afrimall quote-request summary (modern layout): clean A4, Inter, hairlines, no fills.
// Print the page (Ctrl+P, Save as PDF) and only the paper prints. Pass your own data through props.
import { Fragment, type CSSProperties, type ReactNode } from 'react';

const ink = '#15130f', muted = '#5f5b53', hair = '#e2e0d9';
const PRINT_CSS = '@media print{@page{size:A4;margin:0}body *{visibility:hidden}.pdf-paper,.pdf-paper *{visibility:visible}.pdf-paper{position:absolute;left:0;top:0;box-shadow:none!important}}';

export type QuoteBrand = { name: string; legalName: string; address?: string; email?: string; phone?: string; host: string; logo?: string };
export type QuoteLine = { product: string; quantity: string; format: string; volume?: string; notes?: string };
export type QuoteSummaryPdfProps = {
  brand: QuoteBrand; reference: string; submitted?: string; issued: string;
  buyer: [string, string][]; lines: QuoteLine[]; delivery?: [string, string][]; requirements?: string;
};

const table: CSSProperties = { borderCollapse: 'collapse', width: '100%' };
const cell: CSSProperties = { verticalAlign: 'top', textAlign: 'left' };
const h2: CSSProperties = { fontSize: 11.5, margin: '34px 0 6px 0', fontWeight: 700, color: ink, breakAfter: 'avoid' };

function Facts({ rows }: { rows: [string, string][] }) {
  return (
    <table style={{ ...table, borderTop: '1px solid ' + hair }}>
      <tbody>{rows.map(([k, v]) => (
        <tr key={k}>
          <td style={{ ...cell, width: '28%', color: muted, padding: '10px 14px 10px 0', borderBottom: '1px solid ' + hair }}>{k}</td>
          <td style={{ ...cell, padding: '10px 14px 10px 0', borderBottom: '1px solid ' + hair, wordBreak: 'break-word' }}>{v}</td>
        </tr>
      ))}</tbody>
    </table>
  );
}

export function QuoteSummaryPdf({ brand, reference, submitted, issued, buyer, lines, delivery = [], requirements }: QuoteSummaryPdfProps) {
  const th: CSSProperties = { ...cell, padding: '0 10px 8px 0', borderBottom: '1px solid ' + ink, fontSize: 9, fontWeight: 400, color: muted };
  const td: CSSProperties = { ...cell, padding: '11px 10px 11px 0', borderBottom: '1px solid ' + hair, wordBreak: 'break-word' };
  const footer: ReactNode = (
    <table style={table}><tbody><tr>
      <td style={cell}>
        <strong style={{ color: ink }}>{brand.legalName}</strong>{brand.address ? ' \u00a0\u00b7\u00a0 ' + brand.address : ''}<br />
        {[brand.email, brand.phone, brand.host].filter(Boolean).join(' \u00a0\u00b7\u00a0 ')}
      </td>
      <td style={{ ...cell, textAlign: 'right', width: 130, whiteSpace: 'nowrap' }}>{reference}</td>
    </tr></tbody></table>
  );
  return (
    <div className="pdf-paper" style={{ position: 'relative', width: 794, minHeight: 1123, boxSizing: 'border-box', padding: '56px 60px 110px', background: '#fff', color: ink, fontFamily: "Inter, 'DejaVu Sans', system-ui, sans-serif", fontSize: 10.5, lineHeight: 1.7, boxShadow: '0 1px 3px rgba(0,0,0,.12)' }}>
      <style>{PRINT_CSS}</style>
      <table style={table}><tbody><tr>
        <td style={{ ...cell, width: '50%' }}>
          {brand.logo ? <img src={brand.logo} alt={brand.name} style={{ width: 150, height: 'auto' }} /> : <div style={{ fontSize: 18, fontWeight: 700 }}>{brand.name}</div>}
        </td>
        <td style={{ ...cell, width: '50%', textAlign: 'right' }}><h1 style={{ fontSize: 20, margin: 0, fontWeight: 700 }}>Quote Request Summary</h1></td>
      </tr></tbody></table>

      <table style={{ ...table, marginTop: 34 }}><tbody><tr>
        <td style={{ ...cell, width: '50%' }}>
          <div style={{ color: muted, fontSize: 9.5 }}>Reference</div>
          <div style={{ fontSize: 17, fontWeight: 700 }}>{reference}</div>
        </td>
        <td style={{ ...cell, width: '50%', textAlign: 'right' }}>
          {submitted && <div><span style={{ color: muted }}>Request received</span> &nbsp; {submitted}</div>}
          <div><span style={{ color: muted }}>Document issued</span> &nbsp; {issued}</div>
        </td>
      </tr></tbody></table>

      <h2 style={h2}>Buyer</h2>
      <Facts rows={buyer} />

      <h2 style={h2}>Your request</h2>
      <table style={table}>
        <thead><tr>
          <th style={{ ...th, width: '34%' }}>Product</th><th style={{ ...th, width: '24%' }}>Quantity</th><th style={{ ...th, width: '22%' }}>Order format</th><th style={th}>Estimated volume</th>
        </tr></thead>
        <tbody>{lines.map((l, i) => (
          <Fragment key={i}>
            <tr><td style={td}>{l.product}</td><td style={td}>{l.quantity}</td><td style={td}>{l.format}</td><td style={td}>{l.volume ?? '\u2014'}</td></tr>
            {l.notes && <tr><td colSpan={4} style={{ ...td, color: muted, paddingTop: 0 }}>{l.notes}</td></tr>}
          </Fragment>
        ))}</tbody>
      </table>

      {delivery.length > 0 && (<><h2 style={h2}>Delivery and timing</h2><Facts rows={delivery} /></>)}

      {requirements && (
        <div style={{ breakInside: 'avoid' }}>
          <h2 style={h2}>Additional requirements</h2>
          <div style={{ border: '1px solid ' + hair, padding: '12px 14px', wordBreak: 'break-word', whiteSpace: 'pre-line' }}>{requirements}</div>
        </div>
      )}

      <h2 style={h2}>About this document</h2>
      <p style={{ margin: 0, color: muted }}>
        This is a summary of the request you sent to {brand.name}. It is not a price quotation and contains no prices: the team will review your request and contact you with commercial terms.
      </p>

      <div style={{ position: 'absolute', left: 60, right: 60, bottom: 28, fontSize: 8.5, color: muted, borderTop: '1px solid ' + hair, paddingTop: 10 }}>{footer}</div>
    </div>
  );
}
