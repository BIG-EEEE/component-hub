# Decisions

| # | Decision | Why |
|---|---|---|
| D-01 | **Next.js 16 (App Router), not Vite.** | The same app must run on Vercel or on a VPS. Next deploys to Vercel with no setup, runs as a standalone Node build on a VPS, pre-renders component pages for search engines, and can host the MCP endpoint as a route. A Vite single-page app would have needed a separate server for the MCP endpoint and gives no pre-rendering. |
| D-02 | **Monorepo shaped like Keel AI** (`apps/`, `packages/`, `docs/`, `infrastructure/`, `tests/`, `scripts/verify.mjs`). | The owner asked for Keel AI's structure. Only `contracts` is shared between parts, nothing is called complete on a build alone, and one script prints one table of checks. |
| D-03 | **Exact ports with the original licence, not rewrites.** | The goal is the real components. easyui is MIT, so its sources are copied unchanged with the licence text and the author shown on every page. |
| D-04 | **Pick the best, do not copy everything.** | 40 of easyui's 131 are in: the ones with the strongest visual and interaction quality that stand alone. Magic UI and 21st will be curated the same way. |
| D-05 | **21st.dev components are checked one by one.** | Each has its own author and licence. Only reusable ones go in, each with its author credited. |
| D-06 | **marked.dev is a refs source, not a code source.** | Its refs are videos and screens of other makers' work with credits and links, and no code. They will appear as a credited shelf that links out, never re-hosted. |
| D-07 | **louisnguyen.co is studied, not cloned.** | It is one person's portfolio. Its tone and rhythm informed the design; its layout, copy and images are not used. |
| D-08 | **Omnistore is a place to take components from, not a nav section.** | The owner's correction. Its clothing-line components will join the main list like any other, credited on their own page. |
| D-09 | **Dark first, flat, no shadows.** | The owner asked for a clean dashboard with no unnecessary shadows. Surfaces are separated by a tone step or a 1px line; the shadow tokens are `none`. Ported components keep their own internal effects. |
| D-10 | **Design tokens use easyui's names.** | The ported components then inherit our themes unchanged. |
| D-11 | **One data hue.** | Colour goes on data and the single primary action only. The chrome is neutral. |
| D-12 | **Motion follows Emil Kowalski's rules.** | Strong ease-out for enters (`cubic-bezier(.23,1,.32,1)`), drawer curve for sheets, 120 to 220 ms for UI, `scale(.97)` on press, 40 ms stagger on grids, no animation on keyboard-initiated actions (the palette opens instantly), a reduced-motion path for everything. |
| D-13 | **Cards mount demos lazily and keep them `inert`.** | 40 live demos on one page would be heavy, and focusable controls inside a link card are an accessibility fault. |
| D-14 | **`/r/<slug>.json` is shadcn-compatible.** | `npx shadcn@latest add <site>/r/<slug>.json` then works against our own site with no custom tooling. |
| D-15 | **The study material stays local.** | Captures of the five sites are third-party. Only the written study (`docs/study/STUDY.md`) is tracked. |
| D-16 | **NexxBuild is replaced only on an explicit go.** | The owner said the new design replaces NexxBuild on its domain. NexxBuild is live and a second person's AI also deploys there, so the new site is built and reviewed locally first and goes live as a new release with the old one kept for rollback. Nothing has been deployed. |
| D-17 | **Animation libraries become original components, not copies.** | The owner shared a list of 18 GitHub repositories (animation, 2D and 3D engines). Most are engines, editors or desktop tools and cannot be a web component. Five MIT-licensed web libraries were used to build five original components: anime.js (Stagger Ripple), three.js (Wire Globe), Proton (Particle Burst), Konva (Drag Stack), two.js (Morph Shape). Blender is GPL, Godot and Manim and Motion Canvas are not web components, and the truncated Remotion name matched repositories with no licence. Each page credits the library. |
