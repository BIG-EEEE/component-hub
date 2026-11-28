'use client';
import { useEffect, useRef } from 'react';
import Proton, { Alpha, CanvasRenderer, Color, Emitter, Life, Mass, Radius, Rate, Scale, Span, Velocity, Position, PointZone } from 'proton-engine';

export interface ParticleBurstProps {
  /** Particles per burst */
  amount?: number;
  /** Fire a burst on its own every few seconds */
  autoplay?: boolean;
  className?: string;
}

/**
 * Click or tap anywhere to throw a burst of particles. Built with Proton (MIT).
 * One emitter is reused for every burst; the canvas is sized for the screen's pixel ratio.
 */
export function ParticleBurst({ amount = 36, autoplay = true, className = '' }: ParticleBurstProps) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fire = useRef<(x: number, y: number) => void>(() => {});

  useEffect(() => {
    const wrapEl = wrap.current;
    const canvas = canvasRef.current;
    if (!wrapEl || !canvas) return;
    const css = getComputedStyle(wrapEl);
    const from = css.getPropertyValue('--text-primary').trim() || '#ffffff';
    const to = css.getPropertyValue('--signal').trim() || '#3b82f6';

    const proton = new Proton();
    const emitter = new Emitter();
    emitter.rate = new Rate(new Span(amount, amount), 0.1);
    emitter.addInitialize(new Mass(1));
    emitter.addInitialize(new Radius(2, 5));
    emitter.addInitialize(new Life(0.7, 1.4));
    emitter.addInitialize(new Position(new PointZone(0, 0)));
    emitter.addInitialize(new Velocity(new Span(1.5, 4.5), new Span(0, 360), 'polar'));
    emitter.addBehaviour(new Alpha(1, 0));
    emitter.addBehaviour(new Scale(1, 0.1));
    emitter.addBehaviour(new Color(from, to));
    proton.addEmitter(emitter);
    const renderer = new CanvasRenderer(canvas);
    proton.addRenderer(renderer);

    const size = () => {
      const dpr = Math.min(window.devicePixelRatio, 2);
      canvas.width = wrapEl.clientWidth * dpr;
      canvas.height = wrapEl.clientHeight * dpr;
      canvas.getContext('2d')?.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const ro = new ResizeObserver(size);
    ro.observe(wrapEl);
    size();

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    fire.current = (x, y) => {
      if (reduce) return;
      emitter.p.x = x;
      emitter.p.y = y;
      emitter.emit('once');
    };

    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      proton.update();
    };
    tick();

    const auto = autoplay
      ? window.setInterval(() => fire.current(wrapEl.clientWidth * (0.25 + Math.random() * 0.5), wrapEl.clientHeight * (0.3 + Math.random() * 0.4)), 2400)
      : 0;
    fire.current(wrapEl.clientWidth / 2, wrapEl.clientHeight / 2);

    return () => {
      cancelAnimationFrame(raf);
      window.clearInterval(auto);
      ro.disconnect();
      proton.destroy();
    };
  }, [amount, autoplay]);

  return (
    <div
      ref={wrap}
      className={'relative size-full cursor-crosshair ' + className}
      onPointerDown={(e) => {
        const b = e.currentTarget.getBoundingClientRect();
        fire.current(e.clientX - b.left, e.clientY - b.top);
      }}
      role="img"
      aria-label="A canvas that throws a burst of particles where you click"
    >
      <canvas ref={canvasRef} className="absolute inset-0 size-full" />
    </div>
  );
}

export default ParticleBurst;
