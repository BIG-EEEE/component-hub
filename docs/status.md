# Status (2026-11-28)

Legend: **Built and verified** = ran and checked. **Built, not verified** = exists, checked only partly. **Designed** = on paper only. **Not started.**

| Area | State | Evidence |
|---|---|---|
| Shell: floating sidebar and main panel (after Keel AI), round header buttons, theme toggle, collapse (Ctrl B), phone drawer | Built, partly verified | Looked at in the browser in dark and light, expanded and collapsed. The phone drawer and the collapse shortcut were not exercised by a test |
| ⌘K command palette | Built, not verified | Compiles and renders; opening, filtering and navigation were not exercised end to end in a browser |
| Overview page | Built, re-verification pending | Rebuilt in the new frame (greeting, tiles, what is next, newest, by category, agent card); figures computed from the catalog; looked at on desktop only |
| Components directory (filter, categories) | Built, not verified | Renders and type-checks; filter and category interaction not exercised |
| Component page (Preview with real device-width iframes, Usage, Code, Installation, meta, related) | Built and verified | Static pages generated for all 40; screenshot of one; smoke test 200 / 404 |
| Live previews in cards (80) | Built and verified | Every card fits and centres its demo, plays hover motion by itself while visible (not with reduced motion), and takes the real hover from the card. Looked at on contact sheets for easyui, motion and Magic UI; seven demos use a fixed scale (see `Preview.tsx`) |
| 5 original motion components (Stagger Ripple, Wire Globe, Particle Burst, Drag Stack, Morph Shape) | Built, looked at in the browser | Each page opened in the dev server and screenshotted; all five render. Morph Shape crashed on first load (two.js vertex count) and was fixed. Interactions (pointer parallax, drag and release, click bursts) not exercised by hand. Libraries and licences in `packages/registry/src/motion/THIRD_PARTY.md` |
| Install route `GET /r/<slug>.json` | Built and verified | Smoke test checks a real item with non-empty file content and a 404 for unknown slugs. `npx shadcn add` itself has not been run against it |
| Registry contract checks | Built and verified | `scripts/verify.mjs`: 8 of 8 pass. It caught 12 catalog items whose source files had not been copied; fixed |
| Production build | Built and verified | 45 pages generated, type-check passes |
| Dark and light themes | Built, light not verified | Dark screenshotted. Light theme not screenshotted |
| Phone layout | Built, partly verified | Sidebar becomes a drawer; 390px screenshots scanned. The mobile drawer itself was not exercised |
| MCP explainer page | Built | Says plainly that the server is not live |
| **MCP server** | **Designed** | Input schemas in `packages/contracts`; no endpoint |
| Magic UI components (35) | Built and verified | Imported unchanged (MIT) from its public registry with `npm run import:magicui`; all 35 type-check, pages load with no runtime errors (one upstream key warning in grid-pattern), previews looked at in a contact sheet. Four demos are hand-written because the upstream ones need shadcn parts. Licence in `packages/registry/src/magicui/LICENSE` |
| **21st.dev components** | Not started | Each needs a licence check first |
| **Omnistore clothing components** | Not started | Source: `Music/omnistore/src/components/ui` (clothing-rail, product-rail-gallery, animated-number, expandable-search, sheet) |
| **marked.dev refs shelf** | Not started | The MCP returns credited refs; shown as links, never re-hosted |
| Deployment: Vercel | Built and verified | Production at https://component-hub-ruby.vercel.app (KMD team, project component-hub, Root Directory `apps/hub`, Node 22). Public without sign-in. Smoke test 7 of 7 against the live URL; install route returns real source; install commands show the live address. The project is connected to the GitHub repo, so pushing to `main` redeploys |
| Deployment: VPS | Not done | Templates exist in `infrastructure/`; nothing applied. Planned next |
| NexxBuild replacement | Not done | Waits on review and an explicit go |
| Git repository | Built and verified | Private repository BIG-EEEE/nexxbuild-hub, 10 commits on `main`, pushed and read back with the GitHub API |
| CI | Built and verified | First run on GitHub Actions passed in 43 s on a clean machine: `npm ci`, then `node scripts/verify.mjs` (8 of 8, including the production build). The actions still target Node 20 and GitHub warns about it |

## Known issues

- The ported demos contain 10 to 11 px text, low-contrast labels and small dismiss buttons inside their own markup. They are exact ports and were not edited, so a scan of a page that shows them reports failures that belong to the demos, not to the shell.
- The area chart and the activity heatmap needed a per-component scale in the card (`FIT` in `ComponentCard.tsx`). Other demos may need the same; each card should be checked.
- Placeholder identity: the product is named "NexxBuild" and the owner shown is set in `apps/hub/src/site.config.ts` and need the owner's final choice.
- `NEXT_PUBLIC_SITE_URL` defaults to `http://localhost:3100`, so the install command on every page shows that host until it is set.
- `next dev` generates an `AGENTS.md` at the repository root. It is advisory text from Next.js, not part of the project's own docs.

## Rename (2026-12-10)

The project was called Component Hub. It is now **NexxBuild Hub**: GitHub repository `BIG-EEEE/nexxbuild-hub` (the old `component-hub` address redirects), local folder `nexxbuild-hub`, npm package and registry names `nexxbuild-hub*`, and the systemd unit template `infrastructure/nexxbuild-hub.service`, which now mirrors the unit already running on the VPS (`nexxbuild-hub`, `/srv/nexxbuild-hub`). Not renamed: the Vercel project and its address `component-hub-ruby.vercel.app`, which are a separate service. `llms.txt`, the sitemap and the site text are generated from the catalog and `site.config.ts` and already said NexxBuild.
