// Keeps everything as plain files in the "my-world" folder. Used when Supabase is not connected.
import 'server-only';
import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { TABLES, cleanRow, type AnyRow, type Table } from '../schema';

const DATA = process.env.WORLD_DATA || path.join(/*turbopackIgnore: true*/ process.cwd(), 'my-world');
const OLD = process.env.WORLD_OLD || path.join(/*turbopackIgnore: true*/ process.cwd(), '..', 'my-memories');
const dir = (...p: string[]) => path.join(DATA, ...p);
export const PHOTO_NAME = /^[a-f0-9]{24}\.(jpg|png|webp|gif)$/;
export const PHOTO_TYPES: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' };

const readJson = <T,>(file: string, fallback: T): T => {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); }
  catch (e: any) { if (e.code === 'ENOENT') return fallback; throw e; }
};
// Write beside the file and swap it in, so a crash can never leave half a memory.
const write = (file: string, data: string | Buffer) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.${randomBytes(4).toString('hex')}.tmp`;
  fs.writeFileSync(tmp, data);
  fs.renameSync(tmp, file);
};
const rowFile = (t: Table, id: string) => dir('data', t, `${id}.json`);

/* ---- lock ---- */
type Lock = { hash?: string; salt?: string };
const g = globalThis as unknown as { __sessions?: Set<string> };
const sessions = (g.__sessions ??= new Set());
const digest = (pass: string, salt: string) => scryptSync(pass, salt, 32);
const lock = () => readJson<Lock>(dir('lock.json'), {});
export const hasPasscode = () => !!lock().hash;
export const checkPasscode = (pass: string) => {
  const l = lock();
  return !l.hash || timingSafeEqual(digest(pass, l.salt!), Buffer.from(l.hash, 'hex'));
};
export const setPasscode = (pass: string | null) => {
  sessions.clear();
  if (!pass) return write(dir('lock.json'), '{}');
  const salt = randomBytes(16).toString('hex');
  write(dir('lock.json'), JSON.stringify({ salt, hash: digest(pass, salt).toString('hex') }));
};
export const newSession = () => { const t = randomBytes(24).toString('hex'); sessions.add(t); return t; };
export const endSession = (t?: string) => { if (t) sessions.delete(t); };
export const isOpen = (t?: string) => !hasPasscode() || (!!t && sessions.has(t));

/* ---- rows ---- */
export function loadAll() {
  importFirstJournal();
  const rows = {} as Record<Table, AnyRow[]>, unreadable: string[] = [];
  for (const t of TABLES) {
    rows[t] = [];
    const folder = dir('data', t);
    if (!fs.existsSync(folder)) continue;
    for (const f of fs.readdirSync(folder)) {
      if (!f.endsWith('.json')) continue;
      try { rows[t].push(cleanRow(t, readJson(path.join(folder, f), null))); } catch { unreadable.push(`${t}/${f}`); }
    }
  }
  return { rows, unreadable };
}
export const saveRows = (t: Table, rows: unknown[]) => {
  const clean = rows.map(r => cleanRow(t, r)); // check them all before writing any
  for (const r of clean) write(rowFile(t, r.id), JSON.stringify(r, null, 2));
};
const toTrash = (file: string, name: string) => {
  if (!fs.existsSync(file)) return;
  fs.mkdirSync(dir('trash'), { recursive: true });
  fs.renameSync(file, dir('trash', name));
};
export const removeRows = (t: Table, ids: string[]) => ids.forEach(id => toTrash(rowFile(t, id), `${t}-${id}.json`));

/* ---- photos ---- */
export const savePhoto = (buf: Buffer, ext: string) => {
  const name = `${randomBytes(12).toString('hex')}.${ext}`;
  write(dir('photos', name), buf);
  return name;
};
export const readPhoto = (name: string) => { try { return fs.readFileSync(dir('photos', name)); } catch { return null; } };
export const removePhoto = (name: string) => toTrash(dir('photos', name), name);

export const peek = () => {
  const folder = dir('data', 'settings');
  const f = fs.existsSync(folder) && fs.readdirSync(folder).find(x => x.endsWith('.json'));
  const s = f ? readJson<any>(path.join(folder, f), {}) : {};
  return { name: s.name || '', mode: s.mode || '', accent: s.accent || '' };
};
export const burnFile = (id: string) => fs.rmSync(rowFile('entries', id), { force: true });
export const wipe = () => {
  for (const part of ['data', 'photos', 'trash']) fs.rmSync(dir(part), { recursive: true, force: true });
  fs.rmSync(dir('lock.json'), { force: true });
};

/* ---- bring over anything written in the first version of the journal ---- */
const idFrom = (s: string) => {
  const h = createHash('sha256').update(s).digest('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
};
const toHtml = (s: string) => s.split('\n').map(l => `<p>${l.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</p>`).join('');

function importFirstJournal() {
  if (!fs.existsSync(OLD)) return;
  const marker = dir('brought-over.json');
  const done = new Set(readJson<string[]>(marker, []));
  const before = done.size;
  const photo = (file: string, caption: string, date: string) => {
    if (!PHOTO_NAME.test(file) || !fs.existsSync(path.join(OLD, 'photos', file))) return null;
    const id = idFrom(`photo:${file}`);
    if (!fs.existsSync(dir('photos', file))) write(dir('photos', file), fs.readFileSync(path.join(OLD, 'photos', file)));
    saveRows('photos', [{ id, path: file, caption, date }]);
    return id;
  };
  if (!done.has('settings')) {
    const s = readJson<any>(path.join(OLD, 'settings.json'), null);
    if (s?.name) {
      saveRows('settings', [{ id: idFrom('settings'), name: s.name, envelope: true, mood_on: true, photo_id: s.photo ? photo(s.photo, '', '') ?? '' : '' }]);
      if (s.quotes?.length) saveRows('reminders', s.quotes.map((q: string) => ({ id: idFrom(`quote:${q}`), text: q })));
      if (s.passHash) write(dir('lock.json'), JSON.stringify({ salt: s.passSalt, hash: s.passHash }));
      done.add('settings');
    }
  }
  const folder = path.join(OLD, 'entries');
  for (const f of fs.existsSync(folder) ? fs.readdirSync(folder) : []) {
    if (!f.endsWith('.json') || done.has(f)) continue;
    try {
      const e = readJson<any>(path.join(folder, f), null), id = idFrom(`entry:${e.id}`), at = new Date(e.created).toISOString();
      if (e.sealed) {
        saveRows('letters', [{ id, created_at: at, recipient: 'My future self', title: e.title, html: toHtml(e.text), text: e.text, written_on: e.date, open_on: e.sealed }]);
      } else {
        saveRows('entries', [{ id, created_at: at, title: e.title, html: toHtml(e.text), text: e.text, date: e.date, mood: e.mood, font: e.paper, song: e.song, good: e.good }]);
        e.photos.forEach((p: any, i: number) => {
          const photo_id = photo(p.file, p.caption, e.date);
          if (photo_id) saveRows('photo_links', [{ id: idFrom(`link:${e.id}:${i}`), photo_id, entry_id: id, position: i }]);
        });
        e.replies.forEach((r: any, i: number) => saveRows('replies', [{ id: idFrom(`reply:${e.id}:${i}`), entry_id: id, kind: 'reply', text: r.text, date: r.date }]));
      }
      done.add(f);
    } catch (err) { console.error(`Could not bring over ${f}`, err); }
  }
  if (done.size !== before) write(marker, JSON.stringify([...done]));
}
