'use client';
/**
 * Tech Globe: cards laid on a Fibonacci sphere, slow turn, drag with inertia, paused off screen, still under reduced motion.
 * Ported one-to-one from the NexxBuild homepage script (itself ported from Qavero's hero globe). Logos are served from /logos/<slug>.svg.
 */
import { useEffect, useRef } from 'react';
import * as THREE from 'three';

export type TechItem = [name: string, category: string, slug: string];

export const TECH: TechItem[] = [
  ['Next.js', 'Frontend', 'nextjs'], ['React', 'Frontend', 'react'], ['TypeScript', 'Language', 'typescript'], ['JavaScript', 'Language', 'javascript'],
  ['HTML5', 'Markup', 'html5'], ['CSS', 'Styling', 'css3'], ['Tailwind CSS', 'Styling', 'tailwindcss'], ['Framer', 'Motion', 'framer'],
  ['Node.js', 'Runtime', 'nodejs'], ['Laravel', 'Backend', 'laravel'], ['PHP', 'Backend', 'php'], ['MySQL', 'Database', 'mysql'],
  ['WordPress', 'CMS', 'wordpress'], ['Claude', 'AI', 'claude'], ['Figma', 'Design', 'figma'], ['Git', 'Tooling', 'git'],
  ['Stripe', 'Payments', 'stripe'], ['Shopify', 'Commerce', 'shopify'],
];

const W = 256, H = 320;
const PAL = {
  dark: { bg: '#34463F', tileFor: ['nextjs', 'wordpress', 'mysql'], tileColor: '#F7F8F2', name: '#F7F8F2', cat: '#B4C4BB' },
  light: { bg: '#FFFFFF', tileFor: [] as string[], tileColor: '', name: '#111A18', cat: '#59665F' },
};

async function loadSvg(base: string, name: string): Promise<HTMLImageElement | null> {
  try {
    let t = await (await fetch(`${base}/${name}.svg`)).text();
    t = t.replace(/<svg\b([^>]*)>/, (_m, a: string) => '<svg' + a.replace(/\s(width|height)="[^"]*"/g, '') + ' width="256" height="256">');
    const img = new Image();
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(t);
    await img.decode();
    return img;
  } catch { return null; }
}

function rr(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}

function card(name: string, cat: string, img: HTMLImageElement | null, mode: 'dark' | 'light', slug: string, font: string) {
  const k = PAL[mode];
  const tc = k.tileFor.indexOf(slug) > -1 ? k.tileColor : null;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const c = cv.getContext('2d')!;
  rr(c, 4, 4, W - 8, H - 8, 22); c.fillStyle = k.bg; c.fill();
  if (tc) { rr(c, W / 2 - 62, 52, 124, 124, 28); c.fillStyle = tc; c.fill(); }
  if (img) c.drawImage(img, W / 2 - 52, 62, 104, 104);
  c.textAlign = 'center'; c.fillStyle = k.name; c.font = `700 24px ${font}`; c.fillText(name, W / 2, 216);
  c.fillStyle = k.cat; c.font = `500 14px ${font}`; c.fillText(cat.toUpperCase(), W / 2, 246);
  return cv;
}

export interface TechGlobeProps {
  items?: TechItem[];
  /** Where the logo SVGs are served from. */
  logoBase?: string;
  /** Font used on the cards. */
  fontFamily?: string;
  className?: string;
}

export function TechGlobe({ items = TECH, logoBase = '/logos', fontFamily = '"Geist", "Bricolage Grotesque", Helvetica, Arial, sans-serif', className = '' }: TechGlobeProps) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current; if (!el) return;
    let dead = false; let raf = 0;
    const cleanups: (() => void)[] = [];
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const theme = () => (document.documentElement.classList.contains('dark') ? 'dark' : 'light') as 'dark' | 'light';

    (async () => {
      try { await Promise.all([document.fonts.load(`700 24px ${fontFamily}`), document.fonts.load(`500 14px ${fontFamily}`)]); } catch {}
      const imgs = await Promise.all(items.map((t) => loadSvg(logoBase, t[2])));
      if (dead) return;
      const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.outputColorSpace = THREE.SRGBColorSpace;
      el.appendChild(renderer.domElement);
      const cv = renderer.domElement; cv.style.cssText = 'width:100%;height:100%;display:block;touch-action:pan-y;cursor:grab';
      const scene = new THREE.Scene(); const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100); camera.position.z = 19;
      const globe = new THREE.Group(); scene.add(globe);
      const textures = items.map((t, i) => { const tx = new THREE.CanvasTexture(card(t[0], t[1], imgs[i], theme(), t[2], fontFamily)); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; return tx; });
      const mo = new MutationObserver(() => { textures.forEach((tx, i) => { tx.image = card(items[i][0], items[i][1], imgs[i], theme(), items[i][2], fontFamily); tx.needsUpdate = true; }); if (reduce) paint(); });
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
      const geo = new THREE.PlaneGeometry(0.78, 0.975);
      const mats = textures.map((map) => new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide, transparent: true }));
      const COUNT = 132, R = 3.4, golden = Math.PI * (3 - Math.sqrt(5)), up = new THREE.Vector3(0, 0, 1);
      for (let i = 0; i < COUNT; i++) {
        const y = 1 - (i / (COUNT - 1)) * 2, r = Math.sqrt(1 - y * y), a = golden * i;
        const p = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
        const m = new THREE.Mesh(geo, mats[(i * 7) % mats.length]); m.position.copy(p).multiplyScalar(R); m.quaternion.setFromUnitVectors(up, p); m.rotateZ((((i * 37) % 21) - 10) * 0.018); globe.add(m);
      }
      const size = () => { const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.position.z = (innerWidth < 768 ? 14.6 : 16) / Math.min(1, camera.aspect * 1.2); camera.updateProjectionMatrix(); };
      size(); const ro = new ResizeObserver(size); ro.observe(el);
      let rotY = 0.6, rotX = 0.18, vel = 0; let drag: { x: number; y: number } | null = null;
      const down = (e: PointerEvent) => { drag = { x: e.clientX, y: e.clientY }; cv.setPointerCapture(e.pointerId); cv.style.cursor = 'grabbing'; };
      const move = (e: PointerEvent) => { if (!drag) return; vel = (e.clientX - drag.x) * 0.006; rotY += vel; rotX = Math.max(-0.7, Math.min(0.7, rotX + (e.clientY - drag.y) * 0.004)); drag = { x: e.clientX, y: e.clientY }; };
      const end = () => { drag = null; cv.style.cursor = 'grab'; };
      cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
      function paint() { globe.rotation.set(rotX, rotY, 0); renderer.render(scene, camera); }
      let visible = true, last = performance.now();
      const io = new IntersectionObserver(([e]) => { visible = e ? e.isIntersecting : true; }); io.observe(el);
      const tick = (now: number) => {
        const dt = Math.min(0.05, (now - last) / 1000); last = now;
        if (visible && !document.hidden) { if (!drag) { vel *= 0.94; if (!document.documentElement.classList.contains('paused')) rotY += vel + dt * 0.14; } paint(); }
        raf = requestAnimationFrame(tick);
      };
      el.dataset.ready = 'true';
      if (reduce) paint(); else raf = requestAnimationFrame(tick);
      cleanups.push(() => {
        cancelAnimationFrame(raf); mo.disconnect(); ro.disconnect(); io.disconnect();
        cv.removeEventListener('pointerdown', down); cv.removeEventListener('pointermove', move); cv.removeEventListener('pointerup', end); cv.removeEventListener('pointercancel', end);
        textures.forEach((t) => t.dispose()); mats.forEach((m) => m.dispose()); geo.dispose(); renderer.dispose(); cv.remove();
      });
    })();

    return () => { dead = true; cleanups.forEach((f) => f()); };
  }, [items, logoBase, fontFamily]);

  return (
    <div ref={host} role="img" aria-label={'A turning globe of the technologies: ' + items.map((t) => t[0]).join(', ')}
      className={'relative mx-auto aspect-square w-[min(100%,680px)] [&[data-ready]>.fallback]:hidden ' + className}>
      <div className="fallback absolute inset-0 grid place-items-center text-[14px] text-text-muted">Loading globe</div>
    </div>
  );
}

export default TechGlobe;
