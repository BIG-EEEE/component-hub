// Ported unchanged from the Bizma business-summary report: the same clean A4 layout, Inter, hairlines, one lime mark.
// Print the page (Ctrl+P, Save as PDF) and only the paper prints. Pass your own data through props.
import type { CSSProperties } from 'react';

const ink = '#15130f', muted = '#5f5b53', hair = '#e2e0d9';
const PRINT_CSS = '@media print{@page{size:A4;margin:0}body *{visibility:hidden}.pdf-paper,.pdf-paper *{visibility:visible}.pdf-paper{position:absolute;left:0;top:0;box-shadow:none!important}}';

export type BusinessInfo = { name: string; mark: string; suffix?: string; address?: string; phone?: string; website?: string };
export type Metric = { label: string; value: string };
export type ReportTable = { title: string; head?: string[]; rows: string[][]; boldRows?: number[] };
export type BusinessSummaryPdfProps = {
  business: BusinessInfo; reportTitle: string; branchLabel: string; periodLabel?: string; issuedAt: string; madeBy?: string;
  metrics: Metric[]; tables: ReportTable[];
};

const table: CSSProperties = { borderCollapse: 'collapse', width: '100%' };
const cell: CSSProperties = { verticalAlign: 'top', textAlign: 'left' };

export function BusinessSummaryPdf({ business, reportTitle, branchLabel, periodLabel, issuedAt, madeBy, metrics, tables }: BusinessSummaryPdfProps) {
  const th = (right: boolean): CSSProperties => ({ ...cell, padding: '0 10px 8px 0', borderBottom: '1px solid ' + ink, fontSize: 9, fontWeight: 400, color: muted, textAlign: right ? 'right' : 'left' });
  const td = (right: boolean, bold: boolean): CSSProperties => ({ ...cell, padding: '9px 10px 9px 0', borderBottom: '1px solid ' + hair, wordBreak: 'break-word', textAlign: right ? 'right' : 'left', whiteSpace: right ? 'nowrap' : undefined, fontWeight: bold ? 700 : undefined });
  const full = business.name + business.mark;
  return (
    <div className="pdf-paper" style={{ position: 'relative', width: 794, minHeight: 1123, boxSizing: 'border-box', padding: '50px 54px 110px', background: '#fff', color: ink, fontFamily: "Inter, 'DejaVu Sans', system-ui, sans-serif", fontSize: 10.5, lineHeight: 1.6, boxShadow: '0 1px 3px rgba(0,0,0,.12)' }}>
      <style>{PRINT_CSS}</style>
      <table style={table}><tbody><tr>
        <td style={{ ...cell, width: '50%' }}>
          <div style={{ fontSize: 22, fontWeight: 700, letterSpacing: -0.5 }}>{business.name}<span style={{ background: '#ccff00', color: '#1f1f1f', padding: '0 3px' }}>{business.mark}</span> <span style={{ fontWeight: 400, color: muted }}>{business.suffix ?? 'Enterprise'}</span></div>
          <div style={{ color: muted, fontSize: 9, lineHeight: 1.5, marginTop: 2 }}>
            {business.address}{business.address && <br />}
            {business.phone && 'Tel. ' + business.phone}{business.website && ' \u00a0\u00b7\u00a0 ' + business.website}
          </div>
        </td>
        <td style={{ ...cell, width: '50%', textAlign: 'right', paddingTop: 3 }}><h1 style={{ fontSize: 20, margin: 0, fontWeight: 700 }}>{reportTitle}</h1></td>
      </tr></tbody></table>

      <table style={{ ...table, marginTop: 26, marginBottom: 22 }}><tbody><tr>
        <td style={{ ...cell, width: '50%' }}>
          <div style={{ color: muted, fontSize: 9.5 }}>Branch</div>
          <div style={{ fontSize: 17, fontWeight: 700 }}>{branchLabel}</div>
        </td>
        <td style={{ ...cell, width: '50%', textAlign: 'right', paddingTop: 2 }}>
          {periodLabel && <div><span style={{ color: muted }}>Period</span> &nbsp; {periodLabel}</div>}
          <div><span style={{ color: muted }}>Issued</span> &nbsp; {issuedAt}</div>
        </td>
      </tr></tbody></table>

      <table style={{ ...table, marginTop: 10 }}><tbody><tr>
        {metrics.map((m) => (
          <td key={m.label} style={{ ...cell, borderTop: '1px solid ' + ink, padding: '10px 14px 4px 0', width: (100 / metrics.length) + '%' }}>
            <span style={{ display: 'block', fontSize: 9, color: muted, marginBottom: 2 }}>{m.label}</span>
            <span style={{ fontSize: 14, fontWeight: 700 }}>{m.value}</span>
          </td>
        ))}
      </tr></tbody></table>

      {tables.map((t) => (
        <div key={t.title}>
          <div style={{ fontSize: 11.5, fontWeight: 700, margin: '28px 0 6px 0', breakAfter: 'avoid' }}>{t.title}</div>
          <table style={table}>
            {t.head && <thead><tr>{t.head.map((h, i) => <th key={h} style={th(i > 0)}>{h}</th>)}</tr></thead>}
            <tbody>{t.rows.map((r, ri) => (
              <tr key={ri} style={{ breakInside: 'avoid' }}>{r.map((c, ci) => <td key={ci} style={td(ci > 0, !!t.boldRows?.includes(ri))}>{c}</td>)}</tr>
            ))}</tbody>
          </table>
        </div>
      ))}

      <div style={{ position: 'absolute', left: 54, right: 54, bottom: 26, fontSize: 8.5, color: muted, borderTop: '1px solid ' + hair, paddingTop: 10 }}>
        <strong style={{ color: ink }}>{full}</strong>{business.address ? ' \u00a0\u00b7\u00a0 ' + business.address : ''}<br />
        {[business.phone, business.website, branchLabel].filter(Boolean).join(' \u00a0\u00b7\u00a0 ')}{madeBy ? ' \u00a0\u00b7\u00a0 Made by ' + madeBy : ''}
      </div>
    </div>
  );
}
