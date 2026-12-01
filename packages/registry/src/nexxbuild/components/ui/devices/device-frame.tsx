'use client';
import { useEffect, useId, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode, type Ref } from 'react';
import { DEVICES, ptPerMm, type DeviceId, type DuoSpec, type Finish, type LaptopSpec, type PhoneSpec } from './device-specs';

export { DEVICES, DEVICE_IDS, type DeviceId } from './device-specs';

/**
 * DeviceFrame: physical Apple device mockups drawn as vectors, with an empty, replaceable screen.
 *
 * Layers, bottom to top: body, black glass, screen content (clipped to the exact display mask), cutout (notch or island), glass reflection.
 * Geometry comes from device-specs.ts (Apple's published size, resolution and ppi), not from a generic rounded rectangle.
 * Unofficial and not endorsed by Apple. Apple, iPhone and MacBook are trademarks of Apple Inc.
 */

export type ScreenImage = { src?: string; fit?: 'cover' | 'contain'; x?: number; y?: number; zoom?: number };
export type MotionOptions = { entrance?: boolean; float?: boolean; tilt?: boolean; duration?: number; easing?: 'ease-out' | 'ease-in-out' | 'linear' };

export type DeviceFrameProps = {
  device?: DeviceId;
  /** Index into the device's finishes, or a finish name. */
  finish?: number | string;
  /** Rendered width in CSS pixels. The height follows the device's real proportions. */
  width?: number;
  /** Your image for the screen. Without it the screen is switched off. */
  screen?: ScreenImage;
  /** When set, the image can be dragged inside the screen and this is called with the new position. */
  onScreenChange?: (next: ScreenImage) => void;
  /** Live content for the screen, laid out at the device's logical point size. Used when there is no image. */
  children?: ReactNode;
  /** iPhone Duo: image and content for the outer (cover) display. */
  outerScreen?: ScreenImage;
  outerChildren?: ReactNode;
  /** MacBook lid or Duo fold: 0 closed, 1 fully open. Changes animate. */
  open?: number;
  /** Seconds the open and close animation takes. */
  openDuration?: number;
  motion?: MotionOptions;
  /** Page colour behind the device. Leave empty for a transparent background. */
  background?: string;
  svgRef?: Ref<SVGSVGElement>;
  className?: string;
  style?: CSSProperties;
};

const f2 = (n: number) => Math.round(n * 100) / 100;
const OFF = '#08080a';

function pickFinish(finishes: Finish[], finish: number | string | undefined): Finish {
  if (typeof finish === 'string') return finishes.find((x) => x.name.toLowerCase() === finish.toLowerCase()) ?? finishes[0];
  return finishes[finish ?? 0] ?? finishes[0];
}

function useImageSize(src?: string) {
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  useEffect(() => {
    if (!src) { setSize(null); return; }
    let live = true;
    const img = new Image();
    img.onload = () => live && setSize({ w: img.naturalWidth, h: img.naturalHeight });
    img.src = src;
    return () => { live = false; };
  }, [src]);
  return size;
}

/** Where an image of size `img` lands inside a screen of sw x sh, for cover or contain, a focal position (0 to 100) and a zoom. */
function place(sw: number, sh: number, img: { w: number; h: number }, s: ScreenImage) {
  const base = (s.fit ?? 'cover') === 'cover' ? Math.max(sw / img.w, sh / img.h) : Math.min(sw / img.w, sh / img.h);
  const k = base * (s.zoom ?? 1);
  const w = img.w * k, h = img.h * k;
  return { x: (sw - w) * (s.x ?? 50) / 100, y: (sh - h) * (s.y ?? 50) / 100, w, h };
}

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const EASE = { 'ease-out': (t: number) => 1 - Math.pow(1 - t, 3), 'ease-in-out': (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2), linear: (t: number) => t };

/** Smoothly follows `target` over `seconds`. Skips straight there when the user prefers reduced motion. */
function useTween(target: number, seconds: number, easing: keyof typeof EASE = 'ease-in-out') {
  const [v, setV] = useState(target);
  const cur = useRef(target);
  useEffect(() => {
    const from = cur.current;
    if (from === target) return;
    if (reducedMotion() || seconds <= 0) { cur.current = target; setV(target); return; }
    const t0 = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / (seconds * 1000));
      const val = from + (target - from) * EASE[easing](p);
      cur.current = val; setV(val);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, seconds, easing]);
  return v;
}

/** The screen of an SVG device: image or live content, clipped to the display mask, with optional drag-to-position. */
function SvgScreen({ id, w, h, r, img, onChange, children }: { id: string; w: number; h: number; r: number; img?: ScreenImage; onChange?: (s: ScreenImage) => void; children?: ReactNode }) {
  const size = useImageSize(img?.src);
  const p = img?.src && size ? place(w, h, size, img) : null;
  const drag = useRef<{ cx: number; cy: number; x: number; y: number; k: number; ow: number; oh: number } | null>(null);
  const down = (e: ReactPointerEvent<SVGRectElement>) => {
    if (!p || !onChange || !img) return;
    const box = e.currentTarget.getBoundingClientRect();
    drag.current = { cx: e.clientX, cy: e.clientY, x: img.x ?? 50, y: img.y ?? 50, k: w / box.width, ow: w - p.w, oh: h - p.h };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: ReactPointerEvent<SVGRectElement>) => {
    const d = drag.current;
    if (!d || !onChange || !img) return;
    const clamp = (n: number) => Math.max(0, Math.min(100, n));
    onChange({ ...img, x: Math.abs(d.ow) < 1 ? 50 : clamp(d.x + ((e.clientX - d.cx) * d.k * 100) / d.ow), y: Math.abs(d.oh) < 1 ? 50 : clamp(d.y + ((e.clientY - d.cy) * d.k * 100) / d.oh) });
  };
  return (
    <g>
      <clipPath id={id}><rect width={w} height={h} rx={r} /></clipPath>
      <g clipPath={`url(#${id})`}>
        <rect width={w} height={h} fill={OFF} />
        {p && img?.src && <image href={img.src} x={f2(p.x)} y={f2(p.y)} width={f2(p.w)} height={f2(p.h)} preserveAspectRatio="none" />}
        {!p && children && <foreignObject width={w} height={h}><div style={{ width: w, height: h, overflow: 'hidden', background: '#fff' }}>{children}</div></foreignObject>}
      </g>
      {onChange && p && <rect width={w} height={h} rx={r} fill="transparent" style={{ cursor: 'grab', touchAction: 'none' }} onPointerDown={down} onPointerMove={move} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }} />}
    </g>
  );
}

const PAD = 22;

function PhoneSvg({ s, fin, onScreenChange, screen, children, svgRef, id, width }: { s: PhoneSpec; fin: Finish; screen?: ScreenImage; onScreenChange?: (n: ScreenImage) => void; children?: ReactNode; svgRef?: Ref<SVGSVGElement>; id: string; width?: number }) {
  const u = ptPerMm(s);
  const bw = s.mm.w * u, bh = s.mm.h * u;
  const sw = s.pt.w, sh = s.pt.h;
  const bx = (bw - sw) / 2, by = (bh - sh) / 2;
  const R = s.cornerPt + bx;               // outer body radius = display radius + bezel
  const rim = Math.min(0.8 * u, bx * 0.55); // the metal band you see around the glass
  const gx = rim, gy = rim, gw = bw - rim * 2, gh = bh - rim * 2;
  const cx = bw / 2;
  const side = (x: number, y: number, h: number, w = 3) => <rect x={x} y={y * bh} width={w} height={h * bh} rx={w / 2} fill={`url(#${id}-btn)`} />;
  const c = s.cutout;
  const nr = 18;
  return (
    <svg ref={svgRef} role="img" aria-label={s.label + ' mockup'} viewBox={`${-PAD} ${-PAD} ${f2(bw + PAD * 2)} ${f2(bh + PAD * 2)}`} width={width} style={{ display: 'block', width: width ?? '100%', height: 'auto', overflow: 'visible' }}>
      <defs>
        <linearGradient id={`${id}-body`} x1="0" x2="1" y1="0" y2="0"><stop offset="0" stopColor={fin.edge} /><stop offset=".07" stopColor={fin.frame} /><stop offset=".93" stopColor={fin.frame} /><stop offset="1" stopColor={fin.edge} /></linearGradient>
        <linearGradient id={`${id}-btn`} x1="0" x2="1"><stop offset="0" stopColor={fin.edge} /><stop offset="1" stopColor={fin.frame} /></linearGradient>
        <linearGradient id={`${id}-sheen`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".14" /><stop offset=".38" stopColor="#fff" stopOpacity="0" /><stop offset=".7" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#fff" stopOpacity=".05" /></linearGradient>
        <radialGradient id={`${id}-lens`}><stop offset="0" stopColor="#1b2a52" /><stop offset=".6" stopColor="#0c1224" /><stop offset="1" stopColor="#05060b" /></radialGradient>
        <filter id={`${id}-shadow`} x="-20%" y="-10%" width="140%" height="125%"><feDropShadow dx="0" dy="12" stdDeviation="12" floodColor="#000" floodOpacity=".3" /></filter>
        <clipPath id={`${id}-glass`}><rect x={gx} y={gy} width={gw} height={gh} rx={R - rim} /></clipPath>
      </defs>
      {side(-2.4, s.hw.mute === 'switch' ? 0.126 : 0.12, s.hw.mute === 'switch' ? 0.022 : 0.034)}
      {side(-2.4, 0.182, 0.062)}
      {side(-2.4, 0.262, 0.062)}
      {side(bw - 0.6, 0.222, 0.098)}
      {s.hw.cameraControl && <rect x={bw - 0.9} y={0.6 * bh} width="2.2" height={0.07 * bh} rx="1.1" fill="#0a0a0c" stroke={fin.edge} strokeWidth=".6" />}
      <g filter={`url(#${id}-shadow)`}>
        <rect width={f2(bw)} height={f2(bh)} rx={f2(R)} fill={`url(#${id}-body)`} />
      </g>
      <rect x=".7" y=".7" width={f2(bw - 1.4)} height={f2(bh - 1.4)} rx={f2(R - 0.7)} fill="none" stroke={fin.edge} strokeOpacity=".85" strokeWidth="1.3" />
      <rect x={f2(gx)} y={f2(gy)} width={f2(gw)} height={f2(gh)} rx={f2(R - rim)} fill="#050507" />
      <g transform={`translate(${f2(bx)} ${f2(by)})`}>
        <SvgScreen id={`${id}-screen`} w={sw} h={sh} r={s.cornerPt} img={screen} onChange={onScreenChange}>{children}</SvgScreen>
        {c.type === 'island' ? (
          <g pointerEvents="none">
            <rect x={f2(sw / 2 - c.w / 2)} y={c.top} width={c.w} height={c.h} rx={c.h / 2} fill="#000" />
            <circle cx={f2(sw / 2 + c.w * 0.3)} cy={c.top + c.h / 2} r={c.h * 0.22} fill={`url(#${id}-lens)`} />
            <circle cx={f2(sw / 2 + c.w * 0.3)} cy={c.top + c.h / 2} r={c.h * 0.22} fill="none" stroke="#1a1d29" strokeWidth=".8" />
          </g>
        ) : (
          <g pointerEvents="none">
            <path d={`M${f2(sw / 2 - c.w / 2)} 0 h${c.w} v${c.h - nr} a${nr} ${nr} 0 0 1 ${-nr} ${nr} h${-(c.w - nr * 2)} a${nr} ${nr} 0 0 1 ${-nr} ${-nr} z`} fill="#000" />
            <rect x={f2(sw / 2 - 26)} y="7" width="52" height="5.5" rx="2.75" fill="#15161b" />
            <circle cx={f2(sw / 2 + c.w * 0.3)} cy={c.h * 0.42} r="5" fill={`url(#${id}-lens)`} />
          </g>
        )}
      </g>
      <rect x={f2(gx)} y={f2(gy)} width={f2(gw)} height={f2(gh)} rx={f2(R - rim)} fill={`url(#${id}-sheen)`} pointerEvents="none" />
    </svg>
  );
}

const QUAD_RADIUS = 1.4;

/** Standard ANSI rows in key units; each row sums to 15. */
const KEY_ROWS: number[][] = [
  [1.5, ...Array(12).fill(1), 1.5],
  [...Array(13).fill(1), 2],
  [1.5, ...Array(12).fill(1), 1.5],
  [1.75, ...Array(11).fill(1), 2.25],
  [2.25, ...Array(10).fill(1), 2.75],
  [1, 1, 1, 1.25, 5, 1.25, 1, 1.17, 1.17, 1.17],
];
const ROW_H = [0.62, 1, 1, 1, 1, 1];

function LaptopSvg({ s, fin, screen, onScreenChange, children, svgRef, id, width, o }: { s: LaptopSpec; fin: Finish; screen?: ScreenImage; onScreenChange?: (n: ScreenImage) => void; children?: ReactNode; svgRef?: Ref<SVGSVGElement>; id: string; width?: number; o: number }) {
  const u = ptPerMm(s);
  const lw = s.mm.w * u;
  const sx = (lw - s.pt.w) / 2, top = s.bezelMm.top * u, chin = s.bezelMm.chin * u;
  const lh = top + s.pt.h + chin;
  const Dh = s.mm.d * u * 0.24;                  // the deck, foreshortened because we look at the laptop from slightly above
  const lip = s.mm.h * u * 0.8;
  const ox = lw * 0.02;
  const W = lw + ox * 2;
  const theta = Math.min(1, Math.max(0, o)) * (108 * Math.PI) / 180;
  const fz = Math.max(0.001, Math.sin(theta));  // lid height as seen from the front
  const keysOn = Math.min(1, Math.max(0, (o - 0.25) / 0.45));
  const P = (a: number, b: number): [number, number] => [ox * (1 - b) + a * (lw + 2 * ox * b), lh + 4 + b * Dh];
  const quad = (a0: number, a1: number, b0: number, b1: number, inset = 0) => {
    const w = (a1 - a0), hh = (b1 - b0);
    const A = P(a0 + w * inset, b0 + hh * inset * 1.5), B = P(a1 - w * inset, b0 + hh * inset * 1.5), C = P(a1 - w * inset, b1 - hh * inset * 1.5), D = P(a0 + w * inset, b1 - hh * inset * 1.5);
    return `M${f2(A[0])} ${f2(A[1])}L${f2(B[0])} ${f2(B[1])}L${f2(C[0])} ${f2(C[1])}L${f2(D[0])} ${f2(D[1])}Z`;
  };
  const kL = 0.075, kR = 0.925, kT = 0.07, kB = 0.62;
  const unit = (kR - kL) / 15;
  const rowTotal = ROW_H.reduce((a, b) => a + b, 0);
  let by = kT;
  const keys: string[] = [];
  ROW_H.forEach((rh, ri) => {
    const h1 = ((kB - kT) * rh) / rowTotal;
    let ax = kL;
    KEY_ROWS[ri].forEach((kw) => {
      keys.push(quad(ax, ax + kw * unit, by, by + h1, 0.07));
      ax += kw * unit;
    });
    by += h1;
  });
  const total = lh + 4 + Dh + lip;
  const nW = s.pt.w * 0.118, nH = s.pt.h * 0.034;
  const lidR = 3.8 * u;
  return (
    <svg ref={svgRef} role="img" aria-label={s.label + ' mockup'} viewBox={`${-PAD} ${-PAD} ${f2(W + PAD * 2)} ${f2(total + PAD * 2)}`} width={width} style={{ display: 'block', width: width ?? '100%', height: 'auto', overflow: 'visible' }}>
      <defs>
        <linearGradient id={`${id}-deck`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={fin.frame} /><stop offset="1" stopColor={fin.edge} /></linearGradient>
        <linearGradient id={`${id}-lip`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={fin.edge} /><stop offset=".5" stopColor={fin.frame} /><stop offset="1" stopColor={fin.frame} stopOpacity=".78" /></linearGradient>
        <linearGradient id={`${id}-lid`} x1="0" x2="1"><stop offset="0" stopColor={fin.edge} /><stop offset=".04" stopColor={fin.frame} /><stop offset=".96" stopColor={fin.frame} /><stop offset="1" stopColor={fin.edge} /></linearGradient>
        <linearGradient id={`${id}-sheen`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".12" /><stop offset=".4" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#fff" stopOpacity=".04" /></linearGradient>
        <linearGradient id={`${id}-hinge`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0b0b0d" /><stop offset="1" stopColor="#2a2b2e" /></linearGradient>
        <filter id={`${id}-shadow`} x="-10%" y="-10%" width="120%" height="140%"><feDropShadow dx="0" dy="16" stdDeviation="14" floodColor="#000" floodOpacity=".28" /></filter>
        <radialGradient id={`${id}-lens`}><stop offset="0" stopColor="#1b2a52" /><stop offset="1" stopColor="#05060b" /></radialGradient>
      </defs>
      <g filter={`url(#${id}-shadow)`}>
        <path d={`M${f2(ox * 0.2)} ${f2(lh + 4)} L${f2(W - ox * 0.2)} ${f2(lh + 4)} L${f2(W)} ${f2(lh + 4 + Dh)} L${f2(0)} ${f2(lh + 4 + Dh)} Z`} fill={`url(#${id}-deck)`} />
        <path d={`M0 ${f2(lh + 4 + Dh)} L${f2(W)} ${f2(lh + 4 + Dh)} L${f2(W - 3)} ${f2(lh + 4 + Dh + lip - 2)} Q${f2(W - 6)} ${f2(lh + 4 + Dh + lip)} ${f2(W - 22)} ${f2(lh + 4 + Dh + lip)} L22 ${f2(lh + 4 + Dh + lip)} Q6 ${f2(lh + 4 + Dh + lip)} 3 ${f2(lh + 4 + Dh + lip - 2)} Z`} fill={`url(#${id}-lip)`} />
        <path d={`M${f2(W / 2 - 52)} ${f2(lh + 4 + Dh)} Q${f2(W / 2)} ${f2(lh + 4 + Dh + 12)} ${f2(W / 2 + 52)} ${f2(lh + 4 + Dh)} Z`} fill="#000" opacity=".28" />
      </g>
      <g opacity={keysOn}>
        <path d={quad(kL - 0.012, kR + 0.012, kT - 0.025, kB + 0.025)} fill="#0c0c0e" opacity=".55" />
        {keys.map((d, i) => <path key={i} d={d} fill="#111113" stroke="#26272b" strokeWidth=".5" strokeLinejoin="round" />)}
        <path d={quad(0.3, 0.7, 0.7, 0.96)} fill={fin.frame} stroke={fin.edge} strokeWidth="1.1" strokeLinejoin="round" />
        {s.speakerGrilles && [0, 1].map((side) => Array.from({ length: 7 }, (_, i) => {
          const a = side ? 0.945 + i * 0.006 : 0.024 + i * 0.006;
          const A = P(a, 0.05), B = P(a, 0.6);
          return <line key={side + '-' + i} x1={f2(A[0])} y1={f2(A[1])} x2={f2(B[0])} y2={f2(B[1])} stroke="#0b0b0d" strokeWidth="1.6" strokeDasharray="1.8 3.4" strokeLinecap="round" opacity=".7" />;
        }))}
      </g>
      <rect x={f2(ox + lw * 0.018)} y={f2(lh - 3)} width={f2(lw * 0.964)} height="9" rx="4" fill={`url(#${id}-hinge)`} />
      <g transform={`translate(${f2(ox)} ${f2(lh)}) scale(1 ${f2(fz)}) translate(0 ${f2(-lh)})`}>
        <path d={`M0 ${f2(lh)} V${f2(lidR)} Q0 0 ${f2(lidR)} 0 H${f2(lw - lidR)} Q${f2(lw)} 0 ${f2(lw)} ${f2(lidR)} V${f2(lh)} Z`} fill={`url(#${id}-lid)`} />
        <path d={`M${f2(lw * 0.0035)} ${f2(lh)} V${f2(lidR)} Q${f2(lw * 0.0035)} ${f2(lw * 0.0035)} ${f2(lidR)} ${f2(lw * 0.0035)} H${f2(lw - lidR)} Q${f2(lw * 0.9965)} ${f2(lw * 0.0035)} ${f2(lw * 0.9965)} ${f2(lidR)} V${f2(lh)} Z`} fill="#050507" />
        <g transform={`translate(${f2(sx)} ${f2(top)})`}>
          <SvgScreen id={`${id}-screen`} w={s.pt.w} h={s.pt.h} r={1.6 * u} img={screen} onChange={onScreenChange}>{children}</SvgScreen>
          <g pointerEvents="none">
            <path d={`M${f2(s.pt.w / 2 - nW / 2)} 0 h${f2(nW)} v${f2(nH - 11)} a11 11 0 0 1 -11 11 h${f2(-(nW - 22))} a11 11 0 0 1 -11 -11 z`} fill="#050507" />
            <circle cx={f2(s.pt.w / 2)} cy={f2(nH * 0.42)} r="5.5" fill={`url(#${id}-lens)`} />
          </g>
          <rect width={s.pt.w} height={s.pt.h} rx={1.6 * u} fill={`url(#${id}-sheen)`} pointerEvents="none" />
        </g>
      </g>
    </svg>
  );
}

/** iPhone Duo: a book-style foldable. Real folding geometry: the right half swings about the hinge barrel, its back is the outer display. */
function DuoStage({ s, fin, screen, outerScreen, children, outerChildren, width, o, onScreenChange }: { s: DuoSpec; fin: Finish; screen?: ScreenImage; outerScreen?: ScreenImage; children?: ReactNode; outerChildren?: ReactNode; width?: number; o: number; onScreenChange?: (n: ScreenImage) => void }) {
  const r = 6;                                   // stage units per millimetre
  const H = s.open.h * r;
  const barrel = 3.6 * r;
  const half = (s.open.w * r - barrel) / 2;
  const innerW = (s.inner.pxW / s.inner.ppi) * 25.4 * r, innerH = (s.inner.pxH / s.inner.ppi) * 25.4 * r;
  const outerW = (s.outer.pxW / s.outer.ppi) * 25.4 * r, outerH = (s.outer.pxH / s.outer.ppi) * 25.4 * r;
  const bz = ((s.open.w * r - innerW) / 2), bzY = (H - innerH) / 2;
  const natW = s.open.w * r, natH = H;
  const w = width ?? natW;
  const k = w / natW;
  const ang = (1 - Math.min(1, Math.max(0, o))) * 180;
  const shift = ((s.open.w - s.closed.w) / 2) * r * (ang / 180);
  const R = s.cornerPt;
  const body: CSSProperties = { position: 'absolute', top: 0, height: H, background: `linear-gradient(90deg, ${fin.edge}, ${fin.frame} 6%, ${fin.frame} 94%, ${fin.edge})`, boxShadow: `inset 0 0 0 1.5px ${fin.edge}, inset 0 0 0 5px #050507`, backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' };
  const Content = ({ ptW, ptH, pxW, pxH, img, node, wr, hr, left, top, radius, onChange }: { ptW: number; ptH: number; pxW: number; pxH: number; img?: ScreenImage; node?: ReactNode; wr: number; hr: number; left: number; top: number; radius: string; onChange?: (n: ScreenImage) => void }) => {
    const size = useImageSize(img?.src);
    const p = img?.src && size ? place(ptW, ptH, size, img) : null;
    void pxW; void pxH;
    return (
      <div style={{ position: 'absolute', left, top, width: wr, height: hr, overflow: 'hidden', borderRadius: radius, background: OFF }}>
        <div style={{ width: ptW, height: ptH, transform: `scale(${wr / ptW}, ${hr / ptH})`, transformOrigin: '0 0', position: 'relative' }}>
          {p && img?.src ? <img src={img.src} alt="" draggable={false} style={{ position: 'absolute', left: p.x, top: p.y, width: p.w, height: p.h, maxWidth: 'none', userSelect: 'none' }} /> : node ? <div style={{ width: ptW, height: ptH, background: '#fff', overflow: 'hidden' }}>{node}</div> : null}
        </div>
        {onChange && <span style={{ position: 'absolute', inset: 0 }} />}
      </div>
    );
  };
  const innerProps = { ptW: s.inner.ptW, ptH: s.inner.ptH, pxW: s.inner.pxW, pxH: s.inner.pxH, wr: innerW, hr: innerH, img: screen, node: children };
  return (
    <div style={{ width: w, height: natH * k, position: 'relative' }}>
      <div role="img" aria-label={s.label + ' mockup'} style={{ position: 'absolute', left: 0, top: 0, width: natW, height: natH, transform: `scale(${k})`, transformOrigin: '0 0', perspective: 2600, perspectiveOrigin: '50% 50%' }}>
        <div style={{ position: 'absolute', inset: 0, transformStyle: 'preserve-3d', transform: `translateX(${f2(shift)}px)`, filter: 'drop-shadow(0 22px 26px rgba(0,0,0,.32))' }}>
          <div style={{ ...body, left: 0, width: half, borderRadius: `${R}px 3px 3px ${R}px`, overflow: 'hidden' }}>
            <Content {...innerProps} left={bz} top={bzY} radius={`${R - 14}px 0 0 ${R - 14}px`} />
          </div>
          <div style={{ position: 'absolute', left: half, top: 0, width: barrel, height: H, background: `linear-gradient(90deg, #0b0b0d, ${fin.frame} 40%, ${fin.edge} 55%, #0b0b0d)`, boxShadow: 'inset 0 0 6px rgba(0,0,0,.6)', zIndex: 4 }} />
          <div style={{ position: 'absolute', left: half + barrel, top: 0, width: half, height: H, transformStyle: 'preserve-3d', transformOrigin: `${-barrel / 2}px 50%`, transform: `rotateY(${-ang}deg) translateZ(${f2((s.open.d * r) * (ang / 180))}px)` }}>
            <div style={{ ...body, left: 0, width: half, borderRadius: `3px ${R}px ${R}px 3px`, overflow: 'hidden' }}>
              <Content {...innerProps} left={bz - (half + barrel)} top={bzY} radius={`0 ${R - 14}px ${R - 14}px 0`} />
            </div>
            <div style={{ ...body, left: 0, width: half, borderRadius: `${R}px 3px 3px ${R}px`, overflow: 'hidden', transform: 'rotateY(180deg)' }}>
              <Content ptW={s.outer.ptW} ptH={s.outer.ptH} pxW={s.outer.pxW} pxH={s.outer.pxH} wr={outerW} hr={outerH} img={outerScreen} node={outerChildren} left={3.3 * r} top={(H - outerH) / 2} radius={`${R - 14}px`} />
              <span style={{ position: 'absolute', left: 3.3 * r + outerW / 2 - 40, top: (H - outerH) / 2 + 12, width: 80, height: 18, borderRadius: 10, background: '#000' }} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

const CSS = `
@keyframes nxd-in{from{opacity:0;transform:translateY(28px) scale(.94)}to{opacity:1;transform:none}}
@keyframes nxd-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-10px)}}
@media (prefers-reduced-motion: reduce){.nxd-m{animation:none!important;transition:none!important}}`;

function Shell({ motion, background, className, style, children }: { motion?: MotionOptions; background?: string; className?: string; style?: CSSProperties; children: ReactNode }) {
  const ease = motion?.easing ?? 'ease-out';
  const d = motion?.duration ?? 0.8;
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  return (
    <div className={className} style={{ background: background || 'transparent', ...style }}>
      <style>{CSS}</style>
      <div className="nxd-m" style={{ animation: motion?.entrance ? `nxd-in ${d}s ${ease} both` : undefined }}>
        <div className="nxd-m" style={{ animation: motion?.float ? `nxd-float ${d * 5}s ease-in-out infinite` : undefined }}>
          <div className="nxd-m"
            onPointerMove={motion?.tilt ? (e) => { const b = e.currentTarget.getBoundingClientRect(); setTilt({ x: ((e.clientX - b.left) / b.width - 0.5) * 2, y: ((e.clientY - b.top) / b.height - 0.5) * 2 }); } : undefined}
            onPointerLeave={motion?.tilt ? () => setTilt({ x: 0, y: 0 }) : undefined}
            style={{ transform: motion?.tilt ? `perspective(1400px) rotateX(${-tilt.y * 6}deg) rotateY(${tilt.x * 8}deg)` : undefined, transition: `transform ${Math.min(d, 0.6)}s ${ease}` }}>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

export function DeviceFrame({ device = 'iphone-17-pro', finish, width, screen, onScreenChange, children, outerScreen, outerChildren, open = 1, openDuration = 0.9, motion, background, svgRef, className, style }: DeviceFrameProps) {
  const spec = DEVICES[device];
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const fin = pickFinish(spec.finishes, finish);
  const o = useTween(open, openDuration, motion?.easing === 'linear' ? 'linear' : 'ease-in-out');
  return (
    <Shell motion={motion} background={background} className={className} style={{ width, ...style }}>
      {spec.kind === 'phone' && <PhoneSvg s={spec} fin={fin} screen={screen} onScreenChange={onScreenChange} svgRef={svgRef} id={id} width={width}>{children}</PhoneSvg>}
      {spec.kind === 'laptop' && <LaptopSvg s={spec} fin={fin} screen={screen} onScreenChange={onScreenChange} svgRef={svgRef} id={id} width={width} o={o}>{children}</LaptopSvg>}
      {spec.kind === 'duo' && <DuoStage s={spec} fin={fin} screen={screen} outerScreen={outerScreen} outerChildren={outerChildren} width={width} o={o} onScreenChange={onScreenChange}>{children}</DuoStage>}
    </Shell>
  );
}

/**
 * Renders an SVG device (iPhone or MacBook) to a PNG. Uses your own image data, so uploads must be data URLs (the studio does this).
 * `scale` multiplies the SVG's natural size; leave `background` out for a transparent PNG. The Duo is built from CSS 3D and is not exported.
 */
export async function exportDevicePng(svg: SVGSVGElement, opts: { scale?: number; background?: string } = {}): Promise<Blob> {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.querySelectorAll('foreignObject').forEach((n) => n.remove());
  const vb = svg.viewBox.baseVal;
  const scale = opts.scale ?? 2;
  const w = Math.round(vb.width * scale), h = Math.round(vb.height * scale);
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('width', String(w));
  clone.setAttribute('height', String(h));
  clone.removeAttribute('style');
  if (opts.background) {
    const bg = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    bg.setAttribute('x', String(vb.x)); bg.setAttribute('y', String(vb.y)); bg.setAttribute('width', String(vb.width)); bg.setAttribute('height', String(vb.height)); bg.setAttribute('fill', opts.background);
    clone.insertBefore(bg, clone.firstChild);
  }
  const xml = new XMLSerializer().serializeToString(clone);
  const img = new Image();
  img.decoding = 'async';
  await new Promise<void>((res, rej) => { img.onload = () => res(); img.onerror = () => rej(new Error('Could not render the device to an image')); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml); });
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  canvas.getContext('2d')!.drawImage(img, 0, 0, w, h);
  return new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error('PNG export failed'))), 'image/png'));
}
