'use client';
import { useCallback, useEffect, useRef, useState, type CSSProperties, type DragEvent, type KeyboardEvent } from 'react';
import { Check, Trash2 } from 'lucide-react';

/**
 * UploadFiles: an "Upload Files" card that works as a trial. Files you add are read in the browser only; nothing is saved or sent anywhere.
 *
 * Adding: the row fills left to right (longer for bigger files) while small green sparkles ride the leading edge, then settles as uploaded.
 * Deleting: a red cut sweeps across the row in one second with red sparkles following it, the row dissolves behind the cut and shows "Deleted".
 * No animation library. Sparkles are one small canvas per card. Reduced motion skips the sparkles and shortens the animations.
 */
export type UploadKind = 'pdf' | 'word';
export type UploadFile = { id: string; name: string; size: number; kind: UploadKind; file?: File };

export type UploadFilesProps = {
  /** Rows to show at the start, already uploaded. */
  initialFiles?: { name: string; size: number; kind?: UploadKind }[];
  title?: string;
  /** Largest file accepted, in bytes. Default 1 GB. */
  maxBytes?: number;
  onChange?: (files: UploadFile[]) => void;
  /** The Upload button was pressed. Nothing is sent by this component; use the files however you like. */
  onUpload?: (files: UploadFile[]) => void;
  /** 'auto' follows the page (a .dark ancestor), or force 'light' or 'dark'. */
  theme?: 'auto' | 'light' | 'dark';
  className?: string;
};

type Status = 'uploading' | 'done' | 'deleting' | 'gone';
type Item = UploadFile & { status: Status; t0: number; dur: number; d0: number };
type Spark = { x: number; y: number; vx: number; vy: number; g: number; life: number; max: number; r: number; star: boolean; c: string; rot: number };

const MB = 1024 * 1024;
const GREEN = ['#16a34a', '#22c55e', '#4ade80', '#86efac'];
const RED = ['#dc2626', '#ef4444', '#f87171', '#fca5a5'];
const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));
const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const kindOf = (name: string): UploadKind | null => { const e = name.toLowerCase().split('.').pop() ?? ''; return e === 'pdf' ? 'pdf' : ['doc', 'docx', 'word'].includes(e) ? 'word' : null; };
const fmt = (b: number) => (b >= MB ? `${Math.round(b / MB)}MB` : `${Math.max(1, Math.round(b / 1024))}KB`);
let seq = 0;

const CSS = `
.nxuf{--bg:#ffffff;--fg:#1b1b1d;--muted:#8d8d92;--zone:#f5f5f5;--zone-fg:#4a4a4e;--line:#e3e3e3;--btn:#141414;--btn-fg:#ffffff;--ok:#22c55e;--bad:#ef4444;--card-line:transparent;--zone-line:transparent;display:block;width:100%;max-width:388px;font-family:Inter,system-ui,-apple-system,"Segoe UI",sans-serif;position:relative}
.dark .nxuf:not([data-theme=light]),.nxuf[data-theme=dark]{--bg:#17171a;--fg:#f2f2f0;--muted:#7d7d84;--zone:#202024;--zone-fg:#c9c9cc;--line:#2c2c32;--btn:#f2f2f0;--btn-fg:#141414;--card-line:#3a3a42;--zone-line:#34343c}
.nxuf-card{position:relative;background:var(--bg);color:var(--fg);border-radius:44px;padding:17px 19px 19px;border:1px solid var(--card-line)}
.nxuf-title{margin:2px 0 16px;text-align:center;font-size:15px;font-weight:600;letter-spacing:-.01em}
.nxuf-zone{display:grid;place-items:center;align-content:center;gap:6px;height:150px;border-radius:28px;background:var(--zone);text-align:center;cursor:pointer;border:1.5px dashed var(--zone-line);transition:border-color .18s,background-color .18s,transform .16s cubic-bezier(.23,1,.32,1);outline:none}
.nxuf-zone:hover{background:color-mix(in srgb,var(--zone) 92%,var(--fg))}
.nxuf-zone:active{transform:scale(.99)}
.nxuf-zone:focus-visible{box-shadow:0 0 0 2px var(--bg),0 0 0 4px var(--fg)}
.nxuf-zone[data-over=true]{border-color:var(--ok);background:color-mix(in srgb,var(--zone) 88%,var(--ok))}
.nxuf-zone[data-shake=true]{animation:nxuf-shake .4s}
@keyframes nxuf-shake{20%{transform:translateX(-6px)}45%{transform:translateX(5px)}70%{transform:translateX(-3px)}100%{transform:none}}
.nxuf-zone b{font-size:17px;font-weight:500;color:var(--zone-fg)}
.nxuf-zone span{font-size:14px;color:var(--muted)}
.nxuf-notice{min-height:20px;margin:8px 4px 0;text-align:center;font-size:13px;color:var(--bad)}
.nxuf-list{list-style:none;margin:6px 0 0;padding:0}
.nxuf-row{position:relative;height:52px;margin-bottom:8px;border-radius:16px;border:1px solid var(--line);background:var(--bg);overflow:hidden;--u:0;--d:0;transition:height .26s cubic-bezier(.23,1,.32,1),margin .26s cubic-bezier(.23,1,.32,1),opacity .2s,border-width .26s}
.nxuf-row[data-s=gone]{height:0;margin-bottom:0;opacity:0;border-width:0}
.nxuf-fill{position:absolute;left:0;top:0;bottom:0;width:calc(var(--u)*100%);background:linear-gradient(90deg,color-mix(in srgb,var(--ok) 3%,transparent),color-mix(in srgb,var(--ok) 16%,transparent));border-right:2px solid color-mix(in srgb,var(--ok) 60%,transparent);box-shadow:5px 0 14px -3px color-mix(in srgb,var(--ok) 55%,transparent);transition:opacity .5s}
.nxuf-row:not([data-s=uploading]) .nxuf-fill{opacity:0}
.nxuf-content{position:relative;z-index:2;display:flex;align-items:center;gap:12px;height:100%;padding:0 14px 0 13px}
.nxuf-row[data-s=deleting] .nxuf-content,.nxuf-row[data-s=gone] .nxuf-content{-webkit-mask-image:linear-gradient(90deg,transparent calc(var(--d)*112% - 16%),#000 calc(var(--d)*112% - 6%));mask-image:linear-gradient(90deg,transparent calc(var(--d)*112% - 16%),#000 calc(var(--d)*112% - 6%))}
.nxuf-red{position:absolute;left:0;top:0;bottom:0;width:calc(var(--d)*112% - 6%);z-index:1;background:linear-gradient(90deg,color-mix(in srgb,var(--bad) 20%,transparent),color-mix(in srgb,var(--bad) 8%,transparent));border-right:2px solid color-mix(in srgb,var(--bad) 70%,transparent);box-shadow:5px 0 16px -2px color-mix(in srgb,var(--bad) 60%,transparent);opacity:0}
.nxuf-row[data-s=deleting] .nxuf-red,.nxuf-row[data-s=gone] .nxuf-red{opacity:1}
.nxuf-gone{position:absolute;inset:0;z-index:3;display:flex;align-items:center;gap:8px;padding-left:15px;color:var(--bad);font-size:15px;font-weight:600;opacity:0;-webkit-mask-image:linear-gradient(90deg,#000 calc(var(--d)*112% - 16%),transparent calc(var(--d)*112% - 6%));mask-image:linear-gradient(90deg,#000 calc(var(--d)*112% - 16%),transparent calc(var(--d)*112% - 6%));pointer-events:none}
.nxuf-row[data-s=deleting] .nxuf-gone,.nxuf-row[data-s=gone] .nxuf-gone{opacity:1}
.nxuf-meta{min-width:0;flex:1;line-height:1.25}
.nxuf-name{font-size:15px;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.nxuf-size{display:flex;gap:6px;align-items:center;font-size:14px;color:var(--muted)}
.nxuf-pct{display:none;color:var(--ok);font-weight:600;font-variant-numeric:tabular-nums}
.nxuf-row[data-s=uploading] .nxuf-pct{display:inline}
.nxuf-ok{display:grid;place-items:center;width:20px;height:20px;border-radius:99px;background:var(--ok);color:#fff;opacity:0;transform:scale(.4);transition:opacity .3s,transform .4s cubic-bezier(.23,1,.32,1)}
.nxuf-row[data-s=done] .nxuf-ok{opacity:1;transform:none}
.nxuf-del{display:grid;place-items:center;width:34px;height:34px;margin-right:-6px;border:0;border-radius:99px;background:transparent;color:var(--muted);cursor:pointer;transition:color .15s,background-color .15s,transform .15s cubic-bezier(.23,1,.32,1)}
.nxuf-del:hover{color:var(--bad);background:color-mix(in srgb,var(--bad) 10%,transparent)}
.nxuf-del:active{transform:scale(.92)}
.nxuf-del:focus-visible,.nxuf-btn:focus-visible{outline:2px solid var(--ok);outline-offset:2px}
.nxuf-btn{width:100%;height:52px;margin-top:6px;border:0;border-radius:99px;background:var(--btn);color:var(--btn-fg);font:600 15px/1 Inter,system-ui,sans-serif;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:8px;transition:transform .16s cubic-bezier(.23,1,.32,1),opacity .2s}
.nxuf-btn:active:not(:disabled){transform:scale(.98)}
.nxuf-btn:disabled{opacity:.4;cursor:not-allowed}
.nxuf-canvas{position:absolute;left:-24px;top:-24px;pointer-events:none;z-index:5}
.nxuf-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
@media (prefers-reduced-motion: reduce){.nxuf-zone[data-shake=true]{animation:none}.nxuf-row,.nxuf-ok{transition-duration:.01s}}
`;

function FileIcon({ kind }: { kind: UploadKind }) {
  const c = kind === 'pdf' ? ['#ff7a7a', '#ef4f4f'] : ['#4aa3ff', '#2271e8'];
  const id = 'g' + kind;
  return (
    <svg width="28" height="34" viewBox="0 0 28 34" aria-hidden="true" style={{ flex: 'none' }}>
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={c[0]} /><stop offset="1" stopColor={c[1]} /></linearGradient></defs>
      <path d="M5 1h13l9 9v20a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V4a3 3 0 0 1 3-3z" fill={`url(#${id})`} />
      <path d="M18 1l9 9h-6a3 3 0 0 1-3-3z" fill="#fff" opacity=".35" />
      <text x="14" y="25" textAnchor="middle" fontSize={kind === 'pdf' ? 8 : 6.6} fontWeight="800" fill="#fff" fontFamily="Inter,system-ui,sans-serif">{kind === 'pdf' ? 'PDF' : 'WORD'}</text>
    </svg>
  );
}

export function UploadFiles({ initialFiles = [], title = 'Upload Files', maxBytes = 1024 * MB, onChange, onUpload, theme = 'auto', className }: UploadFilesProps) {
  const [items, setItems] = useState<Item[]>(() => initialFiles.map((f) => ({ id: 'f' + ++seq, name: f.name, size: f.size, kind: f.kind ?? kindOf(f.name) ?? 'pdf', status: 'done', t0: 0, dur: 0, d0: 0 })));
  const ref = useRef<Item[]>(items);
  const card = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const rows = useRef(new Map<string, HTMLLIElement>());
  const sparks = useRef<Spark[]>([]);
  const raf = useRef(0);
  const running = useRef(false);
  const [over, setOver] = useState(false);
  const [shake, setShake] = useState(false);
  const [notice, setNotice] = useState('');
  const [sent, setSent] = useState(false);
  const [live, setLive] = useState('');
  const depth = useRef(0);

  const commit = useCallback((next: Item[]) => { ref.current = next; setItems(next); onChange?.(next.filter((i) => i.status !== 'gone').map(({ id, name, size, kind, file }) => ({ id, name, size, kind, file }))); }, [onChange]);
  const setStatus = useCallback((id: string, status: Status, extra: Partial<Item> = {}) => commit(ref.current.map((i) => (i.id === id ? { ...i, status, ...extra } : i))), [commit]);

  const emit = (x: number, y: number, n: number, red: boolean) => {
    const pal = red ? RED : GREEN;
    for (let i = 0; i < n; i++) {
      if (sparks.current.length > 240) break;
      const star = Math.random() < 0.45;
      sparks.current.push({ x, y, vx: (red ? -10 : 8) + (Math.random() - 0.5) * 70, vy: (red ? 20 : -14) + (Math.random() - 0.5) * 60, g: red ? 150 : -20, life: 0, max: 0.5 + Math.random() * 0.55, r: star ? 2 + Math.random() * 2.6 : 0.9 + Math.random() * 1.3, star, c: pal[(Math.random() * pal.length) | 0], rot: Math.random() * 1.5 });
    }
  };

  const loop = useCallback((now: number, last: number) => {
    const el = card.current, cv = canvas.current;
    if (!el || !cv) { running.current = false; return; }
    const dt = Math.min(0.05, (now - last) / 1000);
    const cr = el.getBoundingClientRect();
    const quiet = reduced();
    let busy = false;
    for (const it of ref.current) {
      const row = rows.current.get(it.id);
      if (!row) continue;
      const r = row.getBoundingClientRect();
      const ox = r.left - cr.left + 24, oy = r.top - cr.top + 24;
      if (it.status === 'uploading') {
        busy = true;
        const p = clamp((now - it.t0) / (quiet ? 300 : it.dur), 0, 1), e = easeInOut(p);
        row.style.setProperty('--u', e.toFixed(4));
        const pct = row.querySelector('[data-pct]'); if (pct) pct.textContent = Math.round(e * 100) + '%';
        // emit in proportion to how fast the edge is moving, so sparkles spread evenly along the row instead of bunching where it starts slowly
        if (!quiet && p > 0 && p < 1) emit(ox + r.width * e, oy + 4 + Math.random() * (r.height - 8), Math.floor(90 * dt * (0.3 + 0.85 * (p < 0.5 ? 4 * p : 4 * (1 - p))) + Math.random()), false);
        if (p >= 1) { setStatus(it.id, 'done'); setLive(it.name + ' uploaded'); }
      } else if (it.status === 'deleting') {
        busy = true;
        const q = clamp((now - it.d0) / (quiet ? 250 : 1000), 0, 1), e = easeInOut(q);
        row.style.setProperty('--d', e.toFixed(4));
        if (!quiet && q < 1) emit(ox + r.width * clamp(e * 1.12 - 0.06, 0, 1), oy + 3 + Math.random() * (r.height - 6), Math.floor(170 * dt * (0.3 + 0.85 * (q < 0.5 ? 4 * q : 4 * (1 - q))) + Math.random()), true);
        if (q >= 1) {
          setStatus(it.id, 'gone');
          setLive(it.name + ' deleted');
          window.setTimeout(() => commit(ref.current.filter((i) => i.id !== it.id)), 320);
        }
      }
    }
    const ctx = cv.getContext('2d');
    if (ctx) {
      const dpr = cv.width / cv.clientWidth || 1;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cv.clientWidth, cv.clientHeight);
      const next: Spark[] = [];
      for (const s of sparks.current) {
        s.life += dt;
        if (s.life >= s.max) continue;
        s.vy += s.g * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.rot += dt * 2;
        const k = s.life / s.max;
        ctx.globalAlpha = Math.pow(Math.sin(Math.PI * k), 0.7) * 0.95;
        ctx.fillStyle = s.c;
        ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.rot);
        if (s.star) {
          const a = s.r * (1 - k * 0.35), b = a * 0.28;
          ctx.beginPath(); ctx.moveTo(0, -a); ctx.lineTo(b, -b); ctx.lineTo(a, 0); ctx.lineTo(b, b); ctx.lineTo(0, a); ctx.lineTo(-b, b); ctx.lineTo(-a, 0); ctx.lineTo(-b, -b); ctx.closePath(); ctx.fill();
        } else { ctx.beginPath(); ctx.arc(0, 0, s.r, 0, Math.PI * 2); ctx.fill(); }
        ctx.restore();
        next.push(s);
      }
      ctx.globalAlpha = 1;
      sparks.current = next;
      if (next.length) busy = true;
    }
    if (busy) raf.current = requestAnimationFrame((t) => loop(t, now)); else running.current = false;
  }, [commit, setStatus]);

  const wake = useCallback(() => { if (running.current) return; running.current = true; const t = performance.now(); raf.current = requestAnimationFrame((n) => loop(n, t)); }, [loop]);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  useEffect(() => {
    const el = card.current, cv = canvas.current;
    if (!el || !cv) return;
    const fit = () => { const dpr = Math.min(2, window.devicePixelRatio || 1), w = el.clientWidth + 48, h = el.clientHeight + 48; cv.style.width = w + 'px'; cv.style.height = h + 'px'; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); };
    fit();
    const ro = new ResizeObserver(fit); ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const warn = (msg: string) => { setNotice(msg); setShake(true); window.setTimeout(() => setShake(false), 420); window.setTimeout(() => setNotice(''), 2600); };

  const addFiles = (list: File[]) => {
    const add: Item[] = [];
    let bad = '';
    for (const f of list) {
      const kind = kindOf(f.name);
      if (!kind) { bad = 'Only PDF and Word files can be added.'; continue; }
      if (f.size > maxBytes) { bad = `That file is over ${Math.round(maxBytes / (1024 * MB))}GB.`; continue; }
      add.push({ id: 'f' + ++seq, name: f.name, size: f.size, kind, file: f, status: 'uploading', t0: performance.now() + add.length * 140, dur: clamp(900 + (f.size / MB) * 60, 1200, 4000), d0: 0 });
    }
    if (bad) warn(bad);
    if (add.length) { setSent(false); commit([...ref.current, ...add]); wake(); }
  };

  const del = (id: string) => { setStatus(id, 'deleting', { d0: performance.now() }); wake(); };
  const onDrop = (e: DragEvent) => { e.preventDefault(); depth.current = 0; setOver(false); addFiles(Array.from(e.dataTransfer.files)); };
  const zoneKey = (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.current?.click(); } };

  const uploaded = items.filter((i) => i.status === 'done');
  const busy = items.some((i) => i.status === 'uploading' || i.status === 'deleting');
  const send = () => { onUpload?.(uploaded.map(({ id, name, size, kind, file }) => ({ id, name, size, kind, file }))); setSent(true); setLive(uploaded.length + ' files confirmed'); window.setTimeout(() => setSent(false), 1800); };

  return (
    <div className={'nxuf ' + (className ?? '')} data-theme={theme === 'auto' ? undefined : theme}>
      <style>{CSS}</style>
      <div ref={card} className="nxuf-card">
        <h3 className="nxuf-title">{title}</h3>
        <input ref={input} type="file" hidden multiple accept=".pdf,.doc,.docx,.word" onChange={(e) => { addFiles(Array.from(e.target.files ?? [])); e.target.value = ''; }} />
        <div className="nxuf-zone" role="button" tabIndex={0} aria-label="Add a file: drop a file here or browse" data-over={over} data-shake={shake}
          onClick={() => input.current?.click()} onKeyDown={zoneKey}
          onDragEnter={(e) => { e.preventDefault(); depth.current++; setOver(true); }}
          onDragOver={(e) => e.preventDefault()}
          onDragLeave={() => { depth.current = Math.max(0, depth.current - 1); if (!depth.current) setOver(false); }}
          onDrop={onDrop}>
          <b>Drop file here or browse</b>
          <span>PDF, WORD up to 1GB</span>
        </div>
        <div className="nxuf-notice" role="status">{notice}</div>
        <ul className="nxuf-list">
          {items.map((it) => (
            <li key={it.id} ref={(el) => { if (el) rows.current.set(it.id, el); else rows.current.delete(it.id); }} className="nxuf-row" data-s={it.status} style={it.status === 'done' ? ({ ['--u' as string]: 1 } as CSSProperties) : undefined}>
              <div className="nxuf-fill" aria-hidden="true" />
              <div className="nxuf-red" aria-hidden="true" />
              <div className="nxuf-gone" aria-hidden="true"><Trash2 size={17} strokeWidth={1.8} /> Deleted</div>
              <div className="nxuf-content">
                <FileIcon kind={it.kind} />
                <div className="nxuf-meta">
                  <div className="nxuf-name">{it.name}</div>
                  <div className="nxuf-size"><span data-pct className="nxuf-pct">0%</span><span>{fmt(it.size)}</span></div>
                </div>
                <span className="nxuf-ok" aria-hidden="true"><Check size={13} strokeWidth={3} /></span>
                <button type="button" className="nxuf-del" aria-label={`Delete ${it.name}`} disabled={it.status === 'deleting' || it.status === 'gone'} onClick={() => del(it.id)}><Trash2 size={20} strokeWidth={1.6} /></button>
              </div>
            </li>
          ))}
        </ul>
        <button type="button" className="nxuf-btn" disabled={!uploaded.length || busy} onClick={send}>{sent ? <><Check size={17} strokeWidth={2.6} /> Uploaded</> : 'Upload'}</button>
        <canvas ref={canvas} className="nxuf-canvas" aria-hidden="true" />
        <div className="nxuf-sr" aria-live="polite">{live}</div>
      </div>
    </div>
  );
}
