import { adminFromRequest } from '@/lib/auth';
import { ENGINES } from '@/lib/geo';
import { json, readJson } from '@/lib/http';
import { addGeoLog, deleteGeoLog, writable } from '@/lib/store';

export const dynamic = 'force-dynamic';
const OUTCOMES = ['cited', 'mentioned', 'not-found'] as const;
const clean = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, max) : '');

/** Records one result somebody checked by hand. Nothing is filled in automatically. */
export async function POST(req: Request) {
  const a = adminFromRequest(req);
  if (a instanceof Response) return a;
  const body = await readJson(req, 4000);
  if (!body || typeof body !== 'object') return json({ error: 'Send a JSON object.' }, 400);
  const b = body as Record<string, unknown>;
  const engine = clean(b.engine, 40), prompt = clean(b.prompt, 300), note = clean(b.note, 600), outcome = b.outcome;
  if (!(ENGINES as readonly string[]).includes(engine)) return json({ error: 'Choose an engine from the list.' }, 400);
  if (prompt.length < 5) return json({ error: 'Enter the prompt you asked.' }, 400);
  if (!OUTCOMES.includes(outcome as (typeof OUTCOMES)[number])) return json({ error: 'Choose what you saw.' }, 400);
  if (!writable()) return json({ error: 'Storage is not writable on this server.' }, 503);
  const rec = await addGeoLog({ date: new Date().toISOString().slice(0, 10), engine, prompt, outcome: outcome as (typeof OUTCOMES)[number], note, by: a.sub });
  return json({ ok: true, entry: rec }, 201);
}

export async function DELETE(req: Request) {
  const a = adminFromRequest(req);
  if (a instanceof Response) return a;
  const body = (await readJson(req, 500)) as { id?: unknown } | null;
  const id = typeof body?.id === 'string' ? body.id : '';
  if (!/^[0-9a-f-]{36}$/i.test(id)) return json({ error: 'Not found.' }, 404);
  return (await deleteGeoLog(id)) ? json({ ok: true }) : json({ error: 'Not found.' }, 404);
}
