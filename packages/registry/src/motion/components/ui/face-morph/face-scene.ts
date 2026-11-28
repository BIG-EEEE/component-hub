/**
 * The About hero's 3D layer. Technique (studied from landonorris.com with REA, then written fresh here):
 * each person is a flat photograph lifted into relief by a depth map, lit with a normal map, and cut out
 * with an alpha map. One plane carries both people. A mask decides, pixel by pixel, which person shows,
 * and it is applied to EVERYTHING at once: colour, silhouette, depth and surface detail. So the whole
 * body (head, neck, shoulders, shirt, outline) morphs, not just a face.
 *
 * The mask has two sources that combine like an XOR:
 *  - a cursor/finger trail painted on a small canvas (it fades away over a couple of seconds), and
 *  - an automatic wave that sweeps up the body and noisy-edges its way across, then back again.
 * The motion never pauses. Visitors who ask their device for reduced motion get none of it (no wave, no
 * tilt, no idle drift) and use the "switch portrait" control instead.
 *
 * Loaded with a dynamic import() from face-stage.tsx so three.js never reaches the other pages.
 */
import * as THREE from "three";

/** Width : height of the artwork (1024 x 860). */
const ASPECT = 860 / 1024;

export type FaceUrls = { diffuse: string; depth: string; normal: string; alpha: string };

export type FaceSceneOptions = {
  canvas: HTMLCanvasElement;
  /** Element whose pointer movement drives tilt and the trail (the whole hero). */
  host: HTMLElement;
  a: FaceUrls;
  b: FaceUrls;
  reducedMotion: boolean;
  /** Which person the morph is heading to (0 = first, 1 = second): drives the name caption. */
  onFace?: (face: 0 | 1) => void;
  onReady: () => void;
  onFail: (error: unknown) => void;
};

export type FaceScene = {
  dispose: () => void;
  setReducedMotion: (reduced: boolean) => void;
  /** Cross to the other person (a short sweep, or instant when motion is reduced). */
  toggleFace: () => void;
  /** Called by the observer: stop drawing while the hero is off screen. */
  setVisible: (visible: boolean) => void;
};

const NOISE_GLSL = /* glsl */ `
  float hash21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float vnoise(vec2 p){
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash21(i), hash21(i + vec2(1,0)), f.x), mix(hash21(i + vec2(0,1)), hash21(i + vec2(1,1)), f.x), f.y);
  }
  uniform sampler2D tTrail;
  uniform float uAuto;
  uniform float uTime;
  /* 0 = first person, 1 = second person. Trail and wave combine as an XOR so the trail always
     reveals "the other one", whichever is showing. */
  float morphMask(vec2 uv){
    float trail = clamp(texture2D(tTrail, uv).r * 1.6, 0.0, 1.0);
    float n = vnoise(uv * vec2(5.0, 6.5) + vec2(0.0, uTime * 0.04)) * 0.6 + vnoise(uv * 13.0) * 0.4;
    float front = (1.0 - uv.y) * 0.78 + n * 0.22;          /* sweeps up from the shoulders */
    float wave = smoothstep(0.0, 0.1, uAuto * 1.22 - front);
    float t = smoothstep(0.05, 0.9, trail);
    return clamp(mix(wave, 1.0 - wave, t), 0.0, 1.0);
  }
`;

function loadTexture(loader: THREE.TextureLoader, url: string, srgb: boolean, anisotropy: number) {
  return loader.loadAsync(url).then((t) => {
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.anisotropy = anisotropy;
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    return t;
  });
}

export async function createFaceScene(opts: FaceSceneOptions): Promise<FaceScene> {
  const { canvas, host } = opts;
  let reduced = opts.reducedMotion;
  let visible = true;
  let disposed = false;
  const coarse = window.matchMedia("(pointer: coarse)").matches;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: !coarse,
    powerPreference: "high-performance",
  });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  // Lando's rule: a lighter pixel ratio on large screens (their canvas is huge), up to 2 on phones, where the screen is small and dense.
  const maxDpr = window.innerWidth > 768 ? 1.5 : 2;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(26, 1, 1, 6000);

  // ---- textures ----
  const loader = new THREE.TextureLoader();
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const [aD, aDep, aN, aA, bD, bDep, bN, bA] = await Promise.all([
    loadTexture(loader, opts.a.diffuse, true, aniso),
    loadTexture(loader, opts.a.depth, false, 1),
    loadTexture(loader, opts.a.normal, false, aniso),
    loadTexture(loader, opts.a.alpha, false, 1),
    loadTexture(loader, opts.b.diffuse, true, aniso),
    loadTexture(loader, opts.b.depth, false, 1),
    loadTexture(loader, opts.b.normal, false, aniso),
    loadTexture(loader, opts.b.alpha, false, 1),
  ]);
  if (disposed)
    return {
      dispose() {},
      setReducedMotion() {},
      toggleFace() {},
      setVisible() {},
    };

  // ---- the cursor / finger trail (a tiny canvas, used as a mask texture) ----
  const TW = 384;
  const TH = Math.round(TW * ASPECT);
  const trailCanvas = document.createElement("canvas");
  trailCanvas.width = TW;
  trailCanvas.height = TH;
  const tctx = trailCanvas.getContext("2d")!;
  tctx.fillStyle = "#000";
  tctx.fillRect(0, 0, TW, TH);
  const trailTex = new THREE.CanvasTexture(trailCanvas);
  trailTex.colorSpace = THREE.NoColorSpace;
  trailTex.minFilter = THREE.LinearFilter;
  trailTex.generateMipmaps = false;

  // ---- material: one standard PBR material, patched so the mask blends both people everywhere ----
  const uniforms = {
    tTrail: { value: trailTex },
    tDiffuseB: { value: bD },
    tDepthB: { value: bDep },
    tNormalB: { value: bN },
    tAlphaB: { value: bA },
    uAuto: { value: 0 },
    uTime: { value: 0 },
    uEnter: { value: 0 },
    uAccent: { value: new THREE.Color("#d5f36b") },
  };
  const material = new THREE.MeshStandardMaterial({
    map: aD,
    normalMap: aN,
    normalScale: new THREE.Vector2(1.15, 1.15),
    alphaMap: aA,
    displacementMap: aDep,
    displacementScale: 0.17,
    displacementBias: -0.085,
    transparent: true,
    roughness: 0.9,
    metalness: 0,
  });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    const head = `
      uniform sampler2D tDiffuseB; uniform sampler2D tDepthB; uniform sampler2D tNormalB; uniform sampler2D tAlphaB;
      uniform float uEnter; uniform vec3 uAccent;
      ${NOISE_GLSL}
    `;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${head}`)
      .replace(
        "#include <displacementmap_vertex>",
        /* glsl */ `
        #ifdef USE_DISPLACEMENTMAP
          float mV = morphMask(vDisplacementMapUv);
          float depthMix = mix(texture2D(displacementMap, vDisplacementMapUv).x, texture2D(tDepthB, vDisplacementMapUv).x, mV);
          transformed += normalize(objectNormal) * (depthMix * displacementScale + displacementBias);
        #endif`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${head}`)
      .replace(
        "#include <map_fragment>",
        /* glsl */ `
        float mMask = morphMask(vMapUv);
        vec4 sampledDiffuseColor = mix(texture2D(map, vMapUv), texture2D(tDiffuseB, vMapUv), mMask);
        diffuseColor *= sampledDiffuseColor;`,
      )
      .replace(
        "#include <alphamap_fragment>",
        /* glsl */ `
        float aMix = mix(texture2D(alphaMap, vAlphaMapUv).g, texture2D(tAlphaB, vAlphaMapUv).g, mMask);
        /* the photographs are cropped at the sides: fade there instead of showing a hard edge */
        float sideFade = smoothstep(0.0, 0.07, vAlphaMapUv.x) * (1.0 - smoothstep(0.93, 1.0, vAlphaMapUv.x));
        diffuseColor.a *= aMix * sideFade * uEnter;`,
      )
      .replace(
        "#include <normal_fragment_maps>",
        /* glsl */ `
        #ifdef USE_NORMALMAP_TANGENTSPACE
          vec3 mapN = mix(texture2D(normalMap, vNormalMapUv), texture2D(tNormalB, vNormalMapUv), mMask).xyz * 2.0 - 1.0;
          mapN.xy *= normalScale;
          normal = normalize(tbn * mapN);
        #endif`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        /* glsl */ `
        #include <emissivemap_fragment>
        /* a thin lime glow rides the edge of the morph */
        float edgeGlow = 1.0 - abs(2.0 * mMask - 1.0);
        totalEmissiveRadiance += uAccent * pow(edgeGlow, 3.0) * 0.55 * diffuseColor.a;`,
      );
  };

  const SEG = coarse ? 72 : 128;
  const geometry = new THREE.PlaneGeometry(1, ASPECT, SEG, Math.round(SEG * ASPECT));
  const mesh = new THREE.Mesh(geometry, material);
  scene.add(mesh);

  scene.add(new THREE.AmbientLight(0xffffff, 2.35));
  const key = new THREE.DirectionalLight(0xfff3e0, 1.35);
  key.position.set(-0.7, 0.9, 1);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xbfeee4, 0.55);
  fill.position.set(0.9, -0.2, 0.7);
  scene.add(fill);

  // ---- layout: 1 world unit = 1 css pixel at the plane, bust anchored to the bottom edge ----
  let W = 1;
  let H = 1;
  let planeW = 1;
  let planeH = 1;
  const layout = () => {
    const rect = host.getBoundingClientRect();
    W = Math.max(1, Math.round(rect.width));
    H = Math.max(1, Math.round(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    renderer.setPixelRatio(dpr);
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.position.set(0, 0, H / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
    camera.far = camera.position.z * 3;
    camera.updateProjectionMatrix();
    // tall enough to fill the section on desktop; on a phone the width decides, so the shoulders run off the sides
    planeW = Math.min((H * 1.02) / ASPECT, W < 700 ? W * 1.5 : W * 0.82);
    planeH = planeW * ASPECT;
    mesh.scale.setScalar(planeW);
    mesh.position.set(0, -H / 2 + planeH / 2 - planeH * 0.012, 0);
  };
  layout();

  // ---- pointer: tilt + trail ----
  const tilt = { x: 0, y: 0, tx: 0, ty: 0 };
  let last: { x: number; y: number; t: number } | null = null;
  let trailUntil = 0;
  let down: { x: number; y: number } | null = null;
  const paintAt = (cx: number, cy: number, speed: number) => {
    const rect = host.getBoundingClientRect();
    const wx = cx - rect.left - W / 2;
    const wy = H / 2 - (cy - rect.top);
    const u = (wx - mesh.position.x) / planeW + 0.5;
    const v = (wy - mesh.position.y) / planeH + 0.5;
    if (u < -0.1 || u > 1.1 || v < -0.1 || v > 1.1) return;
    const px = u * TW;
    const py = (1 - v) * TH;
    const r = (0.07 + Math.min(speed, 2.2) * 0.045) * TW;
    const g = tctx.createRadialGradient(px, py, 0, px, py, r);
    g.addColorStop(0, "rgba(255,255,255,0.95)");
    g.addColorStop(0.55, "rgba(255,255,255,0.5)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    tctx.globalCompositeOperation = "lighter";
    tctx.fillStyle = g;
    tctx.beginPath();
    tctx.arc(px, py, r, 0, Math.PI * 2);
    tctx.fill();
    trailUntil = performance.now() + 4200;
    wake();
  };
  const onMove = (e: PointerEvent) => {
    const rect = host.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    if (!reduced && (e.pointerType !== "touch" || down)) {
      tilt.tx = THREE.MathUtils.clamp(nx, -1, 1);
      tilt.ty = THREE.MathUtils.clamp(ny, -1, 1);
    }
    if (!reduced) {
      const now = performance.now();
      const speed = last
        ? Math.hypot(e.clientX - last.x, e.clientY - last.y) / Math.max(1, now - last.t)
        : 0;
      if (e.pointerType !== "touch" || down) paintAt(e.clientX, e.clientY, speed);
      last = { x: e.clientX, y: e.clientY, t: now };
    }
    wake();
  };
  const onDown = (e: PointerEvent) => {
    down = { x: e.clientX, y: e.clientY };
  };
  const onUp = (e: PointerEvent) => {
    // a tap (no drag) on the bust switches person, like a click on desktop
    if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 8 && e.target === canvas)
      toggleFace();
    down = null;
    if (e.pointerType === "touch") {
      tilt.tx = 0;
      tilt.ty = 0;
      last = null;
    }
  };
  // the browser took the gesture over (a vertical scroll): never count that as a tap
  const onCancel = () => {
    down = null;
    tilt.tx = 0;
    tilt.ty = 0;
    last = null;
  };
  const onLeave = () => {
    tilt.tx = 0;
    tilt.ty = 0;
    last = null;
  };
  host.addEventListener("pointermove", onMove, { passive: true });
  host.addEventListener("pointerdown", onDown, { passive: true });
  host.addEventListener("pointerup", onUp, { passive: true });
  host.addEventListener("pointerleave", onLeave, { passive: true });
  host.addEventListener("pointercancel", onCancel, { passive: true });

  // ---- automatic morph: hold, sweep to the other person, hold, sweep back ----
  let target: 0 | 1 = 0;
  let phase = 0; // seconds into the current hold
  let sweeping = false;
  const HOLD = 3.4;
  const SWEEP = 2.6;
  const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  let sweepFrom = 0;
  let sweepT = 0;
  let sweepDuration = SWEEP;
  const startSweep = (to: 0 | 1, fast = false) => {
    sweepFrom = uniforms.uAuto.value;
    target = to;
    opts.onFace?.(to);
    sweepT = 0;
    sweeping = true;
    sweepDuration = fast ? 0.01 : SWEEP;
    wake();
  };
  function toggleFace() {
    startSweep(target === 0 ? 1 : 0, reduced);
    phase = 0;
  }

  // ---- loop (sleeps when nothing is moving) ----
  const clock = new THREE.Clock();
  let raf = 0;
  let running = false;
  let enterAt = performance.now() + 150; // the page's own wipe-in happens first
  function wake() {
    if (running || disposed) return;
    running = true;
    clock.getDelta();
    raf = requestAnimationFrame(frame);
  }
  function frame() {
    if (disposed) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    const now = performance.now();
    uniforms.uTime.value += dt;

    // entrance: the bust rises out of depth while the wipe clears
    const enterT = THREE.MathUtils.clamp((now - enterAt) / 1300, 0, 1);
    const e = 1 - Math.pow(1 - enterT, 4);
    uniforms.uEnter.value = reduced ? 1 : e;
    const enterScale = reduced ? 1 : 0.9 + 0.1 * e;
    mesh.scale.setScalar(planeW * enterScale);
    mesh.position.y = -H / 2 + (planeH * enterScale) / 2 - planeH * 0.012;

    // idle drift keeps the relief alive when the pointer is still
    const drift = reduced ? 0 : Math.sin(uniforms.uTime.value * 0.55) * 0.012;
    tilt.x += (tilt.tx - tilt.x) * Math.min(1, dt * 4);
    tilt.y += (tilt.ty - tilt.y) * Math.min(1, dt * 4);
    const range = W < 768 ? 0.1 : 0.16;
    mesh.rotation.y = tilt.x * range + drift;
    mesh.rotation.x = (W < 768 ? 0 : tilt.y * 0.06) + drift * 0.6;

    // automatic sweep
    if (!reduced && !sweeping) {
      phase += dt;
      if (phase > HOLD) {
        phase = 0;
        startSweep(target === 0 ? 1 : 0);
      }
    }
    if (sweeping) {
      sweepT += dt / sweepDuration;
      const k = Math.min(sweepT, 1);
      uniforms.uAuto.value = sweepFrom + (target - sweepFrom) * ease(k);
      if (k >= 1) sweeping = false;
    }

    // the trail fades back to black
    const trailLive = now < trailUntil;
    if (trailLive) {
      tctx.globalCompositeOperation = "source-over";
      tctx.fillStyle = "rgba(0,0,0,0.045)";
      tctx.fillRect(0, 0, TW, TH);
      trailTex.needsUpdate = true;
    } else if (trailTex.userData.dirty) {
      tctx.globalCompositeOperation = "source-over";
      tctx.fillStyle = "#000";
      tctx.fillRect(0, 0, TW, TH);
      trailTex.needsUpdate = true;
    }
    trailTex.userData.dirty = trailLive;

    if (visible && !document.hidden) renderer.render(scene, camera);

    const settled =
      enterT >= 1 &&
      !sweeping &&
      !trailLive &&
      Math.abs(tilt.x - tilt.tx) < 0.001 &&
      Math.abs(tilt.y - tilt.ty) < 0.001;
    // keep running while the automatic cycle (or idle drift) is live; sleep otherwise
    if (!visible || document.hidden || (settled && reduced)) {
      running = false;
      return;
    }
    raf = requestAnimationFrame(frame);
  }

  const ro = new ResizeObserver(() => {
    layout();
    wake();
  });
  ro.observe(host);
  const onVis = () => {
    if (!document.hidden) wake();
  };
  document.addEventListener("visibilitychange", onVis);
  canvas.addEventListener("webglcontextlost", (ev) => {
    ev.preventDefault();
    opts.onFail(new Error("WebGL context lost"));
  });

  enterAt = performance.now() + 150;
  renderer.compile(scene, camera);
  wake();
  opts.onReady();

  return {
    dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerdown", onDown);
      host.removeEventListener("pointerup", onUp);
      host.removeEventListener("pointerleave", onLeave);
      host.removeEventListener("pointercancel", onCancel);
      [aD, aDep, aN, aA, bD, bDep, bN, bA, trailTex].forEach((t) => t.dispose());
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    },
    setReducedMotion(r) {
      reduced = r;
      if (r) {
        tilt.tx = tilt.ty = 0;
        if (sweeping) {
          sweeping = false;
          uniforms.uAuto.value = target;
        }
      }
      wake();
    },
    toggleFace,
    setVisible(v) {
      visible = v;
      if (v) wake();
    },
  };
}
