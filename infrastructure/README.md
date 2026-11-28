# Infrastructure

Templates only. Nothing here has been applied to any server. They exist so the hub can run on a VPS (nginx in front of the Next.js standalone build) or on Vercel with no changes to the app.

| File | What it is |
|---|---|
| `nginx.conf.template` | Reverse proxy to 127.0.0.1:3100. Replace `__DOMAIN__`, enable, then get TLS with certbot. |
| `component-hub.service` | systemd unit that runs the standalone build. Replace `__DOMAIN__`. |

## VPS (standalone)

1. `STANDALONE=1 NEXT_PUBLIC_SITE_URL=https://your-domain npm run build` at the repository root.
2. Copy `apps/hub/.next/standalone`, `apps/hub/.next/static` (into `standalone/apps/hub/.next/static`) and `apps/hub/public` to the server as a new release folder, then switch a `current` symlink. Never delete-then-extract in place.
3. Install the service and nginx files, reload both, and check the live page.

## Vercel (done, 2026-11-28)

Project `component-hub` in the KMD team, Root Directory `apps/hub`, framework Next.js, Node 22, source files outside the root included. Deployed with `vercel deploy --prod --scope kmdhub` from the repository root. `NEXT_PUBLIC_SITE_URL` is not needed: the install address follows `VERCEL_PROJECT_PRODUCTION_URL`. The unique per-deployment URLs are behind Vercel sign-in; the production URL is public.

Original notes:

Import the repository, set **Root Directory** to `apps/hub`, set `NEXT_PUBLIC_SITE_URL`, deploy. No other setting is needed. The build already traces the registry package.
