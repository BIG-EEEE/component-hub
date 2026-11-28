import { founders } from "./people";
import { FaceStage } from "./face-stage";

const WORD = "NEXXBUILD".split("");

/**
 * About opening, laid out from the owner's sketch: an "About us" pill, "WE ARE" and a huge NEXXBUILD,
 * with the people standing IN FRONT of the lettering (text behind, bust over it, so the middle letters
 * are partly hidden), shoulders running off the bottom edge into the sections that follow.
 *
 * Layers, back to front: lime glow, the lettering, the 3D bust (face-stage) and the controls. There is no
 * page-transition panel (owner decision): the letter rise is pure CSS, so it works before
 * any JavaScript loads and switch off for reduced-motion visitors.
 */
export function FaceMorphHero() {
  return (
    <section
      data-about-host
      aria-labelledby="about-title"
      className="about-hero relative isolate overflow-hidden"
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 z-0"
        style={{
          background:
            "radial-gradient(58% 52% at 50% 62%, color-mix(in srgb, var(--accent) 15%, transparent), transparent 72%)",
        }}
      />

      <div className="absolute inset-x-0 top-6 z-[5] flex justify-center md:top-8">
        <p className="about-rise inline-flex items-center gap-2 rounded-full border border-foreground/30 px-4 py-1.5 text-label font-semibold" style={{ ["--i" as string]: 0 }}>
          <span aria-hidden="true" className="size-1.5 rounded-full bg-accent" />
          About us
        </p>
      </div>

      <h1
        id="about-title"
        className="about-text absolute inset-x-0 z-[5] flex flex-col items-center text-center font-display font-bold uppercase"
      >
        <span className="sr-only">We are NexxBuild</span>
        <span
          aria-hidden="true"
          className="about-rise text-[clamp(1.5rem,3.6vw,3.4rem)] leading-none tracking-[0.04em]"
          style={{ ["--i" as string]: 2 }}
        >
          We are
        </span>
        <span
          aria-hidden="true"
          className="mt-[0.5vw] flex text-[clamp(3.4rem,15.6vw,17.5rem)] leading-[0.84] tracking-[-0.05em]"
        >
          {WORD.map((ch, i) => (
            <span key={i} className={`about-rise inline-block ${i >= 4 ? "text-highlight" : ""}`} style={{ ["--i" as string]: 3 + i }}>
              {ch}
            </span>
          ))}
        </span>
      </h1>

      <p className="sr-only">
        Portraits of {founders.map((p) => `${p.name}, ${p.role.toLowerCase()}`).join("; ")}.
      </p>
      <FaceStage />

    </section>
  );
}
