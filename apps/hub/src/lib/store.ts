// Persistence without a database server: JSON files in one directory, written atomically.
//   messages.json  contact messages    health.json  recent health checks    audit.json  the last SEO audit
// Whether the data survives is a fact about the host, and the app reports it instead of guessing:
//   DATA_DIR set                 -> that directory, treated as durable (point it at a persistent disk)
//   Vercel, DATA_DIR unset       -> the temp directory: NOT durable (the filesystem is wiped between instances)
//   development, DATA_DIR unset  -> apps/hub/.data, durable on your machine
//   production elsewhere, unset  -> apps/hub/.data, NOT reported as durable until DATA_DIR is set on purpose
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { open, seal } from './secrets.ts';

export type Storage = { dir: string; durable: boolean; reason: string };

export function storage(): Storage {
  if (process.env.DATA_DIR) return { dir: path.resolve(process.env.DATA_DIR), durable: true, reason: 'DATA_DIR is set.' };
  if (process.env.VERCEL) return { dir: path.join(os.tmpdir(), 'hub-data'), durable: false, reason: 'Vercel functions have a temporary filesystem. Set DATA_DIR on a host with a persistent disk to keep data.' };
  if (process.env.NODE_ENV !== 'production') return { dir: path.join(process.cwd(), '.data'), durable: true, reason: 'Development default (.data in the app folder).' };
  return { dir: path.join(process.cwd(), '.data'), durable: false, reason: 'DATA_DIR is not set, so data may be lost when the app is redeployed.' };
}

const queues = new Map<string, Promise<unknown>>();
/** Runs `fn` after every earlier operation on the same file, so two writes in one process cannot interleave. */
function serial<T>(file: string, fn: () => T): Promise<T> {
  const next = (queues.get(file) ?? Promise.resolve()).then(fn, fn);
  queues.set(file, next.catch(() => undefined));
  return next;
}

function read<T>(name: string, fallback: T): T {
  try { return JSON.parse(fs.readFileSync(path.join(storage().dir, name), 'utf8')) as T; } catch { return fallback; }
}
function write(name: string, data: unknown): void {
  const dir = storage().dir;
  fs.mkdirSync(dir, { recursive: true });
  const tmp = path.join(dir, name + '.' + crypto.randomBytes(4).toString('hex') + '.tmp');
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), { mode: 0o600 });
  fs.renameSync(tmp, path.join(dir, name));
}

/** True if the directory can be written to right now. */
export function writable(): boolean {
  try { write('.probe', { t: Date.now() }); fs.rmSync(path.join(storage().dir, '.probe'), { force: true }); return true; } catch { return false; }
}

// ---- contact messages ----
export type MessageStatus = 'unread' | 'read' | 'archived';
export type Message = { id: string; createdAt: string; name: string; email: string; subject: string; message: string; status: MessageStatus; ipHash: string };

export const addMessage = (m: Omit<Message, 'id' | 'createdAt' | 'status'>): Promise<Message> =>
  serial('messages', () => {
    const all = read<Message[]>('messages.json', []);
    const rec: Message = { ...m, id: crypto.randomUUID(), createdAt: new Date().toISOString(), status: 'unread' };
    all.unshift(rec);
    write('messages.json', all.slice(0, 5000));
    return rec;
  });

/** `inbox` (the default) is unread and read; `all` adds archived; or one status. */
export function listMessages(opts: { q?: string; status?: MessageStatus | 'all' | 'inbox' } = {}): Message[] {
  const q = opts.q?.trim().toLowerCase();
  const st = opts.status ?? 'inbox';
  return read<Message[]>('messages.json', []).filter((m) =>
    (st === 'all' ? true : st === 'inbox' ? m.status !== 'archived' : m.status === st) &&
    (!q || (m.name + ' ' + m.email + ' ' + m.subject + ' ' + m.message).toLowerCase().includes(q)));
}
export const getMessage = (id: string): Message | undefined => read<Message[]>('messages.json', []).find((m) => m.id === id);

export const updateMessage = (id: string, status: MessageStatus): Promise<Message | undefined> =>
  serial('messages', () => {
    const all = read<Message[]>('messages.json', []);
    const m = all.find((x) => x.id === id);
    if (!m) return undefined;
    m.status = status;
    write('messages.json', all);
    return m;
  });

export const deleteMessage = (id: string): Promise<boolean> =>
  serial('messages', () => {
    const all = read<Message[]>('messages.json', []);
    const next = all.filter((x) => x.id !== id);
    if (next.length === all.length) return false;
    write('messages.json', next);
    return true;
  });

export const messageCounts = () => {
  const all = read<Message[]>('messages.json', []);
  return { unread: all.filter((m) => m.status === 'unread').length, read: all.filter((m) => m.status === 'read').length, archived: all.filter((m) => m.status === 'archived').length, total: all.length };
};

// ---- admins the owner registered in Settings (the owner and any ADMIN_EMAILS come from the environment) ----
export type AdminRecord = { email: string; addedBy: string; addedAt: string };
export const listAdmins = (): AdminRecord[] => read<AdminRecord[]>('admins.json', []);
export const addAdmin = (email: string, addedBy: string): Promise<AdminRecord | undefined> =>
  serial('admins', () => {
    const all = read<AdminRecord[]>('admins.json', []);
    const e = email.trim().toLowerCase();
    if (all.some((a) => a.email === e)) return undefined;
    const rec = { email: e, addedBy, addedAt: new Date().toISOString() };
    write('admins.json', [...all, rec]);
    return rec;
  });
export const removeAdmin = (email: string): Promise<boolean> =>
  serial('admins', () => {
    const all = read<AdminRecord[]>('admins.json', []);
    const next = all.filter((a) => a.email !== email.trim().toLowerCase());
    if (next.length === all.length) return false;
    write('admins.json', next);
    return true;
  });

// ---- health history and the last audit ----
export type HealthEntry = { id: string; label: string; state: string; latencyMs: number | null; checkedAt: string };
export const appendHealth = (rows: HealthEntry[]): Promise<void> =>
  serial('health', () => { write('health.json', [...rows, ...read<HealthEntry[]>('health.json', [])].slice(0, 400)); });
export const readHealth = (): HealthEntry[] => read<HealthEntry[]>('health.json', []);
export const clearHealth = (): Promise<void> => serial('health', () => { write('health.json', []); });

export const saveAudit = (audit: unknown): Promise<void> => serial('audit', () => { write('audit.json', audit); });
export const readAudit = <T>(): T | null => read<T | null>('audit.json', null);

// ---- integration settings an admin saved in the dashboard (encrypted at rest; see secrets.ts) ----
export type IntegrationValues = Record<string, string>;
export function readIntegrationValues(): IntegrationValues {
  const file = read<{ sealed?: string } | null>('integrations.json', null);
  if (!file?.sealed) return {};
  const v = open<IntegrationValues>(file.sealed);
  return v && typeof v === 'object' ? v : {};
}
/** Sets the given names (an empty string removes one) and keeps the rest. */
export const saveIntegrationValues = (patch: IntegrationValues): Promise<void> =>
  serial('integrations', () => {
    const next = { ...readIntegrationValues() };
    for (const [k, v] of Object.entries(patch)) { if (v) next[k] = v; else delete next[k]; }
    write('integrations.json', { sealed: seal(next), updatedAt: new Date().toISOString() });
  });

// ---- GEO: the last technical audit, and the manually verified AI visibility log ----
export type GeoLogRecord = { id: string; date: string; engine: string; prompt: string; outcome: 'cited' | 'mentioned' | 'not-found'; note: string; by: string };
export const saveGeoAudit = (audit: unknown): Promise<void> => serial('geo-audit', () => { write('geo-audit.json', audit); });
export const readGeoAudit = <T>(): T | null => read<T | null>('geo-audit.json', null);
export const listGeoLog = (): GeoLogRecord[] => read<GeoLogRecord[]>('geo-log.json', []);
export const addGeoLog = (e: Omit<GeoLogRecord, 'id'>): Promise<GeoLogRecord> =>
  serial('geo-log', () => { const rec = { ...e, id: crypto.randomUUID() }; write('geo-log.json', [rec, ...read<GeoLogRecord[]>('geo-log.json', [])].slice(0, 500)); return rec; });
export const deleteGeoLog = (id: string): Promise<boolean> =>
  serial('geo-log', () => { const all = read<GeoLogRecord[]>('geo-log.json', []); const next = all.filter((x) => x.id !== id); if (next.length === all.length) return false; write('geo-log.json', next); return true; });
