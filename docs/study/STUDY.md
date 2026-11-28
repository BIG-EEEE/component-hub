# Study of the five reference sites (2026-11-28)

Sources: REA CDP captures (`rea/*.evidence.json`, exported scripts), stylesheets (`css/`), fonts (`fonts/`),
Playwright crawl (`dossier/<site>/dossier.json` + full-page PNGs). Third-party material: study only, never commit or ship it.

## easyui.site (React + Vite + Tailwind v4)
- White ground, **Geist** (body/display) + **JetBrains Mono** for the wordmark and tiny labels. Display headline ~72px, tracking about -0.03em, weight 500.
- Black announcement bar, pill nav centred (active item = soft grey pill), search/github/theme icons right.
- **Component grid = the whole product**: 3 columns of ~28px-radius cards in flat #f0f0f0, no border, no shadow, each holding one live component centred. Lazy mounted (skeleton cards first).
- Directory page: breadcrumb, small mono "DIRECTORY" label, big title, count sentence, search box right, text tabs with a 2px underline (All, Recent, Motion, Buttons...), pagination.
- Detail page: left sidebar (search + INTRO/GUIDES/COMPONENTS groups), title + NEW badge, segmented tabs **Preview / Usage / Code**, big grey preview stage with "Copy Prompt" split button, Installation card with **CLI | Manual** segmented toggle and `npx shadcn@latest add <author>/<registry>/<name>`, API Reference table (mono prop names, grey type chips), Related Components cards.
- Motion: calm. `ease` with 0.15-0.3s; few keyframes. Backdrop blur only on the header.
- Notable: ships `/llms.txt` and an Anti-Slop UI "skill" page. Same idea as our MCP.

## marked.dev (Next.js)
- Dark. Inter. Complete custom token system: separate radii for pill/field/card/menu/dialog/bento, `--text-hero/page-title/panel-title/lead/body/control/meta/badge` scale.
- Hero: slow-drifting blurred ref cards around a two-tone centred headline (white line + grey line), search pill with `/` hint, two pill buttons (white filled + dark).
- Section headings are two-tone ("You saved it." white / "Your agent never saw it." grey). Bento cards use a **1px inset ring**, not shadows.
- Explore = **masonry of live looping previews** with a tiny circular author avatar bottom-left of each tile. Category rail with counts (Hover 27, Scroll 19...).
- **/mcp page is the template for ours**: hero, big framed demo video, "What your agent reads" tool cards each showing mono tool-name chips (`search_refs`, `get_ref`...), "Ask before it builds" copyable prompt cards, trust cards, 3-step setup next to a `mcp.json` code card with Copy, FAQ accordion, footer columns.
- Motion: 30+ hand-written keyframes, mostly `ease-out` 0.15-0.5s (enter/exit pairs, shimmer skeletons, toast list in/out).

## 21st.dev (Next.js, shadcn tokens in oklch)
- Light #fafafa-ish with huge soft blue blurred blobs; **General Sans** + Geist Mono; accent is a saturated blue (oklch .485 .291 264). Display headline ~64px, tracking -0.03 to -0.05em.
- Home: product screenshot in a framed window with a floating dock, social-proof line with the live count, bento of categories (templates/themes/shaders/icons/apps).
- Library page: giant title, count tabs (Components 12K / Templates 450 / Themes 1K / Apps 138), **category pill row with counts**, 4-col grid of previews with a 1px border + white card, search with ⌘K hint, "keep browsing with a free account" gate, mega footer listing every category.
- Detail page: breadcrumb, **author avatar + name**, title, category, bookmark count, big blue "Copy prompt", large preview with "Preview" button, About tab, metadata table (Author / Category / Published), usage code card, "More by <author>" and "More in <category>" grids, "Explore more" chips.
- Motion vocabulary is the richest: `cubic-bezier(.22,1,.36,1)`, `(.32,.72,0,1)`, `(.16,1,.3,1)`; 0.12-0.3s typical; 100+ backdrop blurs.

## magicui.design (Next.js + shadcn)
- White, big tight display headline, tech-stack icon row, two buttons (dark filled + gradient-outline), showcase carousel with names/captions, masonry of real tweets, YouTube grid, purple announcement bar, header search with ⌘K, GitHub star count + Discord online count.
- Docs: component pages with CLI install; showcase detail pages. (Docs component page itself was not captured; revisit when porting its components.)
- Pro upsell as a banner. Components are MIT (shadcn registry) and portable.

## louisnguyen.co (hand-written HTML/CSS, ~30KB)
- Light, Inter, extremely small centred column: avatar, name, one-sentence bio, tiny CTA, then a very long vertical stack of **product-UI screenshots in rounded light frames** alternating light/dark. Nav is a glass pill with a 0.5px inner ring. Radii 8/10/14, near-zero shadow, slow 420-900ms entrances (`soft-in`).
- Takeaway: the portfolio "voice" (calm, confident, work shown as real product screens). Study only; do not clone layout/copy/assets.

## Decisions for our shell (derived)
1. **Dark-first dashboard** (marked.dev mood) with a true light theme; one ground, flat surfaces, 1px rings, **zero box-shadows**.
2. **Shell**: labelled left sidebar (workspace/mark top, source collections with counts, MCP + changelog, user row bottom), 48px top bar with centred search (`⌘K` command palette), canvas with one gutter. Active nav = neutral pill. No coloured chrome.
3. **Home = a dashboard**: title row, the one finding (what's new), stat strip as type not tiles (components, sources, installs, MCP calls), live "recently added" grid of real previews, source breakdown bar list, MCP card with the copyable config.
4. **Component grid** = easyui's flat rounded preview cards + 21st's category pills with counts + marked's masonry option; author credit on every card (licence + source on the detail page).
5. **Detail page** = easyui's Preview/Usage/Code tabs + CLI/Manual install + API table + 21st's author/meta block + related grids; copy-prompt button.
6. **MCP page** modelled on marked.dev/mcp: tool chips (`search_components`, `get_component`, `list_collections`, `install_component`), prompt cards, 3-step setup + `mcp.json`.
7. **Type**: Geist (display + UI) and Geist Mono for code/labels only. Display tracking -0.03em; sizes: one big, one small, nothing between. Tabular figures on numbers.
8. **Motion** (Emil): ease-out `cubic-bezier(.23,1,.32,1)` for enter, `(.32,.72,0,1)` for sheets/drawers; 120-220ms UI, scale(.97) on press, 30-60ms stagger on grids, nothing animates on ⌘K or keyboard nav, full reduced-motion path. Skeleton -> content with opacity only.
9. **Accent**: one hue, used only on the primary action and the data that matters. (Blue like 21st, or ink/white like easyui/marked, decide at build.)
10. Licensing: Magic UI + shadcn (MIT) and easyui ported with credit; each 21st component checked individually; marked.dev patterns only; louisnguyen.co studied, not copied.
