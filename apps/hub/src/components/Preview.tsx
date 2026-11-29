'use client';
import dynamic from 'next/dynamic';
import { useEffect, useMemo, useRef, useState, type ComponentType } from 'react';
import { previews } from '@hub/registry/previews';
import { bySlug } from '@hub/registry';

// Demos were written for frames of different sizes. In `fit` mode each one is laid out on a fixed virtual canvas,
// then measured and scaled to fill the stage and centred, so nothing clips and nothing is left tiny.
const CANVAS_W = 560;
const CANVAS_H = 360;
const PAD = 22;
const MIN = 0.3;
const MAX = 1.2;

type Fit = { k: number; tx: number; ty: number };

// Demos made of very wide, spinning or full-bleed pieces cannot be measured sensibly. They get a fixed, centred scale.
/** Full-page heroes are laid out on a bigger virtual canvas so the whole page shows in the card. */
const BIG: Record<string, [number, number]> = { 'face-morph-hero': [1280, 800], 'ink-orbit-pricing': [1200, 760] };
const FIXED: Record<string, number> = { marquee: 0.55, 'border-beam': 0.95, 'animated-gradient-text': 0.85, meteors: 0.6, 'avatar-circles': 1, 'spinning-text': 0.8, globe: 0.55, 'product-rail-gallery': 0.4, 'face-morph-hero': 0.17, 'ink-orbit-pricing': 0.24 };

/** Union of what is actually drawn inside the canvas, in unscaled canvas units. Fixed overlays and invisible nodes are ignored. */
function measure(canvas: HTMLElement, k: number) {
  const cr = canvas.getBoundingClientRect();
  let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity;
  canvas.querySelectorAll<HTMLElement>('*').forEach((el) => {
    const cs = getComputedStyle(el);
    if (cs.position === 'fixed' || cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) < 0.05) return;
    const rc = el.getBoundingClientRect();
    if (rc.width < 2 || rc.height < 2) return;
    // an element that merely fills the canvas is a container, not content
    if (rc.width >= cr.width - 2 && rc.height >= cr.height - 2) return;
    const L = Math.max(rc.left, cr.left), T = Math.max(rc.top, cr.top), R = Math.min(rc.right, cr.right), B = Math.min(rc.bottom, cr.bottom);
    if (R - L < 2 || B - T < 2) return;
    l = Math.min(l, (L - cr.left) / k); t = Math.min(t, (T - cr.top) / k);
    r = Math.max(r, (R - cr.left) / k); b = Math.max(b, (B - cr.top) / k);
  });
  if (!isFinite(l)) return null;
  return { l, t, r, b };
}

/** Mounts a ported component only when it scrolls into view, so a grid of live demos stays light. */
export function Preview({ slug, className = '', fit = false, hovered, autoplay = false }: { slug: string; className?: string; fit?: boolean; hovered?: boolean; autoplay?: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  const [hoverSelf, setHoverSelf] = useState(false);
  const [cw, ch] = BIG[slug] ?? [CANVAS_W, CANVAS_H];
  const [visible, setVisible] = useState(false);
  const [auto, setAuto] = useState(false);
  const [f, setF] = useState<Fit>({ k: 0.7, tx: 0, ty: 0 });

  useEffect(() => {
    const el = host.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) setSeen(true); setVisible(e.isIntersecting); }, { rootMargin: '120px' });
    io.observe(el); return () => io.disconnect();
  }, []);

  // Many demos only move on hover. While the card is on screen and nobody is touching it, play that motion by itself.
  useEffect(() => {
    if (!autoplay || !visible || !seen) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let t: ReturnType<typeof setTimeout>;
    const on = () => { setAuto(true); t = setTimeout(off, 2600); };
    const off = () => { setAuto(false); t = setTimeout(on, 2400); };
    t = setTimeout(on, 900 + Math.random() * 1800);
    return () => { clearTimeout(t); setAuto(false); };
  }, [autoplay, visible, seen]);

  /** easyui demos receive their catalog entry as a prop; some read its id. */
  const meta = useMemo(() => {
    const c = bySlug(slug);
    return { id: slug, name: c?.title ?? slug, tagline: c?.description ?? '', description: c?.description ?? '', category: 'Motion', badges: [] as string[], cliCommand: '', createdAt: '' };
  }, [slug]);

  const Cmp = useMemo<ComponentType<any> | null>(() => {
    const load = previews[slug]; if (!load) return null;
    return dynamic(load, { ssr: false, loading: () => <Skeleton /> });
  }, [slug]);

  // measure after the demo has mounted and settled, then once more after its intro motion
  useEffect(() => {
    if (!fit || !seen) return;
    if (FIXED[slug]) { setF({ k: FIXED[slug], tx: 0, ty: 0 }); return; }
    const stage = host.current, cv = canvas.current;
    if (!stage || !cv) return;
    let current = 0.7;
    const run = () => {
      const sr = stage.getBoundingClientRect();
      const box = measure(cv, current);
      if (!box || sr.width < 20) return;
      const bw = Math.max(box.r - box.l, 24), bh = Math.max(box.b - box.t, 24);
      const k = Math.min(MAX, Math.max(MIN, Math.min((sr.width - PAD * 2) / bw, (sr.height - PAD * 2) / bh)));
      const ox = (box.l + box.r) / 2 - cw / 2, oy = (box.t + box.b) / 2 - ch / 2;
      const next = { k, tx: -k * ox, ty: -k * oy };
      if (Math.abs(next.k - current) / current > 0.04 || Math.abs(next.tx) > 1 || Math.abs(next.ty) > 1) { current = k; setF(next); }
    };
    const ids = [window.setTimeout(run, 900), window.setTimeout(run, 3200)];
    const ro = new ResizeObserver(() => run());
    ro.observe(stage);
    return () => { ids.forEach(clearTimeout); ro.disconnect(); };
  }, [fit, seen, slug]);

  const demo = seen && Cmp ? <Cmp component={meta} isHovered={(hovered ?? hoverSelf) || auto} isInViewport /> : <Skeleton />;

  if (!fit) {
    return (
      <div ref={host} className={'relative size-full ' + className} onPointerEnter={() => setHoverSelf(true)} onPointerLeave={() => setHoverSelf(false)}>
        {demo}
      </div>
    );
  }
  return (
    <div ref={host} className={'absolute inset-0 overflow-hidden ' + className} onPointerEnter={() => setHoverSelf(true)} onPointerLeave={() => setHoverSelf(false)}>
      <div
        ref={canvas}
        className="absolute left-1/2 top-1/2 grid place-items-center"
        style={{
          width: cw, height: ch, marginLeft: -cw / 2, marginTop: -ch / 2,
          transform: `translate(${f.tx}px, ${f.ty}px) scale(${f.k})`, transformOrigin: 'center',
          transition: 'transform 260ms cubic-bezier(0.23, 1, 0.32, 1)',
        }}
      >
        <div className="relative grid size-full place-items-center">{demo}</div>
      </div>
    </div>
  );
}

function Skeleton() {
  return <div className="absolute inset-0 grid place-items-center"><div className="h-10 w-28 animate-pulse rounded-xl bg-surface-hover" /></div>;
}
