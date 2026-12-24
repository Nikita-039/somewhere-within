import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { TABLES, type AnyRow, type Table } from '../schema';

/** An error the person can't fix by waiting (bad data, locked). Anything else is retried. */
export class FinalError extends Error { constructor(message: string, public locked = false) { super(message); } }
export type Hello = { state: 'open' | 'locked' | 'signin'; name: string; mode: string; accent: string; passcode?: boolean };
export type Rows = Record<Table, AnyRow[]>;
export interface Driver {
  kind: 'local' | 'cloud';
  hello(): Promise<Hello>;
  loadAll(): Promise<{ rows: Rows; unreadable: string[] }>;
  save(table: Table, rows: AnyRow[]): Promise<void>;
  remove(table: Table, ids: string[], burn?: boolean): Promise<void>;
  upload(file: Blob): Promise<string>;
  removePhoto(path: string): Promise<void>;
  url(path: string): string;
  leave(): Promise<void>;
  wipe(paths: string[]): Promise<void>;
}

/* ---------- this computer ---------- */
export async function local(method: 'GET' | 'POST', what: string, body?: unknown) {
  const blob = body instanceof Blob;
  const r = await fetch(`/api/local/${what}`, {
    method, headers: { 'X-Within': '1', ...(body !== undefined && { 'Content-Type': blob ? body.type : 'application/json' }) },
    body: body === undefined ? undefined : blob ? body : JSON.stringify(body),
  });
  const out = await r.json().catch(() => ({}));
  if (r.ok) return out;
  const msg = out.error || 'Something went wrong.';
  throw r.status >= 400 && r.status < 500 ? new FinalError(msg, r.status === 401) : new Error(msg);
}
const localDriver: Driver = {
  kind: 'local',
  async hello() { const h = await local('GET', 'hello'); return { ...h, state: h.locked ? 'locked' : 'open' }; },
  loadAll: () => local('GET', 'all'),
  save: (table, rows) => local('POST', 'save', { table, rows }),
  remove: (table, ids, burn) => local('POST', 'remove', { table, ids, burn }),
  upload: async f => (await local('POST', 'photo', f)).path,
  removePhoto: path => local('POST', 'remove-photo', { path }),
  url: path => `/api/local/photo/${path}`,
  leave: () => local('POST', 'lock', {}),
  wipe: () => local('POST', 'wipe', {}),
};

/* ---------- Supabase ---------- */
const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL, KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
// The sign-in lasts until the app is closed, so the password is asked for each time it's opened.
export const supabase: SupabaseClient | null = URL_ && KEY ? createClient(URL_, KEY, { auth: { detectSessionInUrl: false, storage: typeof window === 'undefined' ? undefined : window.sessionStorage } }) : null;

/* One space, one password. Supabase needs an email for its account, so this fixed name stands in. No mail is ever sent to it. */
const email = URL_ ? `me@${new URL(URL_).host}` : '';
const said = (e: { code?: string; status?: number; message: string }) => new Error(
  e.code === 'invalid_credentials' ? 'Not quite. Try again?'
  : e.code === 'user_already_exists' ? 'This space already has a password.'
  : e.status === 429 ? 'Too many tries. Take a few minutes, then come back.'
  : !e.status ? 'I can’t reach your space. Check your internet and try again.' : e.message);
/** What Supabase allows right now: whether a first password can still be chosen, and whether that needs an email. */
export async function door() {
  const r = await fetch(`${URL_}/auth/v1/settings`, { headers: { apikey: KEY! } });
  const s = await r.json();
  return { canCreate: r.ok && !s.disable_signup, needsMail: !s.mailer_autoconfirm };
}
export async function openWith(password: string) {
  const { error } = await supabase!.auth.signInWithPassword({ email, password });
  if (error) throw said(error);
}
export async function choosePassword(password: string) {
  if ((await door()).needsMail) throw new Error('One switch in Supabase is still on: “Confirm email”. Turn it off, then try again.');
  const { data, error } = await supabase!.auth.signUp({ email, password });
  if (error) throw said(error);
  if (!data.session) throw new Error('This space already has a password.');
}

function cloudDriver(sb: SupabaseClient): Driver {
  // Links to private photos last a week and are reused, so the browser can keep photos instead of downloading them again.
  const WEEK = 7 * 86400e3, LINKS = 'photo-links', urls = new Map<string, [url: string, until: number]>();
  try { for (const [k, v] of Object.entries(JSON.parse(localStorage.getItem(LINKS) || '{}'))) urls.set(k, v as [string, number]); } catch {}
  const keep = () => { try { localStorage.setItem(LINKS, JSON.stringify(Object.fromEntries(urls))); } catch { try { localStorage.removeItem(LINKS); } catch {} } };
  const forget = () => { urls.clear(); try { localStorage.removeItem(LINKS); } catch {} };
  const ok = <T,>({ data, error, status }: { data: T; error: any; status?: number }) => {
    if (!error) return data as NonNullable<T>;
    if (status && status >= 400 && status < 500 && ![408, 429].includes(status)) throw new FinalError(error.message, status === 401);
    throw new Error(error.message);
  };
  const sign = async (wanted: string[]) => {
    const until = Date.now() + WEEK, paths = wanted.filter(p => p && !((urls.get(p)?.[1] ?? 0) > Date.now() + 86400e3));
    for (let i = 0; i < paths.length; i += 500) {
      const { data, error } = await sb.storage.from('photos').createSignedUrls(paths.slice(i, i + 500), WEEK / 1000);
      if (error) throw error;
      for (const d of data) if (d.path && d.signedUrl) urls.set(d.path, [d.signedUrl, until]);
    }
    keep();
  };
  const uid = async () => {
    const { data } = await sb.auth.getSession();
    if (!data.session) throw new FinalError('Please sign in again.', true);
    return data.session.user.id;
  };
  return {
    kind: 'cloud',
    async hello() {
      const { data } = await sb.auth.getSession();
      return { state: data.session ? 'open' : 'signin', name: '', mode: '', accent: '' };
    },
    async loadAll() {
      const rows = {} as Rows;
      await Promise.all(TABLES.map(async t => {
        rows[t] = [];
        for (let from = 0; ; from += 1000) { // Supabase hands out at most 1000 rows at a time
          const page = ok(await sb.from(t).select('*').order('id').range(from, from + 999)) as AnyRow[];
          rows[t].push(...page);
          if (page.length < 1000) break;
        }
      }));
      const mine = rows.photos.flatMap(p => [p.path, p.thumb]), known = new Set(mine);
      for (const p of [...urls.keys()]) if (!known.has(p)) urls.delete(p);
      await sign(mine);
      return { rows, unreadable: [] };
    },
    async save(table, rows) { ok(await sb.from(table).upsert(rows)); },
    async remove(table, ids) { ok(await sb.from(table).delete().in('id', ids)); },
    async upload(file) {
      const ext = { 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' }[file.type] || 'jpg';
      const path = `${await uid()}/${crypto.randomUUID()}.${ext}`;
      const { error } = await sb.storage.from('photos').upload(path, file, { contentType: file.type, cacheControl: '31536000' });
      if (error) throw error;
      await sign([path]);
      return path;
    },
    async removePhoto(path) { const { error } = await sb.storage.from('photos').remove([path]); if (error) throw error; },
    url: path => urls.get(path)?.[0] || '',
    async leave() { forget(); await sb.auth.signOut(); },
    async wipe() {
      const id = await uid();
      for (;;) { // files first: once the rows are gone, nothing would point to them
        const { data, error } = await sb.storage.from('photos').list(id, { limit: 1000 });
        if (error) throw error;
        if (!data.length) break;
        const gone = await sb.storage.from('photos').remove(data.map(f => `${id}/${f.name}`));
        if (gone.error) throw gone.error;
        if (!gone.data.length) throw new Error('Your photos could not be removed, so nothing was deleted.');
      }
      // The password stays, so the empty space is still yours to open.
      for (const t of [...TABLES].reverse()) ok(await sb.from(t).delete().not('id', 'is', null));
      forget();
    },
  };
}
export const driver: Driver = supabase ? cloudDriver(supabase) : localDriver;
