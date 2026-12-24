// The little engine behind the journal. No installs needed, just Node.
// It listens only on this computer and keeps everything in the "my-memories" folder.
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawn } = require('child_process');

const PORT = Number(process.env.JOURNAL_PORT) || 4127;
const ROOT = __dirname;
const DATA = process.env.JOURNAL_DATA || path.join(ROOT, 'my-memories');
const ENTRIES = path.join(DATA, 'entries');
const PHOTOS = path.join(DATA, 'photos');
const TRASH = path.join(DATA, 'trash');
const SETTINGS = path.join(DATA, 'settings.json');
const URL_ = `http://localhost:${PORT}/`;

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.woff2': 'font/woff2', '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif',
};
const PHOTO_EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif' };
const STATIC = /^\/(index\.html|style\.css|app\.js|icon\.svg|fonts\/[a-z-]+\.woff2)$/;
const ENTRY_ID = /^[a-z0-9-]{6,60}$/;
const PHOTO_NAME = /^[a-f0-9]{24}\.(jpg|png|webp|gif)$/;

let sessions = new Set();

const readJson = (file, fallback) => {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); }
  catch (e) { if (e.code === 'ENOENT') return fallback; throw e; }
};
// Write to a temp file and then swap it in, so a crash can never leave half a memory.
const writeSafe = (file, data) => {
  const tmp = `${file}.${crypto.randomBytes(4).toString('hex')}.tmp`;
  fs.writeFileSync(tmp, data);
  fs.renameSync(tmp, file);
};
const settings = () => readJson(SETTINGS, {});
const hash = (pass, salt) => crypto.scryptSync(pass, salt, 32).toString('hex');

class Oops extends Error { constructor(code, msg) { super(msg); this.code_ = code; } }

const body = (req, limit) => new Promise((ok, no) => {
  const parts = []; let size = 0;
  req.on('data', c => {
    size += c.length;
    if (size > limit) { no(new Oops(413, 'That file is too big.')); req.destroy(); } else parts.push(c);
  });
  req.on('end', () => ok(Buffer.concat(parts)));
  req.on('error', no);
});
const json = async req => {
  try { return JSON.parse((await body(req, 5e6)).toString('utf8')); }
  catch (e) { throw e instanceof Oops ? e : new Oops(400, 'Could not read that.'); }
};

const send = (res, code, data, headers = {}) => {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers });
  res.end(JSON.stringify(data));
};
const sendFile = (res, file, headers = {}) => {
  fs.readFile(file, (err, buf) => {
    if (err) return send(res, 404, { error: 'Not found' });
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', ...headers });
    res.end(buf);
  });
};

const unlocked = req => {
  if (!settings().passHash) return true;
  const m = /(?:^|;\s*)journal=([a-f0-9]+)/.exec(req.headers.cookie || '');
  return !!m && sessions.has(m[1]);
};
const newSession = () => {
  const t = crypto.randomBytes(24).toString('hex');
  sessions.add(t);
  return { 'Set-Cookie': `journal=${t}; HttpOnly; SameSite=Strict; Path=/` };
};

function loadEntries() {
  const list = [], unreadable = [];
  for (const f of fs.readdirSync(ENTRIES)) {
    if (!f.endsWith('.json')) continue;
    try { list.push(JSON.parse(fs.readFileSync(path.join(ENTRIES, f), 'utf8'))); }
    catch { unreadable.push(f); }
  }
  return { list, unreadable };
}

function cleanEntry(id, e) {
  const str = (v, n) => String(v ?? '').slice(0, n);
  const day = v => (/^\d{4}-\d{2}-\d{2}$/.test(v) ? v : '');
  if (!day(e.date)) throw new Oops(400, 'That date looks wrong.');
  return {
    id, date: e.date, mood: str(e.mood, 20), title: str(e.title, 300), text: str(e.text, 1e6),
    good: str(e.good, 2000), song: str(e.song, 300), paper: str(e.paper, 20), sealed: day(e.sealed),
    photos: (Array.isArray(e.photos) ? e.photos : [])
      .filter(p => p && PHOTO_NAME.test(p.file)).map(p => ({ file: p.file, caption: str(p.caption, 300) })),
    replies: (Array.isArray(e.replies) ? e.replies : [])
      .map(r => ({ date: day(r.date), text: str(r.text, 20000) })),
    created: Number(e.created) || Date.now(), updated: Date.now(),
  };
}

async function handle(req, res) {
  // Only pages opened from this computer's own address may talk to the journal.
  if (![`localhost:${PORT}`, `127.0.0.1:${PORT}`].includes(req.headers.host)) throw new Oops(403, 'Nope.');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  res.setHeader('Content-Security-Policy',
    "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; frame-ancestors 'none'; form-action 'none'");

  const url = new URL(req.url, URL_).pathname;
  const { method } = req;

  if (method === 'GET' && url === '/') {
    // Every fresh open starts sealed again.
    return sendFile(res, path.join(ROOT, 'index.html'),
      { 'Cache-Control': 'no-store', 'Set-Cookie': 'journal=; Max-Age=0; Path=/' });
  }
  if (method === 'GET' && STATIC.test(url)) return sendFile(res, path.join(ROOT, url), { 'Cache-Control': 'no-cache' });

  if (url.startsWith('/api/') && req.headers['x-journal'] !== '1') throw new Oops(403, 'Nope.');

  if (method === 'GET' && url === '/api/hello') {
    const s = settings();
    return send(res, 200, { ready: !!s.name, name: s.name || '', theme: s.theme || 'sage', locked: !unlocked(req) });
  }
  if (method === 'POST' && url === '/api/unlock') {
    const { pass } = await json(req);
    const s = settings();
    await new Promise(r => setTimeout(r, 350)); // slows down guessing
    if (s.passHash && !crypto.timingSafeEqual(Buffer.from(hash(String(pass), s.passSalt)), Buffer.from(s.passHash)))
      throw new Oops(403, 'That is not the passcode.');
    return send(res, 200, { ok: true }, newSession());
  }

  if (!unlocked(req)) throw new Oops(401, 'The journal is locked.');

  if (method === 'GET' && url === '/api/all') {
    const { passHash, passSalt, ...s } = settings();
    const { list, unreadable } = loadEntries();
    return send(res, 200, { settings: { ...s, hasPass: !!passHash }, entries: list, unreadable });
  }
  if (method === 'POST' && url === '/api/settings') {
    const b = await json(req), s = settings();
    if ('name' in b) s.name = String(b.name).trim().slice(0, 60) || s.name;
    if ('theme' in b) s.theme = b.theme === 'mocha' ? 'mocha' : 'sage';
    if ('photo' in b) s.photo = PHOTO_NAME.test(b.photo) ? b.photo : '';
    if ('quotes' in b) s.quotes = (Array.isArray(b.quotes) ? b.quotes : []).map(q => String(q).trim().slice(0, 400)).filter(Boolean);
    let headers = {};
    if (b.pass === null) { delete s.passHash; delete s.passSalt; }
    else if (b.pass) {
      s.passSalt = crypto.randomBytes(16).toString('hex');
      s.passHash = hash(String(b.pass), s.passSalt);
      sessions = new Set();
      headers = newSession();
    }
    writeSafe(SETTINGS, JSON.stringify(s, null, 2));
    return send(res, 200, { ok: true }, headers);
  }
  if (method === 'POST' && url === '/api/photos') {
    const ext = PHOTO_EXT[req.headers['content-type']];
    if (!ext) throw new Oops(415, 'That is not a photo I can keep.');
    const buf = await body(req, 40e6);
    const file = crypto.randomBytes(12).toString('hex') + ext;
    writeSafe(path.join(PHOTOS, file), buf);
    return send(res, 200, { file });
  }
  if (method === 'POST' && url === '/api/open-folder') {
    spawn('explorer.exe', [DATA], { detached: true, stdio: 'ignore' }).unref();
    return send(res, 200, { ok: true });
  }

  let m = /^\/api\/entries\/([^/]+)(\/restore)?$/.exec(url);
  if (m) {
    const id = m[1];
    if (!ENTRY_ID.test(id)) throw new Oops(400, 'Bad entry.');
    const file = path.join(ENTRIES, `${id}.json`), bin = path.join(TRASH, `${id}.json`);
    if (method === 'PUT') {
      const e = cleanEntry(id, await json(req));
      writeSafe(file, JSON.stringify(e, null, 2));
      return send(res, 200, e);
    }
    if (method === 'DELETE') { fs.renameSync(file, bin); return send(res, 200, { ok: true }); }
    if (method === 'POST' && m[2]) { fs.renameSync(bin, file); return send(res, 200, { ok: true }); }
  }

  m = /^\/photos\/([^/]+)$/.exec(url);
  if (method === 'GET' && m && PHOTO_NAME.test(m[1]))
    return sendFile(res, path.join(PHOTOS, m[1]), { 'Cache-Control': 'no-store' });

  throw new Oops(404, 'Not found');
}

function openWindow() {
  if (process.env.JOURNAL_NO_OPEN) return;
  const edge = [process.env['ProgramFiles(x86)'], process.env.ProgramFiles].filter(Boolean)
    .map(p => path.join(p, 'Microsoft/Edge/Application/msedge.exe')).find(p => fs.existsSync(p));
  const child = edge
    ? spawn(edge, [`--app=${URL_}`, '--window-size=1280,860'], { detached: true, stdio: 'ignore' })
    : spawn('explorer.exe', [URL_], { detached: true, stdio: 'ignore' });
  child.unref();
}

const server = http.createServer((req, res) => {
  handle(req, res).catch(e => {
    if (!(e instanceof Oops)) console.error(e);
    if (!res.headersSent) send(res, e.code_ || 500, { error: e instanceof Oops ? e.message : 'Something went wrong while saving.' });
  });
});
server.on('error', e => {
  if (e.code !== 'EADDRINUSE') throw e;
  openWindow(); // the journal is already running, so just show it
  setTimeout(() => process.exit(0), 500);
});
server.listen(PORT, '127.0.0.1', () => {
  for (const d of [ENTRIES, PHOTOS, TRASH]) fs.mkdirSync(d, { recursive: true });
  console.log(`Your journal is open at ${URL_}`);
  openWindow();
});
