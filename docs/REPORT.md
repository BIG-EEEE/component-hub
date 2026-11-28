# Session report: everything done (2026-11-28)

Hand-off for the owner's prompt agent. It lists everything that was done in this session, in order, including mistakes, workarounds, things left undone and things that were not verified. Nothing here has been deployed or pushed.

Model: Claude Sonnet 5.5 in Claude Code on Windows 11. Working directory at the start: `C:\Users\USER`. Project built at `C:\Users\USER\Projects\Apps\component-hub`.

---

## 0. The short version

- A new project, **Component Hub**, exists at `C:\Users\USER\Projects\Apps\component-hub`. It is a Next.js 16 portfolio that looks like a SaaS dashboard and works as a marketplace of UI components. 40 components from easyui are live with source, install command, author and licence.
- It is laid out like Keel AI: `apps/`, `packages/`, `docs/`, `infrastructure/`, `tests/`, `scripts/verify.mjs`.
- It runs locally only: dev on `http://127.0.0.1:3101`, production build on `http://127.0.0.1:3100`.
- `node scripts/verify.mjs` passes 8 of 8 checks; the production build generates 45 pages; the smoke test passes 7 of 7.
- **Not built:** the MCP server, Magic UI components, 21st components, Omnistore clothing components, the marked.dev refs shelf, deployment, NexxBuild replacement.
- Nothing was deployed, pushed or changed on the VPS or on GitHub.

---

## 1. What the owner asked for (in order)

1. How much storage Vercel gives.
2. Load six skills (emil-design-eng, design-taste-frontend, ui-ux-pro-max, web-designer, app-designer, reverse-engineer-anything) and use REA extensively on five sites (easyui.site, marked.dev, 21st.dev, magicui.design, louisnguyen.co). Build a portfolio that looks like a SaaS dashboard and works as a marketplace of components, port components from all the sites plus Omnistore's clothing-line components, add an MCP server so other developers' coding agents can use it, and explain hosting if the owner's KVM VPS were not used.
3. Use REA to copy the sites exactly; connect to the VPS; drop the NexxBuild design and use this one.
4. "We will use nexxbuild. We will drop what is there and use this new design." Also load graphify to control memory.
5. Compact memory.
6. Update all skills, MCPs and sites from the owner's git, excluding the artcraft products.
7. Study the five sites extensively before building. Then "go": build the first shell, very clean, flat, no unnecessary shadows, good typography and animation.
8. "Use REA for all the sites; I want the option of Vercel if I do not use the VPS."
9. "marked.dev is a components site too. Select the best from all five."
10. "Do not deploy yet, show me in the browser."
11. "Why is Omnistore in the nav? I only said take the components from there."
12. "Server is down. Fix the rough ones. Use Keel AI's structure. Give me a full report."

---

## 2. Answers and advice given

- **Vercel storage:** given from memory and flagged as needing a check: Hobby plan has about 1 GB of Blob storage and 10 GB transfer a month; deployment size limits of a few hundred MB to about 1 GB; function size about 250 MB unzipped; databases come from Marketplace providers with their own limits. Not verified against the live Vercel docs.
- **Hosting advice:** with the KVM VPS (Ubuntu, nginx and Node are already there) run the standalone build behind nginx; without it use Vercel (free tier is for non-commercial use) plus a domain from Cloudflare or Namecheap, and Supabase free tier for any data. The app was then built to run on either with no change.
- **Licensing position stated up front:** Magic UI and shadcn are MIT; easyui is MIT; 21st.dev components each have their own author and licence and are checked one by one; marked.dev patterns only; louisnguyen.co is studied for tone but not cloned (one person's portfolio). The owner asked twice for "exact copies"; the position held: exact ports only where the licence allows, and never a clone of a personal portfolio.

---

## 3. The VPS (read-only)

Connected over SSH to `168.231.112.55` with key `~/.ssh/nexxbuild_vps`. **Nothing was changed.**

- Ubuntu, kernel 7.0.0-34, up 5 weeks. Disk 96 GB (17 GB used, 79 GB free). RAM 7.7 GB.
- `nginx` and `node` (`/usr/local/bin/node`) installed. No Docker, PM2 or Caddy.
- `/srv`: `akanadehye`, `nexxbuild`, `nexxbuild-cms`, `portfolio`.
- nginx site files: `nexxbuild`, `nexxbuild-admin`, `nexxbuild-cms-local`, `portfolio`, `zz-akanadehye`.
- Live NexxBuild release: `/srv/nexxbuild/releases/20261112T230606Z` (current symlink).
- Listening: 80, 443, and 127.0.0.1:3000.
- **Not looked at:** what `/srv/portfolio` and `portfolio.conf` are. They exist and are not part of this work.
- **NexxBuild decision:** the owner said NexxBuild's design is dropped and this one replaces it on the NexxBuild domain. Not executed. Reasons for waiting: NexxBuild is live; per earlier memory a second person's AI also deploys to that VPS and has overwritten a release before; the new site must be built, reviewed and deployed as a new release folder with the old release kept for rollback. A deploy needs an explicit go and a fresh permission approval.
- Templates for the VPS are in `infrastructure/` (nginx, systemd, README). They are untested and unapplied.

---

## 4. Research on the five sites (REA and crawl)

### 4.1 Tools and set-up
- REA CLI 6.7.0 (`rea`) and the REA MCP tools. The REA MCP `analyze_web_bundle` rejects `include_script_sources: false`; it must be true.
- Isolated Chrome started with `--remote-debugging-port=9333` and profile `%TEMP%\rea-chrome-9333`. A first attempt on port 9222 hit an existing Chrome that holds the owner's own tabs (OmniStore on 127.0.0.1:5174, an Apple store page, nothing.tech); **those tabs were not touched.**
- `rea inspect-web-page` captures were saved for all five sites to `docs/study/raw/rea/<site>.capture.json` (a `{ok, data}` envelope). `rea export-web-scripts` only accepts the unwrapped evidence, so `<site>.evidence.json` files were made and scripts exported to `<site>-scripts/`.
- Stylesheets and fonts were downloaded to `docs/study/raw/css` and `docs/study/raw/fonts`.
- A crawler (`docs/study/raw/tools/dossier.mjs`) uses `playwright-core` from the web-designer skill folder over CDP to visit pages, take full-page screenshots at 1440 and 390, and record computed styles, headings, nav, sections, buttons, cards, inputs, running animations and libraries. Output: `docs/study/raw/dossier/<site>/`.
- Pages crawled: easyui `/`, `/sponsors`, `/components`, `/components/butterfly`, `/skill`, `/components/interactive-area-chart`, `/docs/introduction`; marked `/`, `/explore`, `/collections`, `/mcp`, `/sponsor`, `/sponsor/apply`, a `/ref/<id>` page, `/changelog`; 21st `/`, `/pricing`, `/community/components`, `/community/components/s/hero` and several component detail pages; magicui `/`, `/docs/components`, `/showcase`, `/showcase/anara`; louisnguyen `/` and `/prototype`.
- **Limits:** about a dozen of the 30+ screenshots were actually looked at; the Magic UI docs component page was not captured; the marked `/ref` page and louisnguyen `/prototype` were not viewed.

### 4.2 Findings (full text in `docs/study/STUDY.md`)
- **easyui.site** (React, Vite, Tailwind v4): white, Geist and JetBrains Mono, huge tight display headline, 28 px flat grey cards with live components, Preview / Usage / Code tabs, CLI / Manual install toggle, API reference table, ships `/llms.txt`.
- **marked.dev** (Next.js): dark, Inter, a full custom token set (a radius per element type), two-tone headings, 1 px inset rings instead of shadows, masonry of looping previews with author credit, an MCP page that is the template for ours, 30+ hand-written keyframes with mostly `ease-out`.
- **21st.dev** (Next.js, shadcn tokens in oklch): light with blue blobs, General Sans and Geist Mono, count tabs and category pills, detail pages with author, Copy prompt, metadata table and "More by this author"; the richest easing vocabulary (`cubic-bezier(.22,1,.36,1)`, `(.32,.72,0,1)`, `(.16,1,.3,1)`).
- **magicui.design** (Next.js, shadcn): white, big headline, showcase carousel, tweet masonry, ⌘K search, GitHub stars; MIT components.
- **louisnguyen.co** (hand-written HTML and CSS, about 30 KB): tiny centred column, long stack of real product screens in rounded frames, glass pill nav, slow 420 to 900 ms entrances.
- **marked.dev refs contain no code.** The marked MCP (`search_explore`, read-only, 3 results) returns videos and posters of other makers' work with author, handle, source URL and a marked.dev link. Decision: show them as a credited shelf that links out; never re-host.

---

## 5. Memory work

- **Project memory note** `project_component_marketplace_portfolio_2026_11_28.md` was written early in the session and indexed. **It is now out of date** (it still says Vite and recon only). It must be updated to: Next.js 16 monorepo, built locally, Keel-style layout, the open items in section 12.
- **graphify** (`graphify` skill) was run over the memory folder (`C:\Users\USER\.claude\projects\C--Users-USER\memory`, 100 files). Output is in `C:\Users\USER\.claude\memory-graph\graphify-out\` (`graph.html`, `graph.json`, `GRAPH_REPORT.md`). Five subagents did the semantic extraction (one per 20 files). Their node IDs were inconsistent and 37 edges pointed at missing nodes, so a script gave every note one canonical node, repointed 36 of those edges, dropped 1, and added 124 `[[link]]` edges read directly from the notes. Result: 515 nodes, 998 edges, 24 communities, no dangling edges. The agents' "inferred" similarity edges are guesses. The graph predates the compaction below and was not refreshed.
- **MEMORY.md compaction:** the index was 22,398 bytes (limit about 24.4 KB). Rewritten to 12,559 bytes: grouped under headings, one short line per note, all 99 pointers kept, all warnings kept (OTP_DISABLED on in NexxBuild production, the real-client site demo.e-data.shop, the Qavero data-loss lesson, the Paystack key bug). A script confirmed 99 of 99 notes indexed and 0 dead links. Backup: `C:\Users\USER\.claude\memory-graph\MEMORY.md.bak-2026-11-28`. The new NexxBuild heading records that the owner decided to replace its design.
- No memory note file other than the marketplace note was created or edited.

---

## 6. Updates (skills, MCPs, sites, git)

- GitHub account `BIG-EEEE` (via `gh`): 40 repositories. Excluded as "artcraft products" (the owner chose the whole family): artcraft, artcraft-services, cadcraft, wordcraft, gridcraft, vectorcraft, photocraft, lightcraft, pdfcraft, filmcraft, effectcraft, designcraft, soundcraft, deckcraft, craft-fonts, craft-launcher, craft-libs (17).
- Local repositories checked against GitHub: **none was behind**, so nothing was pulled. Local-only work found (not pushed, because the owner had only said some sites are in git): KMD-Agency (4 unpushed commits, 22 changed files), KMD-Platform (4 unpushed, 2 changed), KMD-Docs-Pro (15 changed), afrimall (15 changed, on `content-v2` which GitHub does not have), cadence-admin-portal (8 changed), keel-ai (4 changed). Branches with no upstream: openverse `feature/m2-audio-ingestion`, cadence-admin-ecommerce `feature/preorder-shipping-moq-tour`.
- Not on this machine: church-app (probably the `Desktop\glass-dock-nav` folder), cadence-storefront, photonnic, SocietyPro, nextjs-boilerplate. `Backups/bizma` and `Projects/NexxBuild` are not git repositories.
- Plugins: `brag` 0.5.0 to 0.6.0 and `vercel-plugin` 0.54.1 to 0.57.1 (restart Claude Code to apply); `ecc` already latest (2.2.3). Synced plugins update by themselves. Standalone skills in `~/.claude/skills` have no update source and were not touched.
- MCP: 8 servers connected (Gmail, Google Drive, Framer, Mobbin, WordPress.com, Claude Docs, chrome-devtools, marked). About 20 from synced plugins need the owner to sign in (Slack, Linear, Notion, Figma, and others); not possible for the assistant.

---

## 7. The build

### 7.1 Stack and why
Next.js 16.4.6 (App Router, Turbopack), React 19, Tailwind v4, Framer Motion 14, lucide-react, Geist fonts, TypeScript. Changed from the first plan (Vite) after the owner asked for a Vercel option; see `docs/decisions.md` D-01.

### 7.2 Design direction (from the study and the skills)
Dark first with a true light theme; flat surfaces separated by a tone step or a 1 px line; shadow tokens set to `none`; one data hue; Geist for text and mono for labels; one large size and a small set of text sizes; Emil Kowalski's motion rules (strong ease-out, 120 to 220 ms UI, `scale(.97)` on press, 40 ms stagger on grids, no animation on keyboard actions, reduced-motion path). The product mark is a monogram drawn in ink.

### 7.3 What was built
- **Shell:** labelled sidebar (product mark and name, Overview, Components, Sources with counts, MCP server, user row), 48 px top bar with a centred search that opens the ⌘K palette, GitHub link, theme toggle; mobile drawer.
- **Overview:** title row with the one finding and a primary action; stat strip (components, categories, licence, sources live) computed from the catalog; six live previews; "By source" bar list; MCP config card with copy.
- **Components:** category pills with counts, filter box, grid of live cards.
- **Component page:** breadcrumb, title, description, Preview / Usage / Code tabs (Usage shows the demo source; Code shows each source file with a file switcher and Copy), Install card (`npx shadcn@latest add <site>/r/<slug>.json`), dependencies, author / licence / category / source / original link, "More in <category>".
- **`/r/<slug>.json`:** shadcn-compatible registry item with the real file contents.
- **MCP page:** modelled on marked.dev's MCP page: four tool cards with tool-name chips, three steps, an `mcp.json` card, and a "Server in progress" label. The endpoint it names does not exist yet.
- **⌘K palette:** opens instantly (no animation), filters components and pages, arrow keys and Enter.
- **Preview component:** mounts each demo when it scrolls into view; in cards it sits inside an `inert` container (no focus inside a link card); some demos use a per-slug scale (`FIT`) so they do not clip.

### 7.4 The ported components
- Source: `C:\Users\USER\Desktop\easyui-components` (the 131 components saved earlier). easyui is MIT, copyright 2026 Suraj Maurya; licence text copied to `packages/registry/src/easyui/LICENSE`.
- A dependency walk found the exact closure of 201 files (previews, UI components, libs, types); external packages are only `framer-motion`, `lucide-react`, `clsx`, `tailwind-merge` and React. Files were copied unchanged, preserving the relative layout. Later, 12 more source files that the catalog names but the walk missed were copied (found by the new verify check).
- **The 40 picked:** activity-heatmap, advanced-data-table, ai-response, airport-matrix-clock, animated-number, animated-tabs, avatar-stack, bar-chart, command-menu, dynamic-island, donut-chart, expandable-search, floating-action-dock, funnel-chart, gooey-menu, glyph-matrix, interactive-area-chart, live-line-chart, liquid-toggle, mac-os-folder-cards, magnetic-button, morphing-dialog, morphing-mega-menu, notification-stack, otp-input, pill-navigation, pricing, profile-card, spotlight-card, stat-card, text-scramble-decoder, thinking-orb, wallet-card, stacked-cards, undo-toast, sheet, spotlight-search, stretch-switch, metric-hud, torque-dial. Categories: Charts & data, Navigation, Feedback, Inputs, Cards & display, Motion (assigned by keyword).
- Ported demos load external images from `images.unsplash.com`, allowed in `next.config.mjs`.

### 7.5 Restructure into the Keel AI layout
After the owner said "you see Keel AI's structure, I need it": Keel AI (`Projects/Apps/keel-ai`) is a monorepo (`apps/`, `packages/` with `contracts` as the only shared thing, `tests/e2e`, `infrastructure`, `scripts/verify.mjs`, `docs/`, `.github/workflows/ci.yml`, and a README with Status, What exists, Layout, Run it, Documents). The project was reshaped to match:

```
apps/hub                 Next.js site (@hub/web)
apps/mcp                 reserved
packages/registry        @hub/registry: ported sources, catalog, previews, source reader
packages/design-system   @hub/design-system: tokens.css
packages/contracts       @hub/contracts: JSON Schemas + fixtures
tests/e2e/smoke.mjs      smoke test
infrastructure           nginx + systemd templates + README
scripts/verify.mjs       one-table checks
docs                     architecture, decisions, status, study, REPORT
.github/workflows/ci.yml runs verify
```
npm workspaces; `transpilePackages`; `@source` so Tailwind scans the registry package; `outputFileTracingRoot` at the repository root. The owner may have meant Keel's dashboard UI structure rather than its repository structure; this was read as the repository layout. The Keel design preferences (BeDesk plus easyui, lime accent) were **not** applied; the hub accent is blue.

### 7.6 Contracts and checks
- Schemas: `catalog-item`, `registry-item`, `mcp-tools` (designed, unserved), plus a valid and an invalid fixture.
- `node scripts/verify.mjs`: 8 checks: both fixtures behave, every catalog item matches the contract (40 items), unique slugs, every item has source files and a preview and its licence, the previews map covers the catalog, no shadows in the shell, typecheck, and (without `--fast`) the production build. Result: all pass.
- `tests/e2e/smoke.mjs`: 7 checks against a running server (routes 200, an unknown component 404, a registry item with non-empty files, an unknown registry item 404): all pass.
- CI workflow written; never run (no git repository yet).

---

## 8. Verification results (honest)

- Production build: 45 pages generated, type-check clean.
- Screenshot scans (web-designer `shoot.mjs`): the shell passes after fixes. Remaining failures come from inside the ported demos: 10 to 11 px labels, low-contrast demo text, small "Dismiss" buttons, and a demo whose number is cut by its box at 390 px. Those are exact ports and were not edited.
- Looked at by eye: Overview (desktop), a component page (desktop), the shell in the owner's browser. Not looked at: the Components directory after its last change, light theme, the phone drawer, most of the 40 cards, the MCP page at desktop after styling.
- Not tested: `npx shadcn add` against the install route; the ⌘K palette and category filter interaction; deployment of any kind.

---

## 9. Problems hit and how they were handled

| Problem | Handling |
|---|---|
| A fact-forcing hook demanded stated facts before the first Bash, before each new file, and before destructive commands | Facts were stated each time (what, why, rollback, the owner's instruction). It added many round trips. |
| Bash tool rejected some long heredocs with "unexpected EOF while looking for matching '" | Files were written in smaller pieces or with the Write tool. Cause not isolated. |
| `npm install` collided with an earlier background install (ENOTEMPTY) | Waited for the stale install to finish, deleted only the half-written `node_modules/next` inside the project, reinstalled. |
| A stale `next start` on port 3100 kept serving the old build, so scans showed old text | Identified the process by port and stopped only that one. |
| Next dev blocked requests from `127.0.0.1` (client JavaScript never ran, previews stayed skeletons) | Added `allowedDevOrigins` to `next.config.mjs`. |
| Verify check found 12 catalog items without copied source | Copied from the easyui repo. |
| First scans showed contrast, sideways scroll on phones, focusable controls inside card links, too many text sizes, a placeholder owner name | Fixed: lighter muted tokens, `grid-cols-1` with shrinkable children, `inert` previews, collapsed type scale, owner set to "Emmanuel / @BIG-EEEE". |
| Omnistore listed as a source in the nav | Removed after the owner's correction. |

Destructive or stopping actions taken, all inside the new project or on its own servers: stopped the `next start` and `next dev` processes (ports 3100 and 3101) several times; removed `node_modules/next` (partial), `.next`, `next-env.d.ts`, the tsbuildinfo file; moved folders during the restructure. No file outside `component-hub`, the memory-graph folder, the memory index (with backup) and the temp scratch files was modified.

---

## 10. Where everything is

| What | Path |
|---|---|
| Project | `C:\Users\USER\Projects\Apps\component-hub` |
| Site | `apps/hub`; shell in `apps/hub/src/components/shell`; pages in `apps/hub/src/app` |
| Product name and owner | `apps/hub/src/site.config.ts` |
| Tokens | `packages/design-system/tokens.css` |
| Ported components and licence | `packages/registry/src/easyui` |
| Catalog and previews (generated) | `packages/registry/src/catalog.generated.ts`, `previews.generated.ts`; builder `packages/registry/scripts/build-catalog.mjs` (edit the `PICKS` list there) |
| Study | `docs/study/STUDY.md`; raw captures `docs/study/raw` (local only) |
| Screenshots | `shots/` (local only) |
| Memory graph | `C:\Users\USER\.claude\memory-graph\graphify-out` |
| MEMORY.md backup | `C:\Users\USER\.claude\memory-graph\MEMORY.md.bak-2026-11-28` |
| Omnistore (source for clothing components) | `C:\Users\USER\Music\omnistore` (`src/components/ui`, `src/data/clothing.js`) |
| easyui source | `C:\Users\USER\Desktop\easyui-components` |
| Keel AI (reference structure) | `C:\Users\USER\Projects\Apps\keel-ai` |

Commands: `npm install`; `npm run dev` (3101); `npm run build && npm run start` (3100); `node scripts/verify.mjs [--fast]`; `BASE_URL=http://127.0.0.1:3100 node tests/e2e/smoke.mjs`; `npm run catalog`.

Note: `next dev` writes an `AGENTS.md` at the repository root (advisory text from Next.js). The production server on 3100 serves the last build; rebuild to see recent edits there. Dev on 3101 hot-reloads.

---

## 11. Cost and process notes
A hook reported a running session cost of about 8.4 USD at one point, before the build began; the final figure is higher. About 30 screenshots and five extraction subagents (memory graph) were used. The context became very long; later steps were done without re-reading earlier files, so any claim above that was not re-verified is marked as such.

---

## 12. Open items and decisions needed from the owner

1. **Name and identity:** "Component Hub" and "Emmanuel / @BIG-EEEE" are placeholders in `site.config.ts`. Final product name, owner name, handle.
2. **Domain and host:** the NexxBuild domain per the owner; confirm the domain name, and Vercel or the VPS. Confirm the plan to deploy as a new release with the old one kept, given the second person's AI also deploys there.
3. **Accent colour:** blue now. Keel uses lime; easyui and marked use ink and white.
4. **Keel AI:** was the request the repository structure (done) or its dashboard design as well?
5. **Next ports:** Omnistore clothing components (clothing-rail, product-rail-gallery, animated-number, expandable-search, sheet); Magic UI picks (MIT); 21st picks (licence check each).
6. **marked.dev refs shelf:** build as credited links.
7. **MCP server:** build `/api/mcp` (streamable HTTP, stateless) with the four tools in `packages/contracts`; decide whether it needs any auth (current design: none, public data).
8. **Review each of the 40 cards** for clipping and add `FIT` entries.
9. **Create the git repository** for the project, run CI, and push (not done).
10. **Update the project memory note** and refresh the memory graph.
11. **Push the local-only work** in the six repositories listed in section 6, if wanted.
12. **Syntax highlighting** in the Code tab, light-theme review, mobile drawer review.

---

## 13. Addendum: the animation libraries list (later in the same session)

The owner sent a screenshot listing 18 GitHub repositories (names partly truncated) and asked to use them to get animation components and use some in the hub.

- **Resolved with the GitHub API:** motion-canvas/motion-canvas, motiondivision/motion, franciscop/ola, juliangarnier/anime, ManimCommunity/manim, jeremyckahn/shifty, jonobr1/two.js, airbnb/lottie-web, CreateJS/TweenJS, lume/lume, mattdesl/gifenc, konvajs/konva, blender/blender, mrdoob/three.js, godotengine/godot, BabylonJS/Babylon.js, drawcall/Proton. The first entry (remotion-dev/s...) is cut off in the screenshot; the Remotion repositories starting with s have no licence, so none was used.
- **Licences checked:** all MIT except Babylon.js (Apache-2.0) and Blender (GPL, not usable). Konva shows as unclassified on GitHub but its licence file is MIT.
- **Not usable as components:** Blender (desktop app, GPL), Godot (game engine), Manim (Python video renderer), Motion Canvas (editor), gifenc (encoder), lume (3D HTML elements, not used), plus number-tweening libraries (ola, shifty, TweenJS) that duplicate what the hub already has.
- **Built (original code, one library each):** Stagger Ripple (anime.js 4.5), Wire Globe (three.js 0.187), Particle Burst (proton-engine 7.1), Drag Stack (Konva 10.11), Morph Shape (two.js 0.8). They live in `packages/registry/src/motion`, appear in the catalog as source `motion`, category Motion, author Component Hub, MIT, each with a credit line. Catalog is now 45 components; verify passes 8 of 8.
- **Plumbing changed:** the catalog builder now loops over several source folders; the contract allows source `motion` and an optional `credit`; the source reader takes the source name; the detail page and install route read from the right folder and show the credit and the real original host.
- **Looked at in the browser:** all five pages. One bug (Morph Shape reading past its vertex list) was found and fixed. The production server on port 3100 predates these components until it is rebuilt; the dev server on 3101 shows them.
- **Not done:** Lottie (lottie-web is MIT but needs an animation file; none was authored), Babylon.js, a GIF recorder from gifenc, and any hover or drag testing by hand.
- **Dependencies added** to `@hub/registry`: animejs, three, proton-engine, konva, two.js, and @types/three.

---

## 14. Addendum: pushed to GitHub

The owner asked to deploy to git strategically. Done:

- Fixed first: the Morphing Dialog crash (demos expect a `component` prop with their catalog entry), nested links in cards (the card is now a box with one stretched link), and a favicon.
- Pre-flight before committing: 286 files, no file over 1 MB, a secret-pattern scan found nothing, the third-party study captures stay out (`docs/study/raw`, `shots`, `.taste` are ignored), `AGENTS.md` (written by `next dev`) is ignored.
- Ten commits, foundations first: workspace scaffold, design-system tokens, contracts, 40 easyui ports with their licence, five original motion components, the catalog builder and source reader, the hub app, verify/smoke/CI, infrastructure templates, docs.
- Repository: **github.com/BIG-EEEE/component-hub**, created **private**. Nothing was made public.
- First CI run on GitHub Actions passed (`npm ci`, then `node scripts/verify.mjs` with the production build, 43 s). GitHub warns that checkout and setup-node still target Node 20.
- Still not done: any deployment (Vercel, the VPS, NexxBuild), the MCP server, the Magic UI, 21st and Omnistore components, the marked.dev refs shelf.
