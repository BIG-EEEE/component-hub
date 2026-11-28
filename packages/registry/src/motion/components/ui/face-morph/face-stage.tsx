"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { founders } from "./people";
import type { FaceScene } from "./face-scene";

const urls = (k: "a" | "b") => ({
  diffuse: `/about/${k}-diffuse.webp`,
  depth: `/about/${k}-depth.webp`,
  normal: `/about/${k}-normal.webp`,
  alpha: `/about/${k}-alpha.webp`,
});

/**
 * Client half of the About hero. It owns the <canvas>, a static poster that shows instantly (and is
 * the whole experience if WebGL is missing), and the controls. The morph never pauses (owner decision);
 * visitors who ask for reduced motion get a still bust and a "Switch portrait" button instead.
 *
 * The pointer host is the hero section itself (`[data-about-host]`), so moving anywhere across the
 * hero tilts the bust and paints the reveal trail.
 */
export function FaceStage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<FaceScene | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  const [reduced, setReduced] = useState(false);
  const [fallbackB, setFallbackB] = useState(false);
  // Lando's "tap to lock" (phones and tablets): freeze the page so a finger plays with the portraits instead of scrolling
  const [locked, setLocked] = useState(false);
  const [who, setWho] = useState<0 | 1>(0);

  // follow the visitor's motion preference live
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => {
      setReduced(mq.matches);
      sceneRef.current?.setReducedMotion(mq.matches);
    };
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = canvas?.closest<HTMLElement>("[data-about-host]");
    if (!canvas || !host) return;
    let cancelled = false;
    let io: IntersectionObserver | undefined;

    import("./face-scene")
      .then(({ createFaceScene }) =>
        createFaceScene({
          canvas,
          host,
          a: urls("a"),
          b: urls("b"),
          reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
          onFace: (f) => !cancelled && setWho(f),
          onReady: () => !cancelled && setStatus("ready"),
          onFail: () => !cancelled && setStatus("failed"),
        }),
      )
      .then((scene) => {
        if (cancelled) {
          scene.dispose();
          return;
        }
        sceneRef.current = scene;
        io = new IntersectionObserver(
          (entries) => scene.setVisible(entries.some((e) => e.isIntersecting)),
          { threshold: 0.01 },
        );
        io.observe(host);
      })
      .catch(() => !cancelled && setStatus("failed"));

    return () => {
      cancelled = true;
      io?.disconnect();
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, []);

  // without WebGL the two portraits simply cross-fade (still stoppable, still skipped when motion is reduced)
  useEffect(() => {
    if (status !== "failed" || reduced) return;
    const id = window.setInterval(() => setFallbackB((v) => !v), 4500);
    return () => window.clearInterval(id);
  }, [status, reduced]);

  useEffect(() => {
    if (!locked) return;
    const host = canvasRef.current?.closest<HTMLElement>("[data-about-host]");
    const html = document.documentElement;
    const prev = { overflow: html.style.overflow, overscroll: html.style.overscrollBehavior };
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    html.style.overflow = "hidden";
    html.style.overscrollBehavior = "none";
    if (host) host.style.touchAction = "none";
    // iOS Safari still scrolls under overflow:hidden unless the touch is cancelled outright
    const stop = (e: TouchEvent) => e.preventDefault();
    document.addEventListener("touchmove", stop, { passive: false });
    return () => {
      document.removeEventListener("touchmove", stop);
      html.style.overflow = prev.overflow;
      html.style.overscrollBehavior = prev.overscroll;
      if (host) host.style.touchAction = "";
    };
  }, [locked]);

  const switchPerson = useCallback(() => {
    if (status === "failed") setFallbackB((v) => !v);
    else sceneRef.current?.toggleFace();
  }, [status]);

  const posterCls =
    "about-poster pointer-events-none absolute bottom-0 left-1/2 max-w-none -translate-x-1/2 select-none";
  const ready = status === "ready";
  const shown = status === "failed" ? (fallbackB ? 1 : 0) : who;
  const person = founders[shown] ?? { name: "", title: "" };

  return (
    <>
      {/* The portraits, one stacked on the other. Decorative: the page heading and the controls carry the meaning. */}
      <div aria-hidden="true" className="absolute inset-0 z-10">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/about/a-cut.webp"
          alt=""
          width={1024}
          height={860}
          fetchPriority="high"
          decoding="async"
          className={`${posterCls} about-poster-in transition-opacity duration-[1100ms] ease-out ${
            ready
              ? "opacity-0 delay-[900ms]"
              : status === "failed" && fallbackB
                ? "opacity-0"
                : "opacity-100"
          }`}
        />
        {status === "failed" && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src="/about/b-cut.webp"
            alt=""
            width={1024}
            height={860}
            decoding="async"
            className={`${posterCls} transition-opacity duration-[1400ms] ease-in-out ${fallbackB ? "opacity-100" : "opacity-0"}`}
          />
        )}
        <canvas
          ref={canvasRef}
          className={`absolute inset-0 size-full ${locked ? "touch-none" : "touch-pan-y"} transition-opacity duration-500 ${ready ? "opacity-100" : "opacity-0"}`}
          style={{ pointerEvents: ready ? "auto" : "none" }}
        />
      </div>

      {/* Who is showing. The box is exactly as wide as the words (it re-mounts and fades in when the morph reaches the
          other person) and is announced politely so a screen reader hears the change. */}
      <div className="pointer-events-none absolute inset-x-0 bottom-[4.75rem] z-30 flex justify-center px-4 min-[62rem]:bottom-6" role="status" aria-live="polite">
        <p
          key={shown}
          className="about-caption flex w-fit max-w-full flex-col items-center rounded-2xl border border-foreground/15 bg-background/60 px-4 py-2 text-center leading-tight backdrop-blur-md"
        >
          <span className="flex items-center gap-2">
            <span className="font-display text-[1.05rem] font-bold text-foreground">{person.name}</span>
            <span className="rounded-full bg-accent px-2 py-0.5 text-[0.62rem] font-bold tracking-wide text-accent-foreground uppercase">Co-founder</span>
          </span>
          <span className="text-[0.78rem] font-medium text-muted-foreground">{person.title}</span>
        </p>
      </div>

      {/* Phones and tablets: the lock switch (hidden from 992px up, where the mouse needs no help) */}
      <div className="absolute inset-x-0 bottom-3 z-30 flex justify-center min-[62rem]:hidden">
        <button
          type="button"
          role="switch"
          aria-checked={locked}
          onClick={() => setLocked((v) => !v)}
          aria-label={locked ? "Page locked: tap to scroll again" : "Lock the page so you can play with the portraits"}
          className="relative inline-flex h-11 min-w-[11.5rem] items-center gap-2.5 overflow-hidden rounded-full border border-foreground/25 bg-background/70 pr-5 pl-3.5 text-label font-semibold text-foreground backdrop-blur-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 shrink-0 fill-none stroke-current" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            {locked ? <><rect x="3" y="7" width="10" height="7" rx="1.6" /><path d="M5.2 7V5a2.8 2.8 0 0 1 5.6 0v2" /></> : <><rect x="3" y="7" width="10" height="7" rx="1.6" /><path d="M5.2 7V5a2.8 2.8 0 0 1 5.4-1" /></>}
          </svg>
          <span className="relative h-5 flex-1 overflow-hidden text-left">
            <span aria-hidden="true" className={`absolute inset-0 transition-transform duration-300 ease-out ${locked ? "-translate-y-full" : "translate-y-0"}`}>Tap to lock</span>
            <span aria-hidden="true" className={`absolute inset-0 text-highlight transition-transform duration-300 ease-out ${locked ? "translate-y-0" : "translate-y-full"}`}>Locked · tap to scroll</span>
          </span>
        </button>
      </div>

      {/* The only other control. Everyone can also tap or click the bust. It is shown to people who asked for
          reduced motion (they get no automatic morph) and appears for keyboard users when focused. */}
      <div className="absolute inset-x-0 bottom-4 z-30 flex justify-center px-4 md:bottom-6">
        <button
          type="button"
          onClick={switchPerson}
          className={
            reduced || status === "failed"
              ? "inline-flex h-11 items-center gap-2 rounded-full bg-accent px-5 text-label font-semibold text-accent-foreground transition-transform hover:-translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              : "sr-only focus-visible:not-sr-only focus-visible:inline-flex focus-visible:h-11 focus-visible:items-center focus-visible:gap-2 focus-visible:rounded-full focus-visible:bg-accent focus-visible:px-5 focus-visible:text-label focus-visible:font-semibold focus-visible:text-accent-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          }
        >
          Switch portrait
          <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5 fill-none stroke-current" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M2 5h11l-3-3M14 11H3l3 3" />
          </svg>
        </button>
      </div>
    </>
  );
}
