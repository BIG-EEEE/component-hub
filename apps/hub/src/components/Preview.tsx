'use client';
import dynamic from 'next/dynamic';
import { Suspense, useEffect, useMemo, useRef, useState, type ComponentType } from 'react';
import { previews } from '@hub/registry/previews';
import { demos } from '@hub/registry/demos';
import { bySlug } from '@hub/registry';

// Components are shown at their real size, exactly as they are on their own site: no scaling, no measuring, no re-centring.
// Scaling a demo breaks everything that measures itself (animated beams, orbits, anything with getBoundingClientRect).
// Full-page sections cannot fit a card at real size, so those render in a frame as wide as the card and respond like they would on a phone.
const FRAMED_IN_CARD = new Set(['face-morph-hero', 'ink-orbit-pricing', 'product-rail-gallery', 'scroll-globe', 'scroll-pinned-notes']);
/** Magic UI's own demos for these use shadcn's button, card, input and tooltip. */
const SHADCN_DEMOS = new Set(['border-beam', 'dock', 'magic-card', 'shine-border']);

/** Mounts a ported component only when it scrolls into view, so a grid of live demos stays light. */
export function Preview({ slug, className = '', fit = false, hovered, autoplay = false, detail = false, priority = false }: { slug: string; className?: string; fit?: boolean; hovered?: boolean; autoplay?: boolean; detail?: boolean; priority?: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  // `priority` (the first cards on the home page) renders the demo on the server too, so its content is in the HTML at first paint
  // instead of waiting for JavaScript to download, hydrate and then lazy-load it. Everything else stays lazy.
  const [seen, setSeen] = useState(priority);
  const [hoverSelf, setHoverSelf] = useState(false);
  const [visible, setVisible] = useState(false);
  const [auto, setAuto] = useState(false);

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

  // Hover on a phone: a tap turns it on and it stays on until the next tap elsewhere, like the sticky hover on iOS.
  // (pointerleave fires the moment a finger lifts, which made demos close again unless you held your finger down.)
  useEffect(() => {
    if (!hoverSelf) return;
    const away = (e: PointerEvent) => { if (e.pointerType !== 'mouse' && !host.current?.contains(e.target as Node)) setHoverSelf(false); };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [hoverSelf]);

  /** easyui demos receive their catalog entry as a prop; some read its id. */
  const meta = useMemo(() => {
    const c = bySlug(slug);
    return { id: slug, name: c?.title ?? slug, tagline: c?.description ?? '', description: c?.description ?? '', category: 'Motion', badges: [] as string[], cliCommand: '', createdAt: '' };
  }, [slug]);

  const Cmp = useMemo<ComponentType<any> | null>(() => {
    // A component's page shows the same demo its own site shows there; cards show the small one.
    const load = (detail && demos[slug]) || previews[slug]; if (!load) return null;
    return dynamic(load, { ssr: priority, loading: () => <Skeleton /> });
  }, [slug, detail, priority]);

  // A card shows a component at its real size. Only when the component is bigger than the card is it scaled down to fit, never up,
  // and the amount comes from the component's own layout size (offset/scroll), not from measuring its children.
  const inner = useRef<HTMLDivElement>(null);
  const [k, setK] = useState(1);
  // text-reveal is driven by the page's scroll and is taller than any card, so it fills and crops like a background.
  const fills = bySlug(slug)?.category === 'Backgrounds' || slug === 'animated-beam' || slug === 'text-reveal';
  useEffect(() => {
    if (!fit || !seen || FRAMED_IN_CARD.has(slug)) return;
    const stage = host.current;
    const run = () => {
      const root = inner.current?.firstElementChild as HTMLElement | null;
      if (!stage || !root) return;
      // The component's own box, not what spills out of it: a clipped background with oversized text is still as wide as its box.
      const w = root.offsetWidth, h = root.offsetHeight;
      if (w < 8 || h < 8) return;
      // A component is shown whole: if it is bigger than the card it is scaled down to fit, never up, never below 0.4.
      // Backgrounds fill the card and are cropped, as they are on their own site, and the beam draws from measured positions, so those never scale.
      const sw = stage.clientWidth, sh = stage.clientHeight;
      const fitW = w <= sw + 2 ? 1 : (sw - 8) / w, fitH = h <= sh + 2 ? 1 : (sh - 8) / h;
      const next = fills ? 1 : Math.min(1, Math.max(0.3, Math.min(fitW, fitH)));
      setK((prev) => (Math.abs(prev - next) > 0.02 ? next : prev));
    };
    // Measure after mount and again as the component settles; many animate in or load their content late.
    // The component's own box is watched too (offset sizes ignore the scale we apply, so there is no feedback loop).
    const ro = new ResizeObserver(run);
    if (stage) ro.observe(stage);
    // The first child is a placeholder until the demo loads, so keep looking for the real root, and keep watching it.
    let watched: Element | null = null, ticks = 0;
    const watch = window.setInterval(() => {
      const root = inner.current?.firstElementChild ?? null;
      if (root && root !== watched) { if (watched) ro.unobserve(watched); ro.observe(root); watched = root; }
      run();
      if (++ticks > 20) window.clearInterval(watch);
    }, 600);
    return () => { window.clearInterval(watch); ro.disconnect(); };
  }, [fit, seen, slug, fills]);

  if (SHADCN_DEMOS.has(slug)) className += ' shadcn-scope';
  const handlers = {
    onPointerEnter: (e: React.PointerEvent) => { if (e.pointerType === 'mouse') setHoverSelf(true); },
    onPointerLeave: (e: React.PointerEvent) => { if (e.pointerType === 'mouse') setHoverSelf(false); },
    onPointerDown: (e: React.PointerEvent) => { if (e.pointerType !== 'mouse') setHoverSelf(true); },
  };

  // Full-page auth screens are drawn at a desktop size in a frame and scaled down to the card, so the card shows the real split layout.
  if (fit && slug.startsWith('auth-')) {
    return (
      <div ref={host} className={'absolute inset-0 overflow-hidden ' + className}>
        {seen && <ScaledFrame slug={slug} title={meta.name + ' preview'} />}
      </div>
    );
  }

  if (fit && FRAMED_IN_CARD.has(slug)) {
    return (
      <div ref={host} className={'absolute inset-0 overflow-hidden ' + className}>
        {seen && <iframe title={meta.name + ' preview'} src={'/preview/' + slug} loading="lazy" tabIndex={-1} aria-hidden className="pointer-events-none size-full border-0" />}
      </div>
    );
  }

  const demo = seen && Cmp
    ? <Suspense fallback={<Skeleton />}><Cmp component={meta} demoKey={0} inlineDemos={{}} isHovered={(hovered ?? hoverSelf) || auto} isInViewport /></Suspense>
    : <Skeleton />;

  if (!fit) {
    return (
      <div ref={host} className={'relative flex size-full min-w-0 items-center justify-center [&>*]:min-w-0 ' + className} {...handlers}>
        {demo}
      </div>
    );
  }
  return (
    <div ref={host} className={'absolute inset-0 overflow-hidden ' + className} {...handlers}>
      <div ref={inner} className="relative flex size-full min-w-0 items-center justify-center [&>*]:min-w-0" style={k < 1 ? { transform: `scale(${k})` } : undefined}>{demo}</div>
    </div>
  );
}

/** A 1280x800 page in an iframe, scaled to the width of its card. */
function ScaledFrame({ slug, title }: { slug: string; title: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [s, setS] = useState(0.3);
  const [h, setH] = useState(800);
  useEffect(() => {
    const el = box.current; if (!el) return;
    const run = () => { const k = el.clientWidth / 1280; setS(k); setH(Math.max(400, el.clientHeight / k)); };
    run();
    const ro = new ResizeObserver(run); ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={box} className="absolute inset-0 overflow-hidden">
      <iframe title={title} src={'/preview/' + slug} loading="lazy" tabIndex={-1} aria-hidden className="pointer-events-none absolute left-0 top-0 border-0" style={{ width: 1280, height: h, transform: `scale(${s})`, transformOrigin: '0 0' }} />
    </div>
  );
}

function Skeleton() {
  return <div className="absolute inset-0 grid place-items-center"><div className="h-10 w-28 animate-pulse rounded-xl bg-surface-hover" /></div>;
}
