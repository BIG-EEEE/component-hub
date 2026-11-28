# Architecture

## Parts

```
browser
  |
apps/hub (Next.js App Router)
  |-- pages: /, /components, /components/[slug], /mcp
  |-- route: /r/[name]  -> registry item JSON (shadcn-compatible)
  |-- shell: AppFrame, NavPanel, TopActions, CommandPalette (floating sidebar and main panel, after Keel AI)
  |
  |-- @hub/registry      catalog + previews + source reader
  |-- @hub/design-system tokens.css
  |
packages/contracts       schemas both sides test against
```

No part imports another part's internals. The app reaches the registry only through its three entry points: `@hub/registry` (catalog), `@hub/registry/previews` (lazy preview loaders), `@hub/registry/server` (where the source files live).

## Data flow

1. `npm run catalog` reads `packages/registry/src/easyui/registry.json` plus a hand-picked list of slugs and writes `catalog.generated.ts` and `previews.generated.ts`.
2. Pages read the catalog at build time and are pre-rendered (45 static pages today).
3. A component card mounts its live preview only when scrolled into view (`Preview.tsx`, IntersectionObserver), inside an `inert` container so nothing in a card is focusable.
4. The component page reads each source file from disk on the server and hands it to the Code tab. `/r/<slug>.json` returns the same files as a registry item.

## Theming

`tokens.css` defines colour, type, radius and motion tokens. Their names match easyui's, so the ported components inherit our dark and light themes without edits. Dark is the default (`<html class="dark">`); a script in `<head>` applies the saved choice before paint. Shadow tokens are set to `none`. Tailwind is told to scan the registry package (`@source`) because the ported components use Tailwind classes.

## Running it

| Where | How |
|---|---|
| Local dev | `npm run dev` (port 3101) |
| Local production | `npm run build && npm run start` (port 3100) |
| Vercel | Import the repository, Root Directory `apps/hub`, set `NEXT_PUBLIC_SITE_URL`. No other setting. |
| VPS | `STANDALONE=1 npm run build`, ship the standalone output as a new release folder, run it under systemd behind nginx. Templates in `infrastructure/`. |

`next.config.mjs` sets `outputFileTracingRoot` to the repository root and traces `packages/registry/src` for the two routes that read source files, so both hosts find the files.

## Not built

The MCP server (`/api/mcp`), the Magic UI, 21st and Omnistore components, the marked.dev refs shelf, syntax highlighting in the Code tab, and any database or analytics. See `status.md`.
