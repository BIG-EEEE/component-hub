'use client';
import dynamic from 'next/dynamic';
import { useEffect, useMemo, useRef, useState, type ComponentType } from 'react';
import { previews } from '@hub/registry/previews';
import { bySlug } from '@hub/registry';

// Components are shown at their real size, exactly as they are on their own site: no scaling, no measuring, no re-centring.
// Scaling a demo breaks everything that measures itself (animated beams, orbits, anything with getBoundingClientRect).
// Full-page sections cannot fit a card at real size, so those render in a frame as wide as the card and respond like they would on a phone.
const FRAMED_IN_CARD = new Set(['face-morph-hero', 'ink-orbit-pricing', 'product-rail-gallery']);
/** Magic UI's own demos for these use shadcn's button, card, input and tooltip. */
const SHADCN_DEMOS = new Set(['border-beam', 'dock', 'magic-card', 'shine-border']);

/** Mounts a ported component only when it scrolls into view, so a grid of live demos stays light. */
export function Preview({ slug, className = '', fit = false, hovered, autoplay = false }: { slug: string; className?: string; fit?: boolean; hovered?: boolean; autoplay?: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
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
    const load = previews[slug]; if (!load) return null;
    return dynamic(load, { ssr: false, loading: () => <Skeleton /> });
  }, [slug]);

  // A card shows a component at its real size. Only when the component is bigger than the card is it scaled down to fit, never up,
  // and the amount comes from the component's own layout size (offset/scroll), not from measuring its children.
  const inner = useRef<HTMLDivElement>(null);
  const [k, setK] = useState(1);
  useEffect(() => {
    if (!fit || !seen || FRAMED_IN_CARD.has(slug)) return;
    const stage = host.current;
    const run = () => {
      const root = inner.current?.firstElementChild as HTMLElement | null;
      if (!stage || !root) return;
      const w = Math.max(root.offsetWidth, root.scrollWidth), h = Math.max(root.offsetHeight, root.scrollHeight);
      if (w < 8 || h < 8) return;
      const next = Math.min(1, Math.max(0.55, Math.min((stage.clientWidth - 8) / w, (stage.clientHeight - 8) / h)));
      setK((prev) => (Math.abs(prev - next) > 0.02 ? next : prev));
    };
    const ids = [window.setTimeout(run, 700), window.setTimeout(run, 2600)];
    const ro = new ResizeObserver(run);
    if (stage) ro.observe(stage);
    return () => { ids.forEach(clearTimeout); ro.disconnect(); };
  }, [fit, seen, slug]);

  if (SHADCN_DEMOS.has(slug)) className += ' shadcn-scope';
  const handlers = {
    onPointerEnter: (e: React.PointerEvent) => { if (e.pointerType === 'mouse') setHoverSelf(true); },
    onPointerLeave: (e: React.PointerEvent) => { if (e.pointerType === 'mouse') setHoverSelf(false); },
    onPointerDown: (e: React.PointerEvent) => { if (e.pointerType !== 'mouse') setHoverSelf(true); },
  };

  if (fit && FRAMED_IN_CARD.has(slug)) {
    return (
      <div ref={host} className={'absolute inset-0 overflow-hidden ' + className}>
        {seen && <iframe title={meta.name + ' preview'} src={'/preview/' + slug} loading="lazy" tabIndex={-1} aria-hidden className="pointer-events-none size-full border-0" />}
      </div>
    );
  }

  const demo = seen && Cmp ? <Cmp component={meta} isHovered={(hovered ?? hoverSelf) || auto} isInViewport /> : <Skeleton />;

  if (!fit) {
    return (
      <div ref={host} className={'relative flex size-full items-center justify-center ' + className} {...handlers}>
        {demo}
      </div>
    );
  }
  return (
    <div ref={host} className={'absolute inset-0 overflow-hidden ' + className} {...handlers}>
      <div ref={inner} className="relative flex size-full items-center justify-center" style={k < 1 ? { transform: `scale(${k})` } : undefined}>{demo}</div>
    </div>
  );
}

function Skeleton() {
  return <div className="absolute inset-0 grid place-items-center"><div className="h-10 w-28 animate-pulse rounded-xl bg-surface-hover" /></div>;
}
