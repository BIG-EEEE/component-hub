'use client';
// Ported unchanged from the Bizma POS receipt: the animated receipt printer, the serrated paper receipt, the plain
// 80mm thermal receipt that is really printed, and the Code 128 barcode at the foot of every receipt.
import { Check, Receipt as ReceiptIcon, ShoppingCart } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

export type ReceiptItem = { name: string; quantity: number; unitPrice: number; total: number };
export type ReceiptData = {
  id: number; saleDate: string; servedBy: string; items: ReceiptItem[]; discount: number; total: number;
  paymentMethod?: 'cash' | 'momo' | 'card' | null; amountTendered?: number | null; notes?: string; status?: 'completed' | 'voided';
};
export type ReceiptBusiness = { full: string; name: string; mark: string; address: string; phone: string; website: string; receiptNote: string };

const METHODS: Record<string, string> = { cash: 'Cash', momo: 'Mobile Money', card: 'Card' };
const money = (v: number) => 'GH\u20B5' + v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const orderNo = (id: number) => 'RC' + String(id).padStart(6, '0');
const changeOf = (r: ReceiptData) => (r.paymentMethod === 'cash' && r.amountTendered != null ? Math.max(r.amountTendered - r.total, 0) : null);

/* ---- Code 128 (subset B) barcode as a self-contained SVG data URI ---- */
const PATTERNS = ["212222","222122","222221","121223","121322","131222","122213","122312","132212","221213","221312","231212","112232","122132","122231","113222","123122","123221","223211","221132","221231","213212","223112","312131","311222","321122","321221","312212","322112","322211","212123","212321","232121","111323","131123","131321","112313","132113","132311","211313","231113","231311","112133","112331","132131","113123","113321","133121","313121","211331","231131","213113","213311","213131","311123","311321","331121","312113","312311","332111","314111","221411","431111","111224","111422","121124","121421","141122","141221","112214","112412","122114","122411","142112","142211","241211","221114","413111","241112","134111","111242","121142","121241","114212","124112","124211","411212","421112","421211","212141","214121","412121","111143","111341","131141","114113","114311","411113","411311","113141","114131","311141","411131","211412","211214","211232","2331112"];

export function code128Svg(text: string, height = 44, module = 2): string {
  const codes = [104];
  for (const ch of text) { const v = ch.charCodeAt(0) - 32; codes.push(v >= 0 && v <= 94 ? v : 0); }
  let sum = codes[0]!;
  codes.slice(1).forEach((c, i) => { sum += c * (i + 1); });
  codes.push(sum % 103, 106);
  let x = 10 * module, bars = '';
  for (const code of codes) {
    PATTERNS[code]!.split('').forEach((w, i) => { const width = Number(w) * module; if (i % 2 === 0) bars += '<rect x="' + x + '" y="0" width="' + width + '" height="' + height + '"/>'; x += width; });
  }
  const total = x + 10 * module;
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + total + ' ' + height + '" width="' + total + '" height="' + height + '" fill="#000" shape-rendering="crispEdges">' + bars + '</svg>';
}
export const code128Uri = (text: string, height = 40, module = 2) => 'data:image/svg+xml;utf8,' + encodeURIComponent(code128Svg(text, height, module));

/* ---- The receipt as paper (serrated edges) ---- */
export function ReceiptPaper({ receipt, business, serrated = true, className = '' }: { receipt: ReceiptData; business: ReceiptBusiness; serrated?: boolean; className?: string }) {
  const no = orderNo(receipt.id), change = changeOf(receipt), subtotal = receipt.total + receipt.discount;
  return (
    <div className={'relative border border-[#E2E2E0] bg-[#F9F9F8] px-5 pb-6 pt-5 text-left font-mono text-[#111111] shadow-[0_15px_35px_rgba(0,0,0,0.25)] ' + className}>
      {serrated && (
        <div className="absolute inset-x-0 top-0 flex h-1.5 -translate-y-full overflow-hidden">
          <svg className="h-1.5 w-full text-[#F9F9F8]" preserveAspectRatio="none" viewBox="0 0 100 10"><polygon fill="currentColor" points="0,10 5,0 10,10 15,0 20,10 25,0 30,10 35,0 40,10 45,0 50,10 55,0 60,10 65,0 70,10 75,0 80,10 85,0 90,10 95,0 100,10" /></svg>
        </div>
      )}
      <div className="border-b border-dashed border-black/25 pb-3 text-center">
        <div className="mb-1.5 inline-flex h-7 w-7 items-center justify-center rounded-full bg-black/5"><ShoppingCart className="h-3.5 w-3.5" aria-hidden="true" /></div>
        <h3 className="text-xs font-bold uppercase tracking-wider">{business.full}</h3>
        <p className="mt-0.5 text-[9px] tracking-tight opacity-60">{business.address}</p>
        <p className="text-[9px] tracking-tight opacity-60">Tel {business.phone}</p>
      </div>
      <div className="space-y-1 border-b border-dashed border-black/25 py-2.5 text-[10px]">
        <div className="flex items-center justify-between"><span className="opacity-60">ORDER NO:</span><span className="font-semibold">{no}</span></div>
        <div className="flex items-center justify-between"><span className="opacity-60">DATE:</span><span>{receipt.saleDate}</span></div>
        {receipt.paymentMethod && <div className="flex items-center justify-between"><span className="opacity-60">PAYMENT:</span><span>{METHODS[receipt.paymentMethod] ?? receipt.paymentMethod}</span></div>}
      </div>
      <div className="space-y-2 border-b border-dashed border-black/25 py-3">
        <div className="flex justify-between text-[9px] font-bold uppercase opacity-60"><span>ITEM</span><span>PRICE</span></div>
        {receipt.items.map((it, i) => (
          <div key={i} className="flex items-baseline justify-between gap-2 text-[10px]">
            <span className="truncate font-medium">{it.quantity > 1 ? it.quantity + 'x ' : ''}{it.name}</span>
            <span className="shrink-0 font-semibold">{money(it.total)}</span>
          </div>
        ))}
      </div>
      <div className="space-y-1 border-b border-dashed border-black/25 py-2.5 text-[10px]">
        {receipt.discount > 0 && (
          <>
            <div className="flex justify-between opacity-70"><span>SUBTOTAL:</span><span>{money(subtotal)}</span></div>
            <div className="flex justify-between text-emerald-600"><span>DISCOUNT:</span><span>-{money(receipt.discount)}</span></div>
          </>
        )}
        <div className="flex items-baseline justify-between border-t border-black/15 pt-1 text-xs font-bold"><span>TOTAL:</span><span className="text-sm">{money(receipt.total)}</span></div>
        {change !== null && (
          <>
            <div className="flex justify-between opacity-70"><span>CASH:</span><span>{money(receipt.amountTendered!)}</span></div>
            <div className="flex justify-between opacity-70"><span>CHANGE:</span><span>{money(change)}</span></div>
          </>
        )}
      </div>
      <div className="flex flex-col items-center pb-1 pt-3 text-center">
        <img src={code128Uri(no, 40, 2)} alt="" className="h-7 w-full max-w-[200px] opacity-80" style={{ objectFit: 'fill' }} />
        <span className="mt-1 font-mono text-[8px] tracking-widest opacity-60">* {no} *</span>
      </div>
      <div className="pt-2 text-center text-[9px] opacity-70">
        <p className="font-medium">Thank you! {business.receiptNote}</p>
        <p className="mt-0.5 text-[8px] opacity-50">{business.website}</p>
      </div>
      {serrated && (
        <div className="absolute inset-x-0 bottom-0 flex h-1.5 translate-y-full overflow-hidden">
          <svg className="h-1.5 w-full text-[#F9F9F8]" preserveAspectRatio="none" viewBox="0 0 100 10"><polygon fill="currentColor" points="0,0 5,10 10,0 15,10 20,0 25,10 30,0 35,10 40,0 45,10 50,0 55,10 60,0 65,10 70,0 75,10 80,0 85,10 90,0 95,10 100,0" /></svg>
        </div>
      )}
    </div>
  );
}

/* ---- The plain 80mm thermal receipt: what is really printed ---- */
export const THERMAL_CSS = `
.pos-sheet{width:72mm;background:#fff;color:#000;font-family:'Bricolage Grotesque','Inter',Arial,Helvetica,sans-serif;font-size:12.5px;font-weight:500}
.pos-sheet .receipt{padding:3mm 2mm 4mm;line-height:1.4;background:#fff}
.pos-sheet .center{text-align:center}
.pos-sheet .muted{font-size:11px}
.pos-sheet .business-name{font-size:17px;font-weight:700}
.pos-sheet .rule{border-top:1px dashed #000;margin:8px 0}
.pos-sheet .row{display:table;width:100%}
.pos-sheet .row span{display:table-cell}
.pos-sheet .row span:first-child{padding-right:6px}
.pos-sheet .row span:last-child{text-align:right;white-space:nowrap}
.pos-sheet .row.total{font-size:15px;font-weight:700;border-top:2px solid #000;margin-top:4px;padding-top:4px}
.pos-sheet .item{margin-bottom:4px}
.pos-sheet .item-name{font-size:13px;font-weight:700}
.pos-sheet .bold{font-weight:700}`;

export function ReceiptThermal({ receipt, business }: { receipt: ReceiptData; business: ReceiptBusiness }) {
  const no = orderNo(receipt.id), change = changeOf(receipt), items = receipt.items.reduce((s, i) => s + i.quantity, 0);
  return (
    <div className="pos-sheet">
      <style>{THERMAL_CSS}</style>
      <div className="receipt">
        <div className="center">
          <div className="business-name">{business.full}</div>
          <div className="muted">{business.address}</div>
          <div className="muted">Tel: {business.phone}</div>
          <div className="muted">{business.website}</div>
        </div>
        <div className="rule" />
        <div className="row"><span>Receipt #</span><span>{String(receipt.id).padStart(6, '0')}</span></div>
        <div className="row"><span>Date</span><span>{receipt.saleDate}</span></div>
        <div className="row"><span>Served by</span><span>{receipt.servedBy}</span></div>
        <div className="rule" />
        {receipt.items.map((it, i) => (
          <div className="item" key={i}>
            <div className="item-name">{it.name}</div>
            <div className="row"><span>{it.quantity} &times; {money(it.unitPrice)}</span><span className="bold">{money(it.total)}</span></div>
          </div>
        ))}
        <div className="rule" />
        <div className="row"><span>Items</span><span>{items}</span></div>
        {receipt.discount > 0 && <div className="row"><span>Discount</span><span>-{money(receipt.discount)}</span></div>}
        <div className="row total"><span>Total</span><span>{money(receipt.total)}</span></div>
        {receipt.paymentMethod && <div className="row"><span>Paid by</span><span>{METHODS[receipt.paymentMethod] ?? receipt.paymentMethod}</span></div>}
        {change !== null && (
          <>
            <div className="row"><span>Cash</span><span>{money(receipt.amountTendered!)}</span></div>
            <div className="row"><span>Change</span><span>{money(change)}</span></div>
          </>
        )}
        {receipt.notes && (<><div className="rule" /><div className="muted">Note: {receipt.notes}</div></>)}
        <div className="rule" />
        <div className="center muted">
          {receipt.status === 'voided' && <div className="bold">*** UNDONE ***</div>}
          <div>Thank you!</div>
          <img src={code128Uri(no, 40, 2)} alt="" style={{ display: 'block', margin: '6px auto 2px', width: '62mm', maxWidth: '100%', height: '11mm' }} />
          <div className="muted">{no}</div>
          <div className="bold">{business.receiptNote}</div>
        </div>
      </div>
    </div>
  );
}

/* ---- The animated receipt printer (2.4s extrusion, ease [0.16, 1, 0.3, 1], chassis shiver while printing) ---- */
type Status = 'idle' | 'printing' | 'completed';

export function PosReceiptPrinter({ receipt, business, autoprint = false }: { receipt: ReceiptData; business: ReceiptBusiness; autoprint?: boolean }) {
  const [status, setStatus] = useState<Status>('idle');
  const [copied, setCopied] = useState(false);
  const [autoPrint, setAutoPrint] = useState(true);
  const printed = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const isPrinting = status === 'printing', isCompleted = status === 'completed';

  /** Prints only the plain receipt, on a page exactly as tall as the receipt, so it works anywhere on a page. */
  const printNow = () => {
    const el = sheet.current; if (!el) return;
    const mm = Math.ceil(el.getBoundingClientRect().height * 25.4 / 96) + 6;
    const frame = document.createElement('iframe');
    frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
    frame.srcdoc = '<!doctype html><html><head><meta charset="utf-8"><title>Receipt</title><style>@page{size:80mm ' + mm + 'mm;margin:0}html,body{width:80mm;margin:0;background:#fff}.pos-sheet{margin:0 auto}</style></head><body>' + el.innerHTML + '</body></html>';
    frame.onload = () => { frame.contentWindow?.focus(); frame.contentWindow?.print(); setTimeout(() => frame.remove(), 1500); };
    document.body.appendChild(frame);
  };
  const maybePrint = () => { if (!autoprint || !autoPrint || printed.current) return; printed.current = true; printNow(); };
  const start = () => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setStatus('completed'); maybePrint(); return; }
    setStatus('printing');
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => { setStatus('completed'); maybePrint(); }, 2400);
  };
  useEffect(() => { const t = setTimeout(start, 400); return () => { clearTimeout(t); if (timer.current) clearTimeout(timer.current); }; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const replay = () => { setStatus('idle'); setTimeout(start, 150); };
  const copy = () => { try { void navigator.clipboard?.writeText(orderNo(receipt.id)); } catch { /* clipboard blocked */ } setCopied(true); setTimeout(() => setCopied(false), 2000); };
  const action = 'flex items-center gap-1.5 rounded-lg border border-[#1F1F1F] bg-[#0E0E0E] px-3 py-1.5 text-xs font-medium text-[#A1A1A1] transition-colors hover:border-[#4A4A4A] hover:bg-[#141414] hover:text-[#FAFAFA]';

  return (
    <div className="mx-auto flex w-full max-w-[360px] select-none flex-col items-center" role="region" aria-label="Receipt printer">
      <style>{`
@keyframes rp-shiver { 0%, 100% { transform: translate(0, 0); } 20% { transform: translate(-.6px, -.2px); } 40% { transform: translate(.6px, .2px); } 60% { transform: translate(-.4px, -.2px); } 80% { transform: translate(.4px, 0); } }
@keyframes rp-feed { from { transform: translateY(-100%); opacity: .4; } to { transform: translateY(0); opacity: 1; } }
@keyframes rp-led { 0%, 100% { opacity: .4; transform: scale(.9); } 50% { opacity: 1; transform: scale(1.1); } }
.rp-shiver { animation: rp-shiver .18s ease-in-out infinite; }
.rp-paper-idle { transform: translateY(-100%); opacity: .4; }
.rp-paper-feed { animation: rp-feed 2.4s cubic-bezier(.16, 1, .3, 1) forwards; }
.rp-paper-done { transform: none; opacity: 1; }
.rp-led-blink { animation: rp-led .8s linear infinite; }
@media (prefers-reduced-motion: reduce) { .rp-shiver, .rp-paper-feed, .rp-led-blink { animation: none; } .rp-paper-idle { transform: none; opacity: 1; } }`}</style>

      <div className="mb-3 flex w-full items-center justify-between rounded-xl border border-[#1F1F1F] bg-[#0E0E0E] p-3 shadow-md" aria-live="polite">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-emerald-500/30 bg-emerald-500/10"><Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" /></div>
          <div className="min-w-0">
            <h4 className="truncate text-xs font-semibold text-[#FAFAFA]">Payment complete</h4>
            <p className="truncate text-[10px] text-[#A1A1A1]">Receipt has been issued</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <span className={'h-2 w-2 rounded-full ' + (isPrinting ? 'animate-ping bg-amber-400' : isCompleted ? 'bg-emerald-400' : 'bg-[#555555]')} />
          <span className="font-mono text-[10px] text-[#8a8a8a]">{isPrinting ? 'Printing' : isCompleted ? 'Ready' : 'Idle'}</span>
        </div>
      </div>

      <div className="relative flex w-full flex-col items-center">
        <div className={'relative z-20 w-full rounded-2xl border border-[#1F1F1F] bg-gradient-to-b from-[#141414] via-[#0E0E0E] to-[#0B0B0B] p-3.5 shadow-[0_12px_28px_rgba(0,0,0,0.6)] ' + (isPrinting ? 'rp-shiver' : '')}>
          <div className="absolute inset-x-3 top-0 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />
          <div className="mb-2 flex items-center justify-between border-b border-[#1F1F1F] pb-2">
            <div className="flex items-center gap-2">
              <div className="flex h-5 w-5 items-center justify-center rounded-md border border-[#1F1F1F] bg-[#0E0E0E] text-[#A1A1A1]"><ReceiptIcon className="h-3 w-3" aria-hidden="true" /></div>
              <span className="font-mono text-[11px] font-medium tracking-tight text-[#FAFAFA]">{business.name}{business.mark}</span>
            </div>
            <div className="flex items-center gap-1 rounded-full border border-[#1F1F1F] bg-[#050505] px-2 py-0.5">
              <span className={'h-1.5 w-1.5 rounded-full ' + (isPrinting ? 'rp-led-blink bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]' : isCompleted ? 'bg-emerald-500 shadow-[0_0_5px_rgba(52,211,153,0.4)]' : 'bg-[#444444]')} />
              <span className="font-mono text-[9px] uppercase text-[#6B6B6B]">{isPrinting ? 'FEED' : isCompleted ? 'ONLINE' : 'STANDBY'}</span>
            </div>
          </div>
          <div className="relative flex h-3 w-full items-center justify-center overflow-hidden rounded-full border border-[#1F1F1F] bg-[#050505] shadow-[inset_0_2px_4px_rgba(0,0,0,0.6)]">
            <div className="h-px w-3/4 bg-gradient-to-r from-transparent via-[#1F1F1F] to-transparent" />
          </div>
        </div>
        <div className="relative z-10 -mt-1.5 flex w-full justify-center overflow-hidden pb-4 pt-1">
          <ReceiptPaper receipt={receipt} business={business} className={'w-[92%] rounded-b-md ' + (status === 'idle' ? 'rp-paper-idle' : isPrinting ? 'rp-paper-feed' : 'rp-paper-done')} />
        </div>
      </div>

      <label className="mt-3 flex cursor-pointer items-center gap-2 text-xs text-neutral-500"><input type="checkbox" checked={autoPrint} onChange={() => setAutoPrint((v) => !v)} className="h-4 w-4 rounded border-neutral-300" /> Print the receipt automatically after each sale</label>

      <div className="mt-3 flex w-full items-center justify-center gap-2">
        <button type="button" onClick={replay} disabled={isPrinting} className={action + ' disabled:opacity-50'} title="Replay printing animation">
          <svg viewBox="0 0 24 24" className={'h-3.5 w-3.5 ' + (isPrinting ? 'animate-spin' : '')} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" /><path d="M3 3v5h5" /></svg>
          <span>Replay print</span>
        </button>
        <button type="button" onClick={printNow} className={action} title="Print the receipt"><ReceiptIcon className="h-3.5 w-3.5" aria-hidden="true" /><span>Print</span></button>
        <button type="button" onClick={copy} className={action} title="Copy receipt number">
          <svg viewBox="0 0 24 24" className={'h-3.5 w-3.5 ' + (copied ? 'text-emerald-400' : 'text-[#6B6B6B]')} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect width="14" height="14" x="8" y="8" rx="2" /><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" /></svg>
          <span className={copied ? 'text-emerald-400' : ''}>{copied ? 'Copied' : 'Copy receipt no.'}</span>
        </button>
      </div>

      {/* The plain thermal receipt: never shown on screen, measured and printed. */}
      <div ref={sheet} aria-hidden="true" style={{ position: 'absolute', left: -10000, top: 0 }}><ReceiptThermal receipt={receipt} business={business} /></div>
    </div>
  );
}
