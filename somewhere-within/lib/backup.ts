'use client';
import { zip, unzip, strToU8, strFromU8, type AsyncZippable } from 'fflate';
import { TABLES, cleanRow, type AnyRow, type Table } from './schema';
import { all, flushNow, restorePhoto, saveMany } from './data/store';
import { driver, local } from './data/driver';
import { CATEGORIES, moodName } from './words';
import { download, longDate, today } from './util';

const base = (p: string) => p.split('/').pop()!;
const pack = (files: AsyncZippable) => new Promise<Blob>((ok, no) => zip(files, { level: 0 }, (e, d) => (e ? no(e) : ok(new Blob([d as BlobPart], { type: 'application/zip' })))));
async function photoFiles(name: (p: ReturnType<typeof all<'photos'>>[number], i: number) => string) {
  const out: AsyncZippable = {}, missing: string[] = [], list = all('photos');
  for (let i = 0; i < list.length; i++) {
    const r = await fetch(driver.url(list[i].path)).catch(() => null);
    if (r?.ok) out[name(list[i], i)] = new Uint8Array(await r.arrayBuffer()); else missing.push(list[i].caption || base(list[i].path));
  }
  if (missing.length) throw new Error(`I couldn’t read ${missing.length} ${missing.length === 1 ? 'photo' : 'photos'}, so I stopped rather than give you an incomplete copy.`);
  return out;
}
export async function exportBackup() {
  if (!await flushNow()) throw new Error('Something is still being saved. Try again in a moment.');
  const files = await photoFiles(p => `photos/${base(p.path)}`);
  files['backup.json'] = strToU8(JSON.stringify({ app: 'somewhere-within', version: 1, made: new Date().toISOString(), rows: Object.fromEntries(TABLES.map(t => [t, all(t)])) }, null, 1));
  download(await pack(files), `somewhere-within-${today()}.zip`);
}
export async function exportPhotos() {
  download(await pack(await photoFiles((p, i) => `${p.date ?? 'undated'}-${String(i + 1).padStart(4, '0')}${p.caption ? `-${p.caption.replace(/[^\p{L}\p{N} ]/gu, '').trim().slice(0, 40)}` : ''}.${base(p.path).split('.').pop()}`)), `my-photographs-${today()}.zip`);
}
export function exportJournal() {
  const e = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'), replies = all('replies');
  const pages = [...all('entries')].sort((a, b) => (a.date ?? '').localeCompare(b.date ?? '')).map(x => `<article><p class="d">${[x.date && longDate(x.date), x.location, x.mood && moodName(x.mood), CATEGORIES[x.category]?.name].filter(Boolean).map(s => e(String(s))).join(', ')}</p>${x.title ? `<h2>${e(x.title)}</h2>` : ''}<div class="t">${e(x.text)}</div>${replies.filter(r => r.entry_id === x.id).map(r => `<blockquote>${e(r.text)}</blockquote>`).join('')}${x.tags.length ? `<p class="d">${x.tags.map(t => `#${e(t)}`).join(' ')}</p>` : ''}</article>`).join('\n');
  download(new Blob([`<!doctype html><html lang="en"><meta charset="utf-8"><title>My journal</title><style>body{max-width:660px;margin:60px auto;padding:0 20px;font:18px/1.7 Georgia,serif;color:#3b2a20;background:#fffaf1}article{margin-bottom:64px}.d{color:#745f50;font-size:15px}.t{white-space:pre-wrap}blockquote{border-left:2px solid #c58b8b;margin:20px 0;padding-left:16px;white-space:pre-wrap}</style><h1>My journal</h1>${pages}</html>`], { type: 'text/html' }), `my-journal-${today()}.html`);
}
export async function restore(file: File): Promise<string> {
  const bad = new Error('That doesn’t look like a Somewhere Within backup.');
  const files = await new Promise<Record<string, Uint8Array>>(async (ok, no) => unzip(new Uint8Array(await file.arrayBuffer()), (e, d) => (e ? no(bad) : ok(d))));
  let data: any; try { data = JSON.parse(strFromU8(files['backup.json'])); } catch { throw bad; }
  if (data?.app !== 'somewhere-within' || !data.rows) throw bad;
  return bringIn(data.rows, async path => {
    const bytes = files[`photos/${base(path)}`];
    if (!bytes) throw new Error('A photo is missing from that backup, so I left everything as it was.');
    const type = ({ png: 'image/png', webp: 'image/webp', gif: 'image/gif' } as Record<string, string>)[path.split('.').pop()!] ?? 'image/jpeg';
    return new Blob([bytes as BlobPart], { type });
  });
}
type Found = { rows: Record<string, AnyRow[]>; unreadable: string[] };
/** A journal kept on this laptop before the space went online, if there is one. */
export async function onThisLaptop(): Promise<Found | null> {
  if (driver.kind !== 'cloud' || !/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return null;
  const found = await local('GET', 'all').catch(() => null);
  return found?.rows?.settings?.length ? found : null;
}
export async function bringFromLaptop(found: Found) {
  if (found.unreadable.length) throw new Error(`I couldn’t read ${found.unreadable.length} saved things on this laptop, so I left everything as it was.`);
  await bringIn(found.rows, async path => {
    const r = await fetch(`/api/local/photo/${path}`);
    if (!r.ok) throw new Error('One of your photos couldn’t be read, so I stopped. Your laptop copy is untouched.');
    return r.blob();
  });
  // Ask the online space what it really holds before saying it worked.
  const { rows } = await driver.loadAll();
  for (const t of TABLES) { const there = new Set(rows[t].map(r => r.id)); if (found.rows[t]?.some(r => !there.has(r.id))) throw new Error('Not everything arrived. Your laptop copy is untouched, so please try again.'); }
}
async function bringIn(incoming: Record<string, any>, photo: (path: string) => Promise<Blob>): Promise<string> {
  const bad = new Error('That doesn’t look like a Somewhere Within backup.');
  // Check every row before changing anything.
  const rows = {} as Record<Table, AnyRow[]>;
  for (const t of TABLES) { const list = incoming[t] ?? []; if (!Array.isArray(list)) throw bad; rows[t] = list.map(r => cleanRow(t, r)); }
  const have = new Map(all('photos').map(p => [p.id, p]));
  for (const p of rows.photos) {
    if (have.has(p.id)) { const { path, thumb } = have.get(p.id)!; Object.assign(p, { path, thumb }); continue; }
    Object.assign(p, await restorePhoto(await photo(p.path)));
  }
  let n = 0;
  for (const t of TABLES) {
    const now = new Map(all(t).map(r => [r.id, r as AnyRow]));
    let list = rows[t].filter(r => !now.has(r.id) || r.updated_at > now.get(r.id)!.updated_at); // the newer copy wins
    if (t === 'settings' && all('settings')[0]) list = [];
    if (t === 'routine_logs') { const seen = new Set(all('routine_logs').map(l => l.routine_id + l.date!)); list = list.filter(l => now.has(l.id) || !seen.has(l.routine_id + l.date)); }
    saveMany(t, list); n += list.length;
  }
  if (!await flushNow()) throw new Error('Some of it is still being saved. Keep this open for a moment.');
  return n ? `Restored ${n} ${n === 1 ? 'thing' : 'things'}.` : 'Everything in that backup is already here.';
}
