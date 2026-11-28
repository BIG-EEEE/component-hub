'use client';
import { useEffect, useRef } from 'react';
import Konva from 'konva';

export interface DragStackProps {
  /** Labels for the cards, drawn back to front */
  labels?: string[];
  className?: string;
}

/**
 * A fan of cards you can pick up and throw around a canvas. Let go and each one springs home.
 * Built with Konva (MIT). Colours come from the theme tokens.
 */
export function DragStack({ labels = ['Design', 'Build', 'Ship'], className = '' }: DragStackProps) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const css = getComputedStyle(el);
    const surface = css.getPropertyValue('--surface-raised').trim() || '#161618';
    const border = css.getPropertyValue('--border-hover').trim() || '#303035';
    const ink = css.getPropertyValue('--text-primary').trim() || '#f4f4f5';
    const muted = css.getPropertyValue('--text-muted').trim() || '#8b8b94';
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const stage = new Konva.Stage({ container: el, width: el.clientWidth, height: el.clientHeight });
    const layer = new Konva.Layer();
    stage.add(layer);

    const W = 150;
    const H = 96;
    const homes = () => labels.map((_, i) => ({
      x: stage.width() / 2 - W / 2 + (i - (labels.length - 1) / 2) * 34,
      y: stage.height() / 2 - H / 2 + (i - (labels.length - 1) / 2) * 12,
      r: (i - (labels.length - 1) / 2) * 7,
    }));

    const cards: Konva.Group[] = labels.map((label, i) => {
      const h = homes()[i];
      const g = new Konva.Group({ x: h.x, y: h.y, rotation: h.r, draggable: true, offsetX: 0, offsetY: 0 });
      g.add(new Konva.Rect({ width: W, height: H, cornerRadius: 14, fill: surface, stroke: border, strokeWidth: 1 }));
      g.add(new Konva.Text({ x: 16, y: 16, text: String(i + 1).padStart(2, '0'), fontSize: 12, fontFamily: 'monospace', fill: muted }));
      g.add(new Konva.Text({ x: 16, y: H - 34, text: label, fontSize: 18, fontStyle: '500', fontFamily: 'sans-serif', fill: ink }));
      g.on('dragstart', () => { g.moveToTop(); el.style.cursor = 'grabbing'; });
      g.on('dragend', () => {
        el.style.cursor = 'grab';
        const home = homes()[i];
        if (reduce) { g.position({ x: home.x, y: home.y }); g.rotation(home.r); return; }
        new Konva.Tween({ node: g, duration: 0.7, x: home.x, y: home.y, rotation: home.r, easing: Konva.Easings.ElasticEaseOut }).play();
      });
      g.on('mouseenter', () => { el.style.cursor = 'grab'; });
      g.on('mouseleave', () => { el.style.cursor = 'default'; });
      layer.add(g);
      return g;
    });

    const ro = new ResizeObserver(() => {
      if (!el.clientWidth || !el.clientHeight) return;
      stage.size({ width: el.clientWidth, height: el.clientHeight });
      const hs = homes();
      cards.forEach((c, i) => { if (!c.isDragging()) { c.position({ x: hs[i].x, y: hs[i].y }); c.rotation(hs[i].r); } });
    });
    ro.observe(el);

    return () => { ro.disconnect(); stage.destroy(); };
  }, [labels]);

  return <div ref={host} className={'size-full touch-none ' + className} role="img" aria-label="Three cards you can drag around; they spring back when released" />;
}

export default DragStack;
