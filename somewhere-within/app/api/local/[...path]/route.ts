import { spawn } from 'node:child_process';
import path from 'node:path';
import { cookies } from 'next/headers';
import { TABLES, isId, type Table } from '@/lib/schema';
import * as disk from '@/lib/server/disk';

export const dynamic = 'force-dynamic';
const COOKIE = 'within';
class Oops extends Error { constructor(public status: number, message: string) { super(message); } }
const json = (data: unknown, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });

async function handle(req: Request, ctx: { params: Promise<{ path: string[] }> }) {
  try {
    // This store trusts whoever sits at this computer, so it answers nobody else.
    // With an online space, what's here can only be read, so it can be moved over.
    if (process.env.NEXT_PUBLIC_SUPABASE_URL && req.method !== 'GET') throw new Oops(404, 'Not found.');
    if (!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.get('host') || '')) throw new Oops(403, 'This only works on your own computer.');
    const parts = (await ctx.params).path, what = `${req.method} ${parts[0]}`;
    const isPhoto = what === 'GET photo';
    if (!isPhoto && req.headers.get('x-within') !== '1') throw new Oops(403, 'Not allowed.');
    const jar = await cookies(), token = jar.get(COOKIE)?.value;
    const start = () => jar.set(COOKIE, disk.newSession(), { httpOnly: true, sameSite: 'strict', path: '/' });

    if (what === 'GET hello') return json({ ...disk.peek(), locked: !disk.isOpen(token), passcode: disk.hasPasscode() });
    if (what === 'POST unlock') {
      const { pass } = await req.json();
      await new Promise(r => setTimeout(r, 350)); // slows down guessing
      if (!disk.checkPasscode(String(pass))) throw new Oops(403, 'That isn’t the passcode. Try again?');
      start();
      return json({ ok: true });
    }
    if (!disk.isOpen(token)) throw new Oops(401, 'Your space is locked.');

    if (isPhoto) {
      const buf = disk.PHOTO_NAME.test(parts[1] || '') && disk.readPhoto(parts[1]);
      if (!buf) throw new Oops(404, 'That photo is missing.');
      const ext = parts[1].split('.')[1];
      return new Response(new Uint8Array(buf), { headers: {
        'Content-Type': Object.keys(disk.PHOTO_TYPES).find(k => disk.PHOTO_TYPES[k] === ext)!,
        'Cache-Control': 'private, no-cache', 'Cross-Origin-Resource-Policy': 'same-origin' } });
    }
    if (what === 'GET all') return json(disk.loadAll());
    if (what === 'POST photo') {
      const ext = disk.PHOTO_TYPES[req.headers.get('content-type') || ''];
      if (!ext) throw new Oops(415, 'That isn’t a photo I can keep.');
      const buf = Buffer.from(await req.arrayBuffer());
      if (buf.length > 20 * 1024 * 1024) throw new Oops(413, 'That photo is over 20 MB.');
      return json({ path: disk.savePhoto(buf, ext) });
    }
    const body = req.method === 'POST' ? await req.json() : {};
    const table = () => { if (!TABLES.includes(body.table)) throw new Oops(400, 'Unknown shelf.'); return body.table as Table; };
    switch (what) {
      case 'POST save':
        try { disk.saveRows(table(), body.rows); } catch (e: any) { if (e.code) throw e; throw new Oops(400, e.message); }
        return json({ ok: true });
      case 'POST remove':
        if (!Array.isArray(body.ids) || !body.ids.every(isId)) throw new Oops(400, 'Unknown item.');
        if (body.burn) body.ids.forEach(disk.burnFile); else disk.removeRows(table(), body.ids);
        return json({ ok: true });
      case 'POST remove-photo':
        if (disk.PHOTO_NAME.test(body.path)) disk.removePhoto(body.path);
        return json({ ok: true });
      case 'POST passcode':
        disk.setPasscode(body.pass ? String(body.pass).slice(0, 200) : null); start();
        return json({ ok: true });
      case 'POST lock':
        disk.endSession(token); jar.delete(COOKIE);
        return json({ ok: true });
      case 'POST wipe':
        disk.wipe(); jar.delete(COOKIE);
        return json({ ok: true });
      case 'POST open-folder':
        if (process.platform === 'win32') spawn('explorer.exe', [process.env.WORLD_DATA || path.join(/*turbopackIgnore: true*/ process.cwd(), 'my-world')], { detached: true, stdio: 'ignore' }).unref();
        return json({ ok: true });
    }
    throw new Oops(404, 'Not found.');
  } catch (e: any) {
    if (e instanceof Oops) return json({ error: e.message }, e.status);
    console.error(e);
    return json({ error: 'Something went wrong while saving. I’ll keep trying.' }, 500);
  }
}
export { handle as GET, handle as POST };
