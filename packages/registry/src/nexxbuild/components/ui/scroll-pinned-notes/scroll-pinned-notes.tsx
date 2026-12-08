'use client';
import { useEffect, useRef, useState } from 'react';

export type PinnedNote = { title: string; text: string };

const DEFAULT_NOTES: PinnedNote[] = [
  { title: 'Hero Section', text: 'Address a key problem directly in the headline. Add a video/demo for instant engagement' },
  { title: 'Advantages', text: 'Showcase 3 main benefits of your product. Each benefit highlighted with a title and brief description' },
  { title: 'Apply cases', text: 'Show who benefits most from your product. Explain in one line how each audience type gains value + add some quick social proof' },
  { title: 'Features', text: 'List core functionalities clearly. Connect features to user advantages where possible' },
  { title: 'Call to action', text: 'CTA that speaks to the user and personalized for the product’s niche' },
  { title: 'Testimonials', text: 'Include real faces, links for the proof, success stories, rating and even case studies. The more social proof you have - the better' },
];

// Pastel panel + pin colour, repeating orange, blue, purple like the reference.
const TONES = [
  { panel: 'linear-gradient(180deg,#fdefe3,#fbe5d2)', num: '#d9692a', pin: '#f4693a', pinHi: '#ffb69a', cd: '#cf4a1d', cd2: '#a93811', glow: 'rgba(244,105,58,.5)' },
  { panel: 'linear-gradient(180deg,#e9eefe,#dce4fc)', num: '#4a5fd0', pin: '#3f78f2', pinHi: '#a9c4ff', cd: '#2a54cf', cd2: '#1f3fa3', glow: 'rgba(63,120,242,.5)' },
  { panel: 'linear-gradient(180deg,#f1e5fd,#e8d6f9)', num: '#4b2a7a', pin: '#7b4df0', pinHi: '#b9a0ff', cd: '#5a32c9', cd2: '#43229e', glow: 'rgba(123,77,240,.5)' },
];
const TILT = [10, -4, 8, -3, 10, -8];

// Layout in container-width units (1 = 1cqw). Notes sit in pairs: a left one and a right one a little lower, then a wide gap.
// `k` scales everything up when the field is narrow (phones), so the text stays readable.
const W = 33, PAD = 7, PAIR = 51, DROP = 11.5, TOP = 6;

const css = `
.pn-root{container-type:inline-size;position:relative;width:100%;max-width:820px;margin:0 auto;
 --pn-bg:#f5f5f6;--pn-card:#ffffff;--pn-card2:#f7f7f8;--pn-line:rgba(20,20,30,.05);--pn-dash:#c6c6cc;
 font-family:ui-sans-serif,system-ui,-apple-system,'Segoe UI',Roboto,sans-serif}
:is(.dark) .pn-root{--pn-bg:#121214;--pn-card:#24242a;--pn-card2:#1e1e23;--pn-line:rgba(255,255,255,.05);--pn-dash:#4a4a52}
.pn-track{position:relative;width:100%}
.pn-stage{position:sticky;top:0;width:100%;overflow:hidden;background:transparent}
.pn-paper{position:relative;width:100%;will-change:transform;
 background-image:repeating-linear-gradient(to bottom,transparent 0,transparent 4.8cqw,var(--pn-line) 4.8cqw,var(--pn-line) calc(4.8cqw + 1px))}
.pn-card{position:absolute;aspect-ratio:1/1.04;border-radius:calc(var(--k) * 5.4cqw);box-sizing:border-box;
 background:linear-gradient(180deg,var(--pn-card) 0,var(--pn-card) 55%,var(--pn-card2) 100%);
 box-shadow:0 calc(var(--k) * -.15cqw) 0 rgba(255,255,255,.9) inset,0 calc(var(--k) * 2.6cqw) calc(var(--k) * 5.5cqw) calc(var(--k) * -1.2cqw) rgba(20,20,35,.13),0 calc(var(--k) * .5cqw) calc(var(--k) * 1.2cqw) rgba(20,20,35,.05);
 opacity:0;transform:translateY(calc(var(--k) * 8cqw)) scale(.9) rotate(calc(var(--r) * 1deg + 5deg));
 transition:opacity .5s ease-out,transform .75s cubic-bezier(.22,1.2,.36,1)}
:is(.dark) .pn-card{box-shadow:0 0 0 1px rgba(255,255,255,.06),0 calc(var(--k) * 2.6cqw) calc(var(--k) * 5.5cqw) calc(var(--k) * -1.2cqw) rgba(0,0,0,.6)}
.pn-card[data-in]{opacity:1;transform:translateY(0) scale(1) rotate(calc(var(--r) * 1deg))}
.pn-panel{position:absolute;left:calc(var(--k) * 2.3cqw);right:calc(var(--k) * 2.3cqw);bottom:calc(var(--k) * 1.7cqw);top:calc(var(--k) * 5.7cqw);
 border-radius:calc(var(--k) * 3.2cqw);padding:calc(var(--k) * 2.1cqw) calc(var(--k) * 2.6cqw);box-sizing:border-box;overflow:hidden;
 box-shadow:0 0 0 calc(var(--k) * .12cqw) rgba(255,255,255,.7) inset}
.pn-num{font-size:max(12px,calc(var(--k) * 2.5cqw));line-height:1;font-weight:200;letter-spacing:.03em;font-family:'Segoe UI Light','Helvetica Neue',ui-rounded,system-ui,sans-serif}
.pn-h{margin:calc(var(--k) * 1.5cqw) 0 calc(var(--k) * .9cqw);font-size:max(14px,calc(var(--k) * 3.1cqw));line-height:1.1;font-weight:600;letter-spacing:-.02em;color:#14141a}
.pn-t{margin:0;font-size:max(10px,calc(var(--k) * 1.72cqw));line-height:1.38;color:#6e6a77}
.pn-pin{position:absolute;left:50%;top:calc(var(--k) * .2cqw);width:calc(var(--k) * 6.4cqw);height:calc(var(--k) * 7.9cqw);margin-left:calc(var(--k) * -3.2cqw);z-index:2;pointer-events:none;
 opacity:0;transform:translateY(calc(var(--k) * -10cqw)) scale(1.25);
 transition:opacity .25s ease-out .32s,transform .55s cubic-bezier(.3,1.7,.5,1) .32s}
.pn-pin svg{display:block;width:100%;height:100%;overflow:visible;transform:rotate(-16deg);transform-origin:50% 70%}
.pn-cast{filter:blur(calc(var(--k) * .55cqw))}
.pn-card[data-in] .pn-pin{opacity:1;transform:none}
.pn-svg{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:0}
.pn-dash{fill:none;stroke:var(--pn-dash);stroke-width:1.2;stroke-dasharray:5 6;vector-effect:non-scaling-stroke}
.pn-mask{fill:none;stroke:#fff;stroke-width:6;stroke-dasharray:1;stroke-dashoffset:1;transition:stroke-dashoffset .9s ease-in-out .35s}
@media (prefers-reduced-motion:reduce){
 .pn-card,.pn-pin{transition:none!important}
}
`;

/** A push pin: flat cap, tapered shaft, wide dome base and a steel needle, leaning like the reference. Colours come from the CSS variables on .pn-pin. */
function Pin({ id }: { id: number }) {
  return (
    <svg viewBox="0 0 100 124" aria-hidden>
      <defs>
        <linearGradient id={`pnb${id}`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="var(--cd)" /><stop offset=".1" stopColor="var(--hi)" /><stop offset=".26" stopColor="var(--c)" />
          <stop offset=".72" stopColor="var(--c)" /><stop offset="1" stopColor="var(--cd)" />
        </linearGradient>
        <linearGradient id={`pns${id}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="var(--c)" /><stop offset="1" stopColor="var(--cd)" />
        </linearGradient>
        <radialGradient id={`pnt${id}`} cx=".38" cy=".3" r=".85">
          <stop offset="0" stopColor="var(--hi)" /><stop offset=".55" stopColor="var(--c)" /><stop offset="1" stopColor="var(--cd)" />
        </radialGradient>
        <linearGradient id={`pnn${id}`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#6c7078" /><stop offset=".4" stopColor="#f7f8fb" /><stop offset="1" stopColor="#868a93" />
        </linearGradient>
      </defs>
      <ellipse className="pn-cast" cx="62" cy="100" rx="30" ry="9" fill="rgba(20,20,35,.34)" />
      <polygon points="44.5,90 56,90 52.6,123 50.6,123" fill={`url(#pnn${id})`} />
      <path d="M12 72 L12 80 Q12 95 50 95 Q88 95 88 80 L88 72 Z" fill={`url(#pns${id})`} />
      <ellipse cx="50" cy="72" rx="38" ry="12" fill={`url(#pnt${id})`} />
      <ellipse cx="40" cy="74" rx="17" ry="3.2" fill="#fff" opacity=".4" transform="rotate(-6 40 74)" />
      <path d="M35 24 L65 24 L73 68 Q73 74 50 74 Q27 74 27 68 Z" fill={`url(#pnb${id})`} />
      <path d="M39 30 L43 30 L40 66 L36 66 Z" fill="#fff" opacity=".32" />
      <ellipse cx="50" cy="68" rx="23" ry="5.5" fill="var(--cd)" opacity=".45" />
      <path d="M24 18 L24 25 Q24 35 50 35 Q76 35 76 25 L76 18 Z" fill={`url(#pns${id})`} />
      <ellipse cx="50" cy="18" rx="26" ry="9.5" fill={`url(#pnt${id})`} />
      <ellipse cx="42" cy="15.5" rx="15" ry="3" fill="#fff" opacity=".6" transform="rotate(-8 42 15.5)" />
    </svg>
  );
}

/** Notes pinned to ruled paper, driven by scroll. Only note 1 shows on load; scrolling draws the dashed line out to the next note, which then drops in and gets its pin, in order. Scroll back and they leave in reverse. */
export function ScrollPinnedNotes({ notes = DEFAULT_NOTES, className = '' }: { notes?: PinnedNote[]; className?: string }) {
  const n = notes.length;
  const [k, setK] = useState(1);
  const [stageH, setStageH] = useState(560);
  const [still, setStill] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const paper = useRef<HTMLDivElement>(null);
  const cards = useRef<(HTMLDivElement | null)[]>([]);
  const masks = useRef<(SVGPathElement | null)[]>([]);

  const w = W * k;
  const h = w * 1.02;
  const pad = k > 1 ? 5 : PAD;
  const topOf = (i: number) => TOP * k + Math.floor(i / 2) * PAIR * k + (i % 2) * DROP * k;
  const height = (TOP + Math.ceil(n / 2) * PAIR - 6) * k;
  const leftOf = (i: number) => (i % 2 === 0 ? pad : 100 - pad - w);

  // Narrow fields (phones) get bigger notes so the text can be read; the stage is as tall as the scrolling area it sits in.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const fit = () => {
      setK(el.clientWidth < 340 ? 1.8 : el.clientWidth < 520 ? 1.55 : 1);
      setStageH(Math.max(360, Math.min(window.innerHeight, 900)));
    };
    fit();
    setStill(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    window.addEventListener('resize', fit);
    return () => { ro.disconnect(); window.removeEventListener('resize', fit); };
  }, []);

  const step = stageH * 0.55; // scroll distance per note
  const trackH = still ? height * ((root.current?.clientWidth ?? 800) / 100) : stageH + (n - 1) * step;

  useEffect(() => {
    const el = root.current;
    const tr = track.current;
    if (!el || !tr) return;
    let sc: HTMLElement | Window = window;
    for (let p = el.parentElement; p; p = p.parentElement) {
      const oy = getComputedStyle(p).overflowY;
      if (oy === 'auto' || oy === 'scroll') { sc = p; break; }
    }
    const u = () => el.clientWidth / 100;
    const centre = (i: number) => (topOf(i) + h / 2) * u();
    const update = () => {
      const top = sc === window ? 0 : (sc as HTMLElement).getBoundingClientRect().top;
      const run = Math.max(1, trackH - stageH);
      const p = still ? 1 : Math.min(1, Math.max(0, (top - tr.getBoundingClientRect().top) / run));
      const t = p * (n - 1); // 0 = note 1 alone, n-1 = last note landed
      const a = Math.min(n - 1, Math.floor(t));
      const frac = Math.min(1, t - a);
      // follow the note being drawn towards
      const cy = still ? 0 : centre(a) + (centre(Math.min(n - 1, a + 1)) - centre(a)) * Math.min(1, frac / 0.7);
      const maxShift = Math.max(0, height * u() - stageH);
      const shift = still ? 0 : Math.min(maxShift, Math.max(0, cy - stageH / 2));
      if (paper.current) paper.current.style.transform = `translateY(${-shift}px)`;
      cards.current.forEach((c, i) => {
        if (!c) return;
        const on = still || i === 0 || t >= i - 0.3;
        if (on) c.setAttribute('data-in', ''); else c.removeAttribute('data-in');
      });
      masks.current.forEach((m, i) => {
        if (!m) return;
        const f = still ? 1 : Math.min(1, Math.max(0, (t - i) / 0.7));
        m.style.strokeDashoffset = String(1 - f);
      });
    };
    update();
    sc.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => { sc.removeEventListener('scroll', update); window.removeEventListener('resize', update); };
  }, [n, k, stageH, still, trackH, h]);

  // Dashed curve from note i to note i+1.
  const paths = notes.slice(0, -1).map((_, i) => {
    const a = topOf(i);
    const b = topOf(i + 1);
    if (i % 2 === 0) {
      const x0 = leftOf(i) + w;
      const x1 = leftOf(i + 1);
      return `M ${x0},${a + h * 0.3} C ${x0 + (x1 - x0) * 0.5},${a + h * 0.22} ${x1 - (x1 - x0) * 0.4},${b + h * 0.14} ${x1},${b + h * 0.32}`;
    }
    const x0 = leftOf(i) + w * 0.1;
    const x1 = leftOf(i + 1) + w * 0.62;
    return `M ${x0},${a + h * 0.8} C ${x0 - w * 0.15},${a + h * 1.12} ${x1 + w * 0.5},${b - h * 0.2} ${x1},${b + k * 1}`;
  });

  return (
    <div ref={root} className={`pn-root ${className}`} style={{ ['--k' as string]: k, alignSelf: 'flex-start', flexShrink: 0 }}>
      <style>{css}</style>
      <div ref={track} className="pn-track" style={{ height: trackH }}>
        <div className="pn-stage" style={{ height: still ? undefined : stageH }}>
          <div ref={paper} className="pn-paper" style={{ height: `${height}cqw` }}>
            <svg className="pn-svg" viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" aria-hidden>
              <defs>
                {paths.map((d, i) => (
                  <mask key={i} id={`pn-m-${i}`} maskUnits="userSpaceOnUse" x="0" y="0" width="100" height={height}>
                    <path ref={(el) => { masks.current[i] = el; }} className="pn-mask" pathLength={1} d={d} />
                  </mask>
                ))}
              </defs>
              {paths.map((d, i) => (
                <path key={i} className="pn-dash" d={d} mask={`url(#pn-m-${i})`} />
              ))}
            </svg>
            {notes.map((note, i) => {
              const tone = TONES[i % TONES.length];
              return (
                <div
                  key={note.title}
                  ref={(el) => { cards.current[i] = el; }}
                  className="pn-card"
                  style={{ left: `${leftOf(i)}cqw`, top: `${topOf(i)}cqw`, width: `${w}cqw`, ['--r' as string]: TILT[i % TILT.length] }}
                >
                  <span className="pn-pin" aria-hidden style={{ ['--c' as string]: tone.pin, ['--hi' as string]: tone.pinHi, ['--cd' as string]: tone.cd, ['--cd2' as string]: tone.cd2, ['--g' as string]: tone.glow }}>
                    <Pin id={i} />
                  </span>
                  <div className="pn-panel" style={{ background: tone.panel }}>
                    <div className="pn-num" style={{ color: tone.num }}>{String(i + 1).padStart(2, '0')}</div>
                    <h3 className="pn-h">{note.title}</h3>
                    <p className="pn-t">{note.text}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

export default ScrollPinnedNotes;
