# Component Hub

A portfolio that looks like a SaaS dashboard and works as a marketplace of hand-picked UI components. Every component runs live, shows its source, installs with one command, and credits its author and licence. An MCP server (planned) lets a coding agent read the same library.

**Status (2026-11-28).** The shell, the Overview, the Components directory, the component detail pages, the install route and the MCP explainer page are built and run locally. 45 components are live: 40 ported from easyui and 5 original motion components built on open-source libraries. Nothing is deployed. The MCP server, the Magic UI, 21st and Omnistore components, and the marked.dev refs shelf are not built. The exact state is in `docs/status.md`; nothing is called complete on a build alone.

## What exists

| Part | State |
|---|---|
| **Web app** (`apps/hub`, Next.js 16, React 19, Tailwind v4) | Dark-first dashboard shell (sidebar, top bar, ⌘K palette, theme toggle), Overview, Components directory with category filter and search, component pages with Preview / Usage / Code tabs, install card, author and licence block, related components, MCP explainer page. |
| **Registry** (`packages/registry`) | 40 components from easyui ported as exact copies with their licence, 5 original motion components (anime.js, three.js, Proton, Konva, two.js), a generated catalog, a generated lazy-preview map, and the source reader. Served at `GET /r/<slug>.json` as a shadcn-compatible registry item. |
| **Design system** (`packages/design-system`) | The tokens (colour, type, radius, motion) in one CSS file. Dark and light. No shadows. |
| **Contracts** (`packages/contracts`) | JSON Schemas for a catalog item, a registry item and the four planned MCP tools, each with fixtures. `scripts/verify.mjs` checks the catalog against them. |
| **Checks** (`scripts/verify.mjs`, `tests/e2e/smoke.mjs`) | One table of eight checks, and a seven-step smoke test against a running server. |
| **MCP server** (`apps/mcp`) | Reserved. Designed in `packages/contracts/schemas/mcp-tools.schema.json`; not built. |
| **Infrastructure** (`infrastructure/`) | Templates for a VPS (nginx, systemd). Not applied anywhere. |

## Layout

```
apps/hub                 the site (Next.js). Runs on Vercel or on a VPS unchanged
apps/mcp                 reserved: standalone MCP entry
packages/registry        ported components, catalog, previews, source reader
packages/design-system   tokens.css
packages/contracts       schemas and fixtures (the only thing shared between parts)
tests/e2e                smoke test
infrastructure           VPS templates
scripts/verify.mjs       runs every check and prints one table
docs                     architecture, decisions, status, study, report
```

## Run it

Needs Node 22.

```
npm install
npm run dev          # http://localhost:3101  (hot reload)
npm run build && npm run start     # http://localhost:3100  (production build)
node scripts/verify.mjs            # every check, one table (add --fast to skip the build)
BASE_URL=http://127.0.0.1:3100 node tests/e2e/smoke.mjs
npm run catalog      # regenerate the catalog from the ported sources
```

Rename the product and owner in `apps/hub/src/site.config.ts`.

## Documents

- `docs/ROADMAP.md`: the audit, the gaps and the milestone plan with file-level changes.
- `docs/status.md`: what is built, verified, designed or not started, with evidence. Start here.
- `docs/architecture.md`: how the parts fit and how it runs on Vercel or a VPS.
- `docs/decisions.md`: every decision and why.
- `docs/study/STUDY.md`: the study of the five reference sites that shaped the design.
- `docs/REPORT.md`: everything done in the build session, for hand-off.

## Licences

Ported components keep their original licence and author, shown on each component page. easyui is MIT (Suraj Maurya); its licence text ships at `packages/registry/src/easyui/LICENSE`. Third-party study captures live in `docs/study/raw` and are never committed or shipped.

## Licence

Open source under the [MIT licence](LICENSE). Components written by other authors keep their own licences, and three have no stated licence: see [NOTICE.md](NOTICE.md) before reusing code from `packages/registry`.
