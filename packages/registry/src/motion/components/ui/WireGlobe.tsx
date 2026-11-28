'use client';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';

export interface WireGlobeProps {
  /** Turns per minute */
  speed?: number;
  /** How far the globe leans toward the pointer, 0 to 1 */
  parallax?: number;
  className?: string;
}

/**
 * A wireframe globe with a drifting point cloud, drawn with three.js (MIT).
 * Colours come from the theme tokens, it pauses when off screen, and it frees its GPU memory on unmount.
 */
export function WireGlobe({ speed = 1.6, parallax = 0.35, className = '' }: WireGlobeProps) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const css = getComputedStyle(el);
    const line = new THREE.Color(css.getPropertyValue('--text-muted').trim() || '#888888');
    const dot = new THREE.Color(css.getPropertyValue('--signal').trim() || '#3b82f6');

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    el.appendChild(renderer.domElement);
    renderer.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 50);
    camera.position.z = 5;

    const globe = new THREE.LineSegments(
      new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(1.35, 3)),
      new THREE.LineBasicMaterial({ color: line, transparent: true, opacity: 0.55 }),
    );
    scene.add(globe);

    const count = 520;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const u = Math.random() * 2 - 1;
      const t = Math.random() * Math.PI * 2;
      const r = 1.7 + Math.random() * 0.5;
      const s = Math.sqrt(1 - u * u);
      pos.set([r * s * Math.cos(t), r * u, r * s * Math.sin(t)], i * 3);
    }
    const cloudGeo = new THREE.BufferGeometry();
    cloudGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const cloud = new THREE.Points(cloudGeo, new THREE.PointsMaterial({ color: dot, size: 0.028, transparent: true, opacity: 0.9 }));
    scene.add(cloud);

    const resize = () => {
      const { clientWidth: w, clientHeight: h } = el;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    resize();

    const target = { x: 0, y: 0 };
    const onMove = (e: PointerEvent) => {
      const b = el.getBoundingClientRect();
      target.x = ((e.clientX - b.left) / b.width - 0.5) * 2;
      target.y = ((e.clientY - b.top) / b.height - 0.5) * 2;
    };
    el.addEventListener('pointermove', onMove);

    let visible = true;
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
    io.observe(el);

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (!visible || document.hidden) { last = now; return; }
      const dt = (now - last) / 1000;
      last = now;
      if (!reduce) {
        globe.rotation.y += dt * ((speed * Math.PI * 2) / 60);
        cloud.rotation.y -= dt * ((speed * Math.PI * 2) / 120);
      }
      // ease toward the pointer so the lean has weight instead of snapping
      globe.rotation.x += (target.y * parallax - globe.rotation.x) * Math.min(1, dt * 4);
      cloud.rotation.x = globe.rotation.x * 0.6;
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      el.removeEventListener('pointermove', onMove);
      globe.geometry.dispose();
      (globe.material as THREE.Material).dispose();
      cloudGeo.dispose();
      (cloud.material as THREE.Material).dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [speed, parallax]);

  return <div ref={host} className={'relative size-full ' + className} role="img" aria-label="A slowly turning wireframe globe with drifting points" />;
}

export default WireGlobe;
