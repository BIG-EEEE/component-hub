'use client';
import { useEffect, useRef } from 'react';
import Two from 'two.js';

export interface MorphShapeProps {
  /** Seconds each shape holds before morphing to the next */
  hold?: number;
  /** Seconds the morph itself takes */
  morph?: number;
  className?: string;
}

const N = 36;
const circle = (r: number, n: number = N) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return [Math.cos(a) * r, Math.sin(a) * r]; });
const star = (r: number, n: number = N) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; const k = i % 6 < 3 ? 1 : 0.55; return [Math.cos(a) * r * k, Math.sin(a) * r * k]; });
const blob = (r: number, n: number = N) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; const k = 1 + 0.18 * Math.sin(a * 3) + 0.1 * Math.cos(a * 5); return [Math.cos(a) * r * k, Math.sin(a) * r * k]; });
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/**
 * One outline that melts between a circle, a star and a blob. Built with two.js (MIT), drawn as SVG.
 * It reads its colours from the theme and holds still when the page asks for reduced motion.
 */
export function MorphShape({ hold = 1.2, morph = 1.1, className = '' }: MorphShapeProps) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const css = getComputedStyle(el);
    const stroke = css.getPropertyValue('--text-primary').trim() || '#f4f4f5';
    const fill = css.getPropertyValue('--signal').trim() || '#3b82f6';
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const two = new Two({ type: Two.Types.svg, width: el.clientWidth || 300, height: el.clientHeight || 200, autostart: false });
    two.appendTo(el);
    const r = () => Math.min(two.width, two.height) * 0.34;
    const shape = two.makePolygon(two.width / 2, two.height / 2, r(), N);
    shape.linewidth = 2;
    shape.stroke = stroke;
    shape.fill = fill;
    shape.opacity = 0.9;

    const shapes = [circle, star, blob];
    let from = 0;
    let t = 0;
    let phase: 'hold' | 'morph' = 'hold';
    const apply = (a: number[][], b: number[][], k: number) => {
      shape.vertices.forEach((v, i) => a[i] && b[i] && v.set(a[i][0] + (b[i][0] - a[i][0]) * k, a[i][1] + (b[i][1] - a[i][1]) * k));
    };
    apply(shapes[0](r(), shape.vertices.length), shapes[0](r(), shape.vertices.length), 0);

    two.bind('update', (_: number, dt: number) => {
      if (reduce) return;
      t += dt / 1000;
      const next = (from + 1) % shapes.length;
      if (phase === 'hold') {
        if (t >= hold) { phase = 'morph'; t = 0; }
      } else {
        const k = Math.min(1, t / morph);
        apply(shapes[from](r(), shape.vertices.length), shapes[next](r(), shape.vertices.length), ease(k));
        shape.rotation = ((from + ease(k)) * Math.PI) / 3;
        if (k >= 1) { from = next; phase = 'hold'; t = 0; }
      }
    });

    const ro = new ResizeObserver(() => {
      if (!el.clientWidth || !el.clientHeight) return;
      two.width = el.clientWidth;
      two.height = el.clientHeight;
      shape.position.set(two.width / 2, two.height / 2);
    });
    ro.observe(el);
    two.play();

    return () => { ro.disconnect(); two.pause(); two.unbind(); el.replaceChildren(); };
  }, [hold, morph]);

  return <div ref={host} className={'size-full ' + className} role="img" aria-label="A single outline that morphs between a circle, a star and a blob" />;
}

export default MorphShape;
