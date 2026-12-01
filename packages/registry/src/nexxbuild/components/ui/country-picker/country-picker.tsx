'use client';
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Globe, X } from 'lucide-react';
import { COUNTRIES, type Country } from './country-data';

export type { Country } from './country-data';
export { COUNTRIES } from './country-data';

/**
 * CountryPicker: a "Select your country" button that opens a full-screen arc wheel.
 * Scroll, drag or use the arrow keys to bring a country onto the pointer. Hold it there for `dwellMs` and it is selected
 * with a burst of green particles. Enter selects at once. Everything is self-contained: no animation library, no layout impact
 * (the wheel renders in a portal on top of the page).
 *
 * The wheel's proportions follow the reference design: a circle about 7 rows in radius, soft blobs, a pink-edged focus pill,
 * a thin concentric arc and a dark pointer. All sizes derive from one number, the row spacing `P`.
 */
export type CountryPickerProps = {
  /** Controlled value (ISO 3166-1 alpha-2 code, e.g. "GH"). Leave out to let the picker keep its own value. */
  value?: string | null;
  defaultValue?: string | null;
  onChange?: (country: Country) => void;
  countries?: Country[];
  /** Where a flag image comes from. The NexxBuild hub serves its own copies; the default uses flagcdn.com. */
  flagSrc?: (code: string) => string;
  /** How long a country must sit on the pointer before it is chosen. Default 1500 ms. */
  dwellMs?: number;
  /** Country the wheel opens on when nothing is selected yet. Default "GH". */
  startCode?: string;
  label?: string;
  className?: string;
};

const defaultFlag = (code: string) => `https://flagcdn.com/w80/${code.toLowerCase()}.png`;
const GREENS = ['#22c55e', '#4ade80', '#16a34a', '#86efac', '#bbf7d0', '#10b981'];
const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));
const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

const CSS = `
.nxcp{--nxcp-bg:#f4f4f4;--nxcp-fg:#1e1e20;--nxcp-muted:#8c8c91;--nxcp-blob:#ececec;--nxcp-chip:#ffffff;--nxcp-chip-line:#e2e2e2;--nxcp-line:#d4d4d4;--nxcp-pointer:#3a3a3e;--nxcp-accent:#22c55e;--nxcp-focus:#e254c8;--nxcp-shadow:rgba(0,0,0,.07)}
.dark .nxcp,.nxcp[data-theme=dark]{--nxcp-bg:#0f0f12;--nxcp-fg:#f3f3f1;--nxcp-muted:#74747b;--nxcp-blob:#1b1b21;--nxcp-chip:#1f1f26;--nxcp-chip-line:#34343c;--nxcp-line:#2c2c33;--nxcp-pointer:#e6e6e4;--nxcp-shadow:rgba(0,0,0,.5)}
.nxcp-btn{display:inline-flex;align-items:center;gap:10px;height:46px;padding:0 18px 0 14px;border-radius:999px;border:1px solid var(--nxcp-chip-line);background:var(--nxcp-chip);color:var(--nxcp-fg);font:500 15px/1 system-ui,sans-serif;cursor:pointer;transition:transform .16s cubic-bezier(.23,1,.32,1),border-color .16s}
.nxcp-btn:hover{border-color:var(--nxcp-muted)}
.nxcp-btn:active{transform:scale(.97)}
.nxcp-btn:focus-visible,.nxcp-x:focus-visible{outline:2px solid var(--nxcp-accent);outline-offset:3px}
.nxcp-flag{width:26px;height:26px;border-radius:999px;object-fit:cover;display:block}
.nxcp-ov{position:fixed;inset:0;z-index:2147483000;background:var(--nxcp-bg);color:var(--nxcp-fg);font-family:system-ui,-apple-system,"SF Pro Text",sans-serif;overflow:hidden;touch-action:none;overscroll-behavior:none;outline:none;animation:nxcp-in .32s cubic-bezier(.23,1,.32,1) both}
@keyframes nxcp-in{from{opacity:0;transform:scale(1.03)}to{opacity:1;transform:none}}
@keyframes nxcp-pop{0%{transform:translate(-50%,-50%) scale(.4);opacity:0}60%{transform:translate(-50%,-50%) scale(1.12);opacity:1}100%{transform:translate(-50%,-50%) scale(1);opacity:1}}
@keyframes nxcp-rise{from{opacity:0;transform:translate(-50%,10px)}to{opacity:1;transform:translate(-50%,0)}}
.nxcp-head{position:absolute;top:0;left:0;right:0;display:flex;align-items:center;justify-content:space-between;padding:20px 22px;z-index:6;pointer-events:none}
.nxcp-title{display:inline-flex;align-items:center;gap:10px;font-size:15px;font-weight:600}
.nxcp-x{pointer-events:auto;width:44px;height:44px;border-radius:999px;border:1px solid var(--nxcp-chip-line);background:var(--nxcp-chip);color:var(--nxcp-fg);display:grid;place-items:center;cursor:pointer}
.nxcp-stage{position:absolute;inset:0;cursor:grab;z-index:1;isolation:isolate}
.nxcp-stage:active{cursor:grabbing}
.nxcp-fade{position:absolute;left:0;right:0;height:clamp(110px,26%,260px);z-index:5;pointer-events:none}
.nxcp-fade.t{top:0;--dir:to bottom}
.nxcp-fade.b{bottom:0;--dir:to top}
.nxcp-fade i,.nxcp-fade b{position:absolute;inset:0;display:block}
.nxcp-fade i{-webkit-backdrop-filter:blur(var(--b));backdrop-filter:blur(var(--b));-webkit-mask-image:linear-gradient(var(--dir),#000 0,transparent var(--m));mask-image:linear-gradient(var(--dir),#000 0,transparent var(--m))}
.nxcp-fade b{background:linear-gradient(var(--dir),color-mix(in srgb,var(--nxcp-bg) 82%,transparent) 0,color-mix(in srgb,var(--nxcp-bg) 38%,transparent) 45%,transparent 100%)}
.nxcp-item{position:absolute;left:0;top:0;width:0;height:0;will-change:transform,opacity;--f:0;user-select:none}
.nxcp-blob{position:absolute;left:0;top:0;width:calc(var(--p)*(.64 + var(--f)*.08));height:calc(var(--p)*.5);transform:translate(-50%,-50%);border-radius:999px;background:color-mix(in srgb,var(--nxcp-focus) calc(var(--f)*9%),var(--nxcp-blob));box-shadow:0 calc(var(--p)*.03) calc(var(--p)*.12) var(--nxcp-shadow);border:calc(var(--p)*.013 + 1px) solid color-mix(in srgb,var(--nxcp-focus) calc(var(--f)*100%),transparent);display:grid;place-items:center;overflow:hidden}
.nxcp-fl{position:relative;width:calc(var(--p)*.27);height:calc(var(--p)*.27);border-radius:999px;overflow:hidden;display:grid;place-items:center;box-shadow:0 0 0 1px rgba(0,0,0,.06)}
.nxcp-fl img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none}
.nxcp-code{font-size:calc(var(--p)*.1);font-weight:700;color:var(--nxcp-muted)}
.nxcp-label{position:absolute;top:0;right:calc(var(--p)*(.52 - var(--f)*.1));transform:translateY(-50%);white-space:nowrap;font-size:calc(var(--p)*(.15 + var(--f)*.02));font-weight:500;letter-spacing:-.01em;color:color-mix(in srgb,var(--nxcp-fg) calc(var(--f)*100%),var(--nxcp-muted));padding:calc(var(--p)*.05) calc(var(--p)*.11);border-radius:999px;border:1px solid color-mix(in srgb,var(--nxcp-chip-line) calc(var(--f)*100%),transparent);background:color-mix(in srgb,var(--nxcp-chip) calc(var(--f)*100%),transparent)}
.nxcp-point{position:absolute;border-radius:999px;background:var(--nxcp-pointer);z-index:4;pointer-events:none}
.nxcp-hint{position:absolute;left:50%;bottom:calc(26px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:6;font-size:13px;color:var(--nxcp-muted);text-align:center;padding:0 24px;max-width:420px;pointer-events:none}
.nxcp-done{position:absolute;left:50%;bottom:calc(64px + env(safe-area-inset-bottom));z-index:7;display:inline-flex;align-items:center;gap:10px;padding:12px 18px;border-radius:999px;background:var(--nxcp-chip);border:1px solid var(--nxcp-accent);font-weight:600;font-size:15px;animation:nxcp-rise .38s cubic-bezier(.23,1,.32,1) both}
.nxcp-check{position:absolute;z-index:8;width:64px;height:64px;border-radius:999px;background:var(--nxcp-accent);color:#fff;display:grid;place-items:center;animation:nxcp-pop .5s cubic-bezier(.23,1,.32,1) both;pointer-events:none;box-shadow:0 10px 30px rgba(34,197,94,.45)}
.nxcp-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
@media (prefers-reduced-motion: reduce){.nxcp-ov,.nxcp-done,.nxcp-check{animation:none}}
`;

type Particle = { x: number; y: number; vx: number; vy: number; r: number; rot: number; vr: number; life: number; max: number; c: string; rect: boolean };

function burst(canvas: HTMLCanvasElement, x: number, y: number) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const dpr = canvas.width / canvas.clientWidth || 1;
  const ps: Particle[] = [];
  const N = 130;
  for (let i = 0; i < N; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = 240 + Math.random() * 640;
    ps.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 260, r: 3 + Math.random() * 6, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 14, life: 0, max: 1.1 + Math.random() * 0.9, c: GREENS[(Math.random() * GREENS.length) | 0], rect: Math.random() > 0.5 });
  }
  const rings = [0, 0.12];
  let last = performance.now(), t0 = last, raf = 0;
  const step = (now: number) => {
    const dt = Math.min(0.04, (now - last) / 1000);
    last = now;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
    const el = (now - t0) / 1000;
    rings.forEach((d) => {
      const p = (el - d) / 0.7;
      if (p > 0 && p < 1) { ctx.globalAlpha = (1 - p) * 0.55; ctx.strokeStyle = '#22c55e'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, 30 + p * 150, 0, Math.PI * 2); ctx.stroke(); }
    });
    let alive = 0;
    for (const p of ps) {
      p.life += dt;
      if (p.life >= p.max) continue;
      alive++;
      p.vy += 1150 * dt; p.vx *= 0.985; p.vy *= 0.985;
      p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
      ctx.globalAlpha = Math.min(1, (1 - p.life / p.max) * 1.6);
      ctx.fillStyle = p.c;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      if (p.rect) ctx.fillRect(-p.r, -p.r * 0.5, p.r * 2, p.r); else { ctx.beginPath(); ctx.arc(0, 0, p.r * 0.7, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    if (alive > 0 || el < 0.9) raf = requestAnimationFrame(step); else ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
  };
  raf = requestAnimationFrame(step);
  return () => cancelAnimationFrame(raf);
}

function Wheel({ countries, flagSrc, dwellMs, startIndex, onPick, onClose }: { countries: Country[]; flagSrc: (c: string) => string; dwellMs: number; startIndex: number; onPick: (c: Country) => void; onClose: () => void }) {
  const n = countries.length;
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const ring = useRef<SVGRectElement>(null);
  const items = useRef(new Map<number, HTMLDivElement>());
  const st = useRef({ pos: startIndex, target: startIndex, dragging: false, wheelAt: 0, armed: false, settledAt: 0, done: false, w: 0, h: 0, P: 96, R: 680, cx: 0, anim: null as null | { from: number; to: number; t0: number; dur: number } });
  const [center, setCenter] = useState(startIndex);
  const [done, setDone] = useState<Country | null>(null);
  const [geo, setGeo] = useState({ cx: 0, cy: 0, R: 680, line: 600, P: 96 });
  const live = useRef<HTMLDivElement>(null);
  const lastCenter = useRef(-1);

  /**
   * Glide to a country with a quart ease-out: fast start, long soft landing exactly on the country.
   * If the finger was moving (`v`, rows per second) the duration is chosen so the glide starts at that speed, so letting go feels continuous.
   * A new glide always begins from where the wheel is right now, so it can be interrupted at any moment.
   */
  const glide = useCallback((to: number, v = 0) => {
    const s = st.current;
    const dest = clamp(Math.round(to), 0, n - 1);
    const dist = Math.abs(dest - s.pos);
    s.target = dest;
    if (dist < 0.002) { s.pos = dest; s.anim = null; return; }
    let dur = clamp(260 + dist * 90, 360, 1000);
    if (Math.abs(v) > 0.5) dur = clamp((4 * dist) / Math.abs(v) * 1000, 420, 1200);
    s.anim = { from: s.pos, to: dest, t0: performance.now(), dur: reduced() ? 1 : dur };
  }, [n]);

  const apply = useCallback(() => {
    const s = st.current;
    items.current.forEach((el, i) => {
      const d = i - s.pos, ad = Math.abs(d);
      if (ad > 5.2) { el.style.opacity = '0'; el.style.visibility = 'hidden'; return; }
      const th = (d * s.P) / s.R;
      const ax = s.cx + s.R * (1 - Math.cos(th)), ay = s.h / 2 + s.R * Math.sin(th);
      const f = clamp(1 - ad * 1.5, 0, 1);
      el.style.visibility = 'visible';
      el.style.opacity = String(clamp(1 - ad * 0.22, 0, 1));
      el.style.zIndex = String(100 - Math.round(ad * 10));
      el.style.transform = `translate3d(${ax.toFixed(1)}px,${ay.toFixed(1)}px,0) rotate(${(-th).toFixed(3)}rad)`;
      el.style.setProperty('--f', f.toFixed(3));
    });
  }, []);

  const measure = useCallback(() => {
    const el = root.current;
    if (!el) return;
    const w = el.clientWidth, h = el.clientHeight;
    const s = st.current;
    s.w = w; s.h = h;
    s.P = clamp(h * 0.125, 84, 132);
    s.R = s.P * 7.1;
    const cw = Math.min(w, 640);
    s.cx = (w - cw) / 2 + cw * 0.52;
    setGeo({ cx: s.cx, cy: h / 2, R: s.R, line: s.R - s.P * 0.72, P: s.P });
    const c = canvas.current;
    if (c) { const dpr = Math.min(2, window.devicePixelRatio || 1); c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
    el.style.setProperty('--p', s.P.toFixed(1) + 'px');
    apply();
  }, [apply]);

  useLayoutEffect(() => { measure(); }, [measure, center]);
  useEffect(() => { const ro = new ResizeObserver(measure); if (root.current) ro.observe(root.current); return () => ro.disconnect(); }, [measure]);

  const pointerX = (g: { cx: number; P: number }) => g.cx + g.P * 0.79;

  const complete = useCallback((i: number) => {
    const s = st.current;
    if (s.done) return;
    s.done = true;
    const c = countries[i];
    setDone(c);
    onPick(c);
    if (!reduced() && canvas.current) burst(canvas.current, s.cx + s.P * 0.79, s.h / 2);
    window.setTimeout(onClose, reduced() ? 600 : 1700);
  }, [countries, onPick, onClose]);

  useEffect(() => {
    const s = st.current;
    let raf = 0, last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!s.done) {
        if (!s.dragging && s.wheelAt !== 0 && now - s.wheelAt > 120) { s.wheelAt = 0; glide(s.target); }
        if (s.anim) {
          // ease-out glide: 1 - (1 - t)^4
          const p = clamp((now - s.anim.t0) / s.anim.dur, 0, 1);
          s.pos = s.anim.from + (s.anim.to - s.anim.from) * (1 - Math.pow(1 - p, 4));
          if (p >= 1) { s.pos = s.anim.to; s.anim = null; }
        } else {
          // finger or wheel is driving: follow it closely but softly
          const next = s.pos + (s.target - s.pos) * (1 - Math.exp(-dt * (s.dragging ? 32 : 16)));
          s.pos = Math.abs(s.target - next) < 0.0004 ? s.target : next;
        }
        const idx = clamp(Math.round(s.pos), 0, n - 1);
        if (idx !== lastCenter.current) { lastCenter.current = idx; setCenter(idx); if (live.current) live.current.textContent = countries[idx].name; }
        apply();
        const settled = !s.dragging && s.wheelAt === 0 && !s.anim && Math.abs(s.pos - Math.round(s.pos)) < 0.01;
        let p = 0;
        if (s.armed && settled) { if (!s.settledAt) s.settledAt = now; p = (now - s.settledAt) / dwellMs; if (p >= 1) { complete(idx); p = 1; } } else s.settledAt = 0;
        if (ring.current) { ring.current.style.strokeDashoffset = String(1 - clamp(p, 0, 1)); ring.current.style.opacity = p > 0.01 ? '1' : '0'; }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [apply, complete, countries, dwellMs, glide, n]);

  // input: wheel, drag, keys
  useEffect(() => {
    const el = stage.current, s = st.current;
    if (!el) return;
    const arm = () => { s.armed = true; s.settledAt = 0; };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (s.done) return;
      arm();
      if (s.anim) { s.anim = null; s.target = s.pos; }   // a new scroll interrupts any glide from where it is now
      s.target = clamp(s.target + (e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY) / (s.P * 1.5), -0.35, n - 0.65);
      s.wheelAt = performance.now();
    };
    let sy = 0, st0 = 0, moved = 0, lastY = 0, lastT = 0, v = 0, pid = -1;
    const down = (e: PointerEvent) => {
      if (s.done || (e.pointerType === 'mouse' && e.button !== 0)) return;
      pid = e.pointerId; el.setPointerCapture(pid);
      s.anim = null; s.wheelAt = 0;
      s.dragging = true; sy = lastY = e.clientY; st0 = s.target = s.pos; lastT = performance.now(); v = 0; moved = 0; arm();
    };
    const move = (e: PointerEvent) => {
      if (!s.dragging || e.pointerId !== pid) return;
      const dy = sy - e.clientY; moved = Math.max(moved, Math.abs(dy));
      let t = st0 + dy / s.P;
      if (t < 0) t = t * 0.35; else if (t > n - 1) t = n - 1 + (t - (n - 1)) * 0.35;
      s.target = t;
      const now = performance.now(), dt = (now - lastT) / 1000;
      if (dt > 0.008) { v = (lastY - e.clientY) / s.P / dt * 0.6 + v * 0.4; lastY = e.clientY; lastT = now; }
      s.settledAt = 0;
    };
    const up = (e: PointerEvent) => {
      if (!s.dragging || e.pointerId !== pid) return;
      s.dragging = false;
      if (moved < 6) {
        const r = el.getBoundingClientRect();
        const y = e.clientY - r.top, d = (y - s.h / 2) / s.P;
        glide(s.pos + d * 0.95);
      } else {
        // let go: project where the flick was heading (it decelerates), then ease out onto the nearest country at the same speed
        const vv = clamp(v, -16, 16);
        glide(s.pos + vv * 0.3, vv);
      }
      arm();
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); onClose(); return; }
      if (s.done) return;
      const base = Math.round(s.target);
      const go = (t: number) => { e.preventDefault(); arm(); glide(t); };
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') go(base + 1);
      else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') go(base - 1);
      else if (e.key === 'PageDown') go(base + 6);
      else if (e.key === 'PageUp') go(base - 6);
      else if (e.key === 'Home') go(0);
      else if (e.key === 'End') go(n - 1);
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); complete(clamp(Math.round(s.pos), 0, n - 1)); }
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    const r = root.current; r?.addEventListener('keydown', key); r?.focus();
    return () => { el.removeEventListener('wheel', onWheel); el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); r?.removeEventListener('keydown', key); };
  }, [complete, glide, n, onClose]);

  const visible: number[] = [];
  for (let i = Math.max(0, center - 7); i <= Math.min(n - 1, center + 7); i++) visible.push(i);
  const ringW = geo.P * 0.72 + 8, ringH = geo.P * 0.5 + 8;
  const px = pointerX(geo);
  return (
    <div ref={root} className="nxcp nxcp-ov" role="dialog" aria-modal="true" aria-label="Select your country" tabIndex={-1}>
      <div className="nxcp-head">
        <span className="nxcp-title"><Globe size={20} strokeWidth={1.8} /> Select your country</span>
        <button type="button" className="nxcp-x" onClick={onClose} aria-label="Close"><X size={20} strokeWidth={1.8} /></button>
      </div>
      <div ref={stage} className="nxcp-stage" role="listbox" aria-label="Countries">
        <svg width="100%" height="100%" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }} aria-hidden="true">
          <circle cx={geo.cx + geo.R} cy={geo.cy} r={geo.line} fill="none" stroke="var(--nxcp-line)" strokeWidth="1.5" />
          <rect ref={ring} x={geo.cx - ringW / 2} y={geo.cy - ringH / 2} width={ringW} height={ringH} rx={ringH / 2} fill="none" stroke="var(--nxcp-accent)" strokeWidth="3.5" strokeLinecap="round" pathLength={1} strokeDasharray="1" strokeDashoffset="1" style={{ opacity: 0 }} />
        </svg>
        {visible.map((i) => {
          const c = countries[i];
          return (
            <div key={c.code} ref={(el) => { if (el) items.current.set(i, el); else items.current.delete(i); }} className="nxcp-item" role="option" aria-selected={i === center} style={{ opacity: 0 }}>
              <div className="nxcp-blob">
                <span className="nxcp-fl">
                  <span className="nxcp-code">{c.code}</span>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={flagSrc(c.code)} alt="" draggable={false} decoding="async" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
                </span>
              </div>
              <span className="nxcp-label">{c.name}</span>
            </div>
          );
        })}
        <div className="nxcp-point" style={{ left: px - geo.P * 0.225, top: geo.cy - geo.P * 0.085, width: geo.P * 0.45, height: geo.P * 0.17 }} />
      </div>
      {/* Glass fade where countries emerge and disappear: blur layers of rising strength under a frosted tint. */}
      {(['t', 'b'] as const).map((edge) => (
        <div key={edge} className={'nxcp-fade ' + edge} aria-hidden="true">
          {[['1.5px', '100%'], ['4px', '74%'], ['8px', '52%'], ['14px', '32%']].map(([b, m]) => <i key={b} style={{ ['--b' as string]: b, ['--m' as string]: m }} />)}
          <b />
        </div>
      ))}
      <canvas ref={canvas} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 9 }} aria-hidden="true" />
      {done && <div className="nxcp-check" style={{ left: px, top: geo.cy }}><Check size={34} strokeWidth={3} /></div>}
      {done ? (
        <div className="nxcp-done" role="status">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="nxcp-flag" src={flagSrc(done.code)} alt="" /> {done.name} selected
        </div>
      ) : (
        <p className="nxcp-hint">Scroll or drag, then hold a country on the pointer for {Number((dwellMs / 1000).toFixed(1))} seconds to select it. Press Enter to choose now.</p>
      )}
      <div ref={live} className="nxcp-sr" aria-live="polite" />
    </div>
  );
}

export function CountryPicker({ value, defaultValue = null, onChange, countries = COUNTRIES, flagSrc = defaultFlag, dwellMs = 1500, startCode = 'GH', label = 'Select your country', className }: CountryPickerProps) {
  const [inner, setInner] = useState<string | null>(defaultValue);
  const code = value !== undefined ? value : inner;
  const selected = useMemo(() => countries.find((c) => c.code === code) ?? null, [countries, code]);
  const [open, setOpen] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  const id = useId();
  const start = useMemo(() => Math.max(0, countries.findIndex((c) => c.code === (selected?.code ?? startCode))), [countries, selected, startCode]);

  useEffect(() => {
    if (!open) return;
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    return () => { document.documentElement.style.overflow = prev; };
  }, [open]);

  const close = useCallback(() => { setOpen(false); window.setTimeout(() => btn.current?.focus(), 0); }, []);
  const pick = useCallback((c: Country) => { setInner(c.code); onChange?.(c); }, [onChange]);

  return (
    <span className={'nxcp ' + (className ?? '')} style={{ display: 'inline-block' }}>
      <style>{CSS}</style>
      <button ref={btn} type="button" className="nxcp-btn" onClick={() => setOpen(true)} aria-haspopup="dialog" aria-expanded={open} aria-controls={id}>
        {selected ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="nxcp-flag" src={flagSrc(selected.code)} alt="" />
            <span>{selected.name}</span>
          </>
        ) : (
          <>
            <Globe size={20} strokeWidth={1.8} aria-hidden="true" />
            <span>{label}</span>
          </>
        )}
        <ChevronDown size={16} strokeWidth={1.8} aria-hidden="true" style={{ opacity: 0.6 }} />
      </button>
      {open && typeof document !== 'undefined' && createPortal(<><style>{CSS}</style><div id={id}><Wheel countries={countries} flagSrc={flagSrc} dwellMs={dwellMs} startIndex={start} onPick={pick} onClose={close} /></div></>, document.body)}
    </span>
  );
}
