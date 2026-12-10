# Roadmap and audit (2026-11-28)

This is the first task of the product evolution brief: audit what exists, compare it with the docs, and plan the work. The product was named Component Hub when this was written; it is now **NexxBuild Hub** (see the rename note in `status.md`). Nothing here has been deployed or pushed.

Status labels: **Built and verified**, **Built, not verified**, **Designed**, **Not started**.

## 1. Baseline

| Item | Result |
|---|---|
| Branch and commit | `main` at `2797c00`, plus uncommitted work: the Keel-style dashboard frame (below) |
| Catalog | 45 components: 40 easyui, 5 original motion. Generated, not hand-kept |
| `scripts/verify.mjs --fast` | 8 of 8 pass (build step last verified green in CI at the first push) |
| `tests/e2e/smoke.mjs` against the dev server | 7 of 7 pass |
| Visual review | Overview, Components directory, collapsed sidebar, and a contact sheet of **all 45 previews** looked at |

### What changed since the last push (uncommitted)
- New frame after Keel AI's dashboard: floating sidebar panel and main panel, round header buttons, grouped navigation with counts, a collapse control (Ctrl B), the panel icon as the phone navigation button.
- New files: `AppFrame.tsx`, `NavPanel.tsx`, `TopActions.tsx`, `Greeting.tsx`. Removed: `Shell.tsx`, `Sidebar.tsx`, `Topbar.tsx`, `ThemeToggle.tsx`.
- New tokens `--panel`, `--card`, `--card-border` in `packages/design-system/tokens.css`.
- The Overview is rebuilt to that structure with real data: a general greeting (no name), four tiles, a "what is next" list, newest components, components by category, the agent connection card.
- Category links from the sidebar work (`/components?category=...`).

## 2. Docs compared with code

| Doc claim | Reality |
|---|---|
| `architecture.md` and `README.md` name `Sidebar`, `Topbar`, `ThemeToggle` | Replaced by `NavPanel`, `TopActions`, `AppFrame`. Fixed in this commit |
| `status.md`: Overview "Built and verified" | The Overview was rebuilt after that row was written; it needs re-verification |
| `status.md`: Phone layout "partly verified" | Still true; the drawer has not been opened in a test |
| `status.md`: command palette "Built, not verified" | Still true |
| `REPORT.md` | A snapshot of the earlier session; not edited |

## 3. Preview review: all 45

Looked at on one contact sheet, each card after mounting. Findings:

- **Clipped or cut at an edge:** Activity Heatmap (right edge), Notification Stack (top), OTP Input (boxes cut at the top).
- **Too small in the stage:** Pricing, Metric HUD, Morphing Mega Menu, Gooey Menu, Morphing Dialog (shows only a small trigger), Sheet (shows a closed, near-empty state).
- **Sit high instead of centred:** about a third of the cards, including Advanced Data Table, AI Response, Animated Tabs.
- **Faint on the dark stage** (designed for a lighter ground): Command Menu, Expandable Search, Floating Action Dock, Liquid Toggle.
- **Empty frame until the first interaction:** Particle Burst (it fires on its own every 2.4 s, so this is timing, not a bug).
- **Fine:** Animated Number, Avatar Stack, Bar Chart, Donut, Funnel, Live Line, Interactive Area, Stat Card, Wallet Card, Stacked Cards, Undo Toast, Thinking Orb, Text Scramble, Glyph Matrix, Airport Clock, the five motion components.

Plan: replace the per-slug `FIT` table with an automatic fit-and-centre step in `Preview.tsx` (measure the mounted demo, scale it into the stage with padding, centre it). For overlay components (Sheet, Dialog, Mega Menu, Gooey Menu) show an opened state in the card or a clear trigger.

## 4. Gaps against the product brief

| Brief item | State |
|---|---|
| Navigation: Collections, Themes, References, Portfolio (Projects, About, Contact), Support | Not started. Per the brief, no nav item may lead to an empty page, so each is added only with its page |
| MCP server (`apps/mcp`, Streamable HTTP, four tools) | Designed (schemas exist). Not started |
| Search across tags, framework, animation, interaction; sorting by recently added | Not started (only text filter and category) |
| Syntax highlighting, API reference tab, installation tab, viewport controls, save to collection | Not started |
| Magic UI, 21st, Omnistore components | Not started (Magic UI source located, below) |
| References shelf, Collections, Themes | Not started |
| Voluntary support (Paystack), contributions record | Not started. Needs a provider account and a storage decision first |
| Portfolio pages with verified project links | Not started |
| Sitemap, Open Graph, SEO metadata | Not started (basic title and description only) |
| Tests listed in the brief (MCP, payment, UI interactions) | Not started; the existing 8 checks and 7 smoke checks stay |

## 5. What REA and the five sites told us (for the next steps)

- **Magic UI** (REA capture of `/docs/components/marquee`: 103 scripts, 4,859 DOM nodes, 1,673 accessibility nodes). The project is **MIT** (github.com/magicuidesign/magicui). Its full shadcn registry is public: `https://magicui.design/registry.json` lists **79 UI components and 177 examples**, and each component's real source is at `https://magicui.design/r/<name>.json`. This is the legal, exact source for ports; the same shape as our own `/r/<slug>.json`.
  - Candidate picks (to be checked visually before adding): marquee, border-beam, shimmer-button, animated-beam, number-ticker, blur-fade, dock, bento-grid, aurora-text, morphing-text, hyper-text, text-reveal, typing-animation, magic-card, neon-gradient-card, shine-border, orbiting-circles, ripple, particles, light-rays, retro-grid, dot-pattern, grid-pattern, globe, animated-list, confetti.
  - Dependencies seen: `motion` (30 components), `cobe` (globe), `canvas-confetti`, `react-tweet`, `shiki`, `rough-notation`, `svg-dotted-map`.
- **21st.dev**: every component has its own author and licence; each must be checked individually (the page lists author and category; the licence is not uniform).
- **marked.dev**: refs are credited videos and screens with source links and no code. The References shelf is links plus thumbnails only, never re-hosted media.
- **easyui**: already ported (40 of 131). More can be added from the saved bundle if wanted.
- **louisnguyen.co**: tone and rhythm only (portfolio storytelling); nothing copied.
- Every port from here is compared against the live site with REA (structure) and a side-by-side screenshot (look), before it is marked verified.

## 6. Milestones with file-level changes

### M0: audit, docs, frame (this commit), with the rename deferred
- Commit the frame work. Update `README.md`, `docs/architecture.md`, `docs/status.md`. Add this file.
- **Renamed since:** the product is NexxBuild; the repository, folder and package are `nexxbuild-hub` (2026-12-10). `site.config.ts` already used NexxBuild.

### M1: polish what exists
- `apps/hub/src/components/Preview.tsx`: automatic fit and centre; remove `FIT` from `ComponentCard.tsx`.
- `apps/hub/src/components/DetailTabs.tsx`: syntax highlighting (shiki, loaded on demand), an Installation tab (CLI and manual), an API tab only where the source declares props, viewport controls (mobile, tablet, desktop), reset.
- Search and filter: tags, recently added sort; add `tags` to `catalog-item.schema.json` and the builder.
- Verify light theme and the phone drawer with real screenshots; fix findings.
- Tests: extend `tests/e2e/smoke.mjs` (search, filter), add a browser UI check script using Playwright.

### M2: expand the library
- `packages/registry/src/magicui/` (new source), mirroring the easyui layout (`components/ui`, `components/registry/previews/items`, `registry.json`, `LICENSE`). A fetch script (`packages/registry/scripts/import-magicui.mjs`) reads `registry.json` and `r/<name>.json`, writes files unchanged, keeps the copyright header, and records the licence.
- `scripts/build-catalog.mjs`: add the source. `types.ts` and `catalog-item.schema.json` already allow `magicui`.
- Omnistore: port `clothing-rail`, `product-rail-gallery`, `animated-number`, `expandable-search`, `sheet` from `Music/omnistore/src/components/ui` into `packages/registry/src/omnistore/`. Check image rights for the demo garments before shipping them.
- 21st: only components whose licence is verified, one by one.

### M3: references, collections, themes
- Pages `apps/hub/src/app/references`, `collections`, `themes`; data files under `packages/registry/src/references.json` and `themes/` with schemas in `packages/contracts`.
- Collections: start with browser `localStorage` (no account, no server). Move to a server store only if sharing links is required.

### M4: the real MCP server
- `packages/registry/src/query.ts`: one shared search and lookup used by the site and the server (no second data source).
- `apps/mcp/src/`: tool handlers for `search_components`, `get_component`, `list_collections`, `install_component`, validated against `packages/contracts/schemas/mcp-tools.schema.json`.
- `apps/hub/src/app/api/mcp/route.ts`: Streamable HTTP, stateless, origin check, request size limit, rate limit. `apps/mcp` also gets a standalone Node entry for a VPS.
- Rewrite `apps/hub/src/app/mcp/page.tsx` with real tool cards, per-client configuration and an honest status.
- Tests: tool discovery, validation, search, retrieval, error handling, then a real client (Claude Code, Cursor).

### M5: contributions and portfolio
- Paystack: initialize and verify on the server, webhook with signature check and duplicate handling, a small record store. Needs the owner's Paystack keys in environment variables and a storage choice.
- Portfolio pages with verified links and real screenshots. Project status stated accurately.

### M6: release readiness
- Security, accessibility and performance review; sitemap, Open Graph; full verify and smoke; CI; deployment plan. Deployment only after explicit approval.

## 7. Risks to existing functionality

| Risk | Mitigation |
|---|---|
| Auto-fit changes how all 45 previews look | Review the contact sheet again after the change; keep a per-slug override |
| Adding sources grows the client bundle (the catalog is imported on the client by `Preview.tsx`) | Move the lookup to a small server-provided map before the catalog passes about 150 items |
| Third-party code changes licence or content upstream | Copy files into the repo with their licence at import time; record the source URL and date |
| Konva, three.js and similar libraries in the same page | Previews already mount lazily; add a mount cap if the grid gets heavy |
| `html, body { overflow: hidden }` (the page never scrolls) hides content on very small screens or in print | Checked on the main pages; add a print stylesheet if needed |
| The frame rewrite touches every page | Verify, smoke test and screenshots re-run before each commit |
| Payments and the MCP endpoint are public attack surface | Validation, rate limits, origin checks and signature checks are part of the milestone, not an afterthought |
