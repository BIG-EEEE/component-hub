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
    l = Math.min(l, (rc.left - cr.left) / k); t = Math.min(t, (rc.top - cr.top) / k);
    r = Math.max(r, (rc.right - cr.left) / k); b = Math.max(b, (rc.bottom - cr.top) / k);
  });
  if (!isFinite(l)) return null;
  return { l, t, r, b };
}

/** Mounts a ported component only when it scrolls into view, so a grid of live demos stays light. */
export function Preview({ slug, className = '', fit = false }: { slug: string; className?: string; fit?: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [f, setF] = useState<Fit>({ k: 0.7, tx: 0, ty: 0 });

  useEffect(() => {
    const el = host.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }, { rootMargin: '200px' });
    io.observe(el); return () => io.disconnect();
  }, []);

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
    const stage = host.current, cv = canvas.current;
    if (!stage || !cv) return;
    let current = 0.7;
    const run = () => {
      const sr = stage.getBoundingClientRect();
      const box = measure(cv, current);
      if (!box || sr.width < 20) return;
      const bw = Math.max(box.r - box.l, 24), bh = Math.max(box.b - box.t, 24);
      const k = Math.min(MAX, Math.max(MIN, Math.min((sr.width - PAD * 2) / bw, (sr.height - PAD * 2) / bh)));
      const ox = (box.l + box.r) / 2 - CANVAS_W / 2, oy = (box.t + box.b) / 2 - CANVAS_H / 2;
      const next = { k, tx: -k * ox, ty: -k * oy };
      if (Math.abs(next.k - current) / current > 0.04 || Math.abs(next.tx) > 1 || Math.abs(next.ty) > 1) { current = k; setF(next); }
    };
    const ids = [window.setTimeout(run, 900), window.setTimeout(run, 3200)];
    const ro = new ResizeObserver(() => run());
    ro.observe(stage);
    return () => { ids.forEach(clearTimeout); ro.disconnect(); };
  }, [fit, seen, slug]);

  const demo = seen && Cmp ? <Cmp component={meta} isHovered={hovered} isInViewport /> : <Skeleton />;

  if (!fit) {
    return (
      <div ref={host} className={'relative size-full ' + className} onPointerEnter={() => setHovered(true)} onPointerLeave={() => setHovered(false)}>
        {demo}
      </div>
    );
  }
  return (
    <div ref={host} className={'absolute inset-0 overflow-hidden ' + className} onPointerEnter={() => setHovered(true)} onPointerLeave={() => setHovered(false)}>
      <div
        ref={canvas}
        className="absolute left-1/2 top-1/2 grid place-items-center"
        style={{
          width: CANVAS_W, height: CANVAS_H, marginLeft: -CANVAS_W / 2, marginTop: -CANVAS_H / 2,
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
