import fs from 'node:fs';
import path from 'node:path';
import { catalog } from '@hub/registry';
import { sourceRoot } from '@hub/registry/server';
import { isOwned, withAcknowledgement } from '@/lib/acknowledge';
import { recordInstall } from '@/lib/store';

// shadcn-compatible registry item: npx shadcn@latest add <site>/r/<slug>.json
export async function GET(_: Request, { params }: { params: Promise<{ name: string }> }) {
  const slug = (await params).name.replace(/\.json$/, '');
  const item = catalog.find((c) => c.slug === slug);
  if (!item) return Response.json({ error: 'Not found' }, { status: 404 });
  // One anonymous tick per install: which component, which day. Never who. A failure to count never blocks the install.
  recordInstall(item.slug).catch(() => undefined);
  const root = sourceRoot(item.source);
  const files = item.files.flatMap((f) => {
    try {
      const isLib = f.path.startsWith('lib/');
      return [{ path: f.path, type: isLib ? 'registry:lib' : 'registry:ui', target: f.target, content: withAcknowledgement(item, fs.readFileSync(path.join(root, f.path), 'utf8'), f.path) }];
    } catch {
      return [];
    }
  });
  return Response.json(
    { name: item.slug, type: 'registry:ui', title: item.title, description: item.description, dependencies: item.dependencies, author: isOwned(item.source) ? item.author + ' (' + item.source + ', ' + item.license + ')' : item.license + ' licence, acknowledged in the code', files },
    { headers: { 'cache-control': 'public, max-age=300' } },
  );
}
