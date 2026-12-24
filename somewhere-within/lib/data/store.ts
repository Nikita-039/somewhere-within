'use client';
import { useMemo, useSyncExternalStore } from 'react';
import { TABLES, childrenOf, cleanRow, type AnyRow, type Row, type Table } from '../schema';
import { FinalError, driver, type Rows } from './driver';

/* A small in-memory copy of everything, saved quietly in the background. */
let rows = Object.fromEntries(TABLES.map(t => [t, []])) as unknown as Rows;
type Op = { table: Table; save?: Map<string, AnyRow>; remove?: string[]; burn?: boolean };
let queue: Op[] = [];
let busy = false, timer: ReturnType<typeof setTimeout> | undefined;
export type SaveState = 'saved' | 'saving' | 'waiting';
let state: SaveState = 'saved';

const subs = new Set<() => void>();
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
const emit = () => subs.forEach(f => f());
const setState = (s: SaveState) => { if (s !== state) { state = s; emit(); } };

export type Toast = { id: number; text: string; action?: string; run?: () => void };
let toasts: Toast[] = [];
export function toast(text: string, action?: string, run?: () => void) {
  const t = { id: Date.now() + Math.random(), text, action, run };
  toasts = [...toasts.slice(-2), t]; emit();
  setTimeout(() => dismiss(t.id), action ? 9000 : 5000);
}
export const dismiss = (id: number) => { toasts = toasts.filter(t => t.id !== id); emit(); };
export const useToasts = () => useSyncExternalStore(subscribe, () => toasts, () => toasts);
export const useSaveState = () => useSyncExternalStore(subscribe, () => state, () => state);

export async function loadEverything() {
  const { rows: fresh, unreadable } = await driver.loadAll();
  rows = fresh; emit();
  if (unreadable.length) toast(`I couldn’t read ${unreadable.length} saved ${unreadable.length === 1 ? 'item' : 'items'}: ${unreadable.slice(0, 3).join(', ')}`);
}

async function flush() {
  if (busy) return;
  busy = true; clearTimeout(timer);
  while (queue.length) {
    const op = queue[0];
    setState('saving');
    queue = queue.slice(1); // taken out first, so typing meanwhile starts a fresh save
    try {
      if (op.save) await driver.save(op.table, [...op.save.values()]);
      else await driver.remove(op.table, op.remove!, op.burn);
    } catch (e: any) {
      if (e instanceof FinalError && !e.locked) { toast(`That couldn’t be saved. ${e.message}`); continue; }
      queue = [op, ...queue];
      if (state !== 'waiting') toast(e.locked ? 'Your space is locked. Unlock it in another tab, then I’ll finish saving.' : 'I can’t reach your space right now. Keep this open and I’ll keep trying.');
      setState('waiting');
      timer = setTimeout(flush, 4000);
      busy = false;
      return;
    }
  }
  busy = false; setState('saved');
}
const later = (ms: number) => { if (state === 'waiting') return; setState('saving'); clearTimeout(timer); timer = setTimeout(flush, ms); };
export const flushNow = async () => { await flush(); while (busy) await new Promise(r => setTimeout(r, 50)); return state === 'saved'; };
if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', e => { if (state !== 'saved') { flush(); e.preventDefault(); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden && queue.length) flush(); });
}

export const all = <T extends Table>(t: T) => rows[t] as unknown as Row<T>[];
export const get = <T extends Table>(t: T, id?: string | null) => all(t).find(r => r.id === id);

const put = (table: Table, list: AnyRow[]) => {
  const map = new Map(rows[table].map(r => [r.id, r]));
  for (const r of list) map.set(r.id, r);
  rows = { ...rows, [table]: [...map.values()] };
  const last = queue.at(-1);
  if (last?.save && last.table === table) list.forEach(r => last.save!.set(r.id, r));
  else queue.push({ table, save: new Map(list.map(r => [r.id, r])) });
  emit();
};
/** Creates or updates a row. It appears at once and is saved a moment later. */
export function save<T extends Table>(table: T, patch: Partial<Row<T>>): Row<T> {
  patch = Object.fromEntries(Object.entries(patch).filter(([, v]) => v !== undefined)) as Partial<Row<T>>; // an undefined id means "make a new one"
  const now = new Date().toISOString(), old = rows[table].find(r => r.id === patch.id);
  const row = cleanRow(table, { id: crypto.randomUUID(), created_at: now, ...old, ...patch, updated_at: now });
  put(table, [row]); later(450);
  return row as unknown as Row<T>;
}
export function saveMany(table: Table, list: any[]) {
  const now = new Date().toISOString();
  if (list.length) { put(table, list.map(r => cleanRow(table, { id: crypto.randomUUID(), created_at: now, updated_at: now, ...r }))); later(100); }
}

function family(table: Table, ids: string[], out: { table: Table; rows: AnyRow[] }[], loosened: { table: Table; rows: AnyRow[] }[]) {
  const mine = rows[table].filter(r => ids.includes(r.id));
  if (!mine.length) return;
  out.push({ table, rows: mine });
  for (const c of childrenOf(table)) {
    const kids = rows[c.table].filter(r => ids.includes(r[c.key]));
    if (!kids.length) continue;
    if (c.keep) loosened.push({ table: c.table, rows: kids });
    else family(c.table, kids.map(k => k.id), out, loosened);
  }
}
/** Removes a row and everything that belongs to it, with a chance to undo. */
export function remove(table: Table, id: string, label = 'Removed.', opts: { quiet?: boolean; burn?: boolean } = {}) {
  const gone: { table: Table; rows: AnyRow[] }[] = [], loosened: typeof gone = [];
  family(table, [id], gone, loosened);
  for (const l of loosened) {
    const key = childrenOf(table).find(c => c.table === l.table)!.key;
    put(l.table, l.rows.map(r => ({ ...r, [key]: null })));
  }
  for (const g of [...gone].reverse()) {
    const ids = g.rows.map(r => r.id);
    rows = { ...rows, [g.table]: rows[g.table].filter(r => !ids.includes(r.id)) };
    // Forget anything about it that was still waiting to be written.
    for (const op of queue) if (op.save && op.table === g.table) ids.forEach(i => op.save!.delete(i));
    queue.push({ table: g.table, remove: ids, burn: opts.burn && g.table === 'entries' });
  }
  queue = queue.filter(op => !op.save || op.save.size);
  emit(); later(50);
  const files = gone.filter(g => g.table === 'photos').flatMap(g => g.rows.flatMap(r => [r.path, r.thumb].filter(Boolean) as string[]));
  let undone = false;
  if (files.length) setTimeout(() => { if (!undone) files.forEach(f => driver.removePhoto(f).catch(() => {})); }, 10000);
  if (opts.quiet || opts.burn) return;
  toast(label, 'Undo', () => {
    undone = true;
    for (const g of gone) put(g.table, g.rows);
    for (const l of loosened) put(l.table, l.rows);
    later(50);
  });
}

export function useAll<T extends Table>(t: T): Row<T>[] {
  return useSyncExternalStore(subscribe, () => rows[t], () => rows[t]) as unknown as Row<T>[];
}
export const useRow = <T extends Table>(t: T, id?: string | null) => { const l = useAll(t); return useMemo(() => l.find(r => r.id === id), [l, id]); };
export const useSettings = () => useAll('settings')[0] as Row<'settings'> | undefined;
export const setSettings = (p: Partial<Row<'settings'>>) => save('settings', { ...p, id: all('settings')[0]?.id ?? crypto.randomUUID() });

/* ---------- photos ---------- */
type Owner = 'album_id' | 'entry_id' | 'trip_id' | 'goal_id' | 'person_id' | 'book_id';
export type PhotoOwner = { [K in Owner]?: string };
/** Redraws a picture so its longest side is at most `max`. Smaller WebP where the browser can make it, JPG otherwise. */
async function redraw(bmp: ImageBitmap, max: number, quality: number) {
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k));
  const x = c.getContext('2d')!;
  x.imageSmoothingQuality = 'high'; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(bmp, 0, 0, c.width, c.height);
  const as = (type: string) => new Promise<Blob | null>(r => c.toBlob(r, type, quality));
  let blob = await as('image/webp');
  if (blob?.type !== 'image/webp') blob = await as('image/jpeg'); // Safari can't make WebP
  if (!blob) throw new Error('That photo is too big to open.');
  return { blob, width: c.width, height: c.height };
}
/** A small copy for grids and lists. Without one, the full photo is shown instead. */
const smallCopy = async (bmp: ImageBitmap) => { try { return await driver.upload((await redraw(bmp, 640, .78)).blob); } catch { return ''; } };
export async function storePhoto(file: Blob, name = '') {
  let bmp: ImageBitmap;
  try { bmp = await createImageBitmap(file); }
  catch { throw new Error(`I can’t open “${name || 'that photo'}”. If it’s an iPhone HEIC photo, save it as JPG first.`); }
  try {
    const big = file.type === 'image/gif' ? { blob: file, width: bmp.width, height: bmp.height } : await redraw(bmp, 2000, .84); // GIFs stay as they are, to keep moving
    return { path: await driver.upload(big.blob), thumb: await smallCopy(bmp), width: big.width, height: big.height };
  } finally { bmp.close(); }
}
/** Puts a photo from a backup back exactly as it was, with a fresh small copy. */
export async function restorePhoto(file: Blob) {
  const path = await driver.upload(file), bmp = await createImageBitmap(file).catch(() => null);
  const thumb = bmp ? await smallCopy(bmp) : '';
  bmp?.close();
  return { path, thumb };
}
export async function addPhotos(files: Iterable<File>, owner?: PhotoOwner, extra: Partial<Row<'photos'>> = {}) {
  const added: Row<'photos'>[] = [];
  for (const f of files) {
    try {
      const p = save('photos', { ...await storePhoto(f, f.name), date: null, ...extra });
      if (owner) linkPhoto(p.id, owner);
      added.push(p);
    } catch (e: any) { toast(e.message); }
  }
  return added;
}
export const linkPhoto = (photo_id: string, owner: PhotoOwner) => {
  const [k, v] = Object.entries(owner)[0];
  if (!all('photo_links').some(l => l.photo_id === photo_id && (l as any)[k] === v))
    save('photo_links', { photo_id, ...owner, position: Date.now() });
};
export function usePhotosOf(owner: PhotoOwner) {
  const links = useAll('photo_links'), photos = useAll('photos');
  const [k, v] = Object.entries(owner)[0];
  return useMemo(() => {
    const by = new Map(photos.map(p => [p.id, p]));
    return links.filter(l => (l as any)[k] === v).sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
      .map(link => ({ link, photo: by.get(link.photo_id!)! })).filter(x => x.photo);
  }, [links, photos, k, v]);
}
export const photoUrl = (p?: { path: string }) => (p ? driver.url(p.path) : '');
/** The small copy, for anywhere a photo is shown little. */
export const thumbUrl = (p?: { path: string; thumb?: string }) => (p ? (p.thumb && driver.url(p.thumb)) || driver.url(p.path) : '');
