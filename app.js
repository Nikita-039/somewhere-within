'use strict';
/* ---------- small helpers ---------- */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pick = a => a[Math.floor(Math.random() * a.length)];
const wait = ms => new Promise(r => setTimeout(r, ms));
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const plural = (n, w, ws = w + 's') => `${n} ${n === 1 ? w : ws}`;

const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const today = () => iso(new Date());
const asDate = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const fmt = (s, o = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) => asDate(s).toLocaleDateString('en-GB', o);
const short = s => fmt(s, { day: 'numeric', month: 'short', year: 'numeric' });
const daysBetween = (a, b) => Math.round((asDate(b) - asDate(a)) / 864e5);
const ago = s => {
  const n = daysBetween(s, today());
  if (n === 0) return 'today';
  if (n === 1) return 'yesterday';
  if (n < 0) return `in ${plural(-n, 'day')}`;
  return `${plural(n, 'day')} ago`;
};

/* ---------- words and moods ---------- */
const MOODS = {
  golden: { name: 'Golden', art: '<circle cx="16" cy="16" r="5.500"/><path d="M16 4v4M16 24v4M4 16h4M24 16h4M7.500 7.500l2.800 2.800M21.700 21.700l2.800 2.800M24.500 7.500l-2.800 2.800M10.300 21.700l-2.800 2.800"/>' },
  good: { name: 'Good', art: '<path d="M7 25C6 13 13 7 26 7c0 13-7 19-16 16M7 26c3-7 7-10 12-13"/>' },
  soft: { name: 'Soft', art: '<path d="M7 12h15v7a6 6 0 0 1-6 6h-3a6 6 0 0 1-6-6zM22 14h2a3 3 0 0 1 0 6h-2M12 8c-1-2 1-2 0-4M17 8c-1-2 1-2 0-4"/>' },
  meh: { name: 'Meh', art: '<path d="M10 22a5 5 0 0 1 0-10 7 7 0 0 1 13-1 5.500 5.500 0 0 1 0 11z"/>' },
  heavy: { name: 'Heavy', art: '<path d="M10 18a5 5 0 0 1 0-10 7 7 0 0 1 13-1 5.500 5.500 0 0 1 0 11zM11 22l-1 4M17 22l-1 4M23 22l-1 4"/>' },
  stormy: { name: 'Stormy', art: '<path d="M10 17a5 5 0 0 1 0-10 7 7 0 0 1 13-1 5.500 5.500 0 0 1 0 11M17 13l-4 7h6l-4 7"/>' },
};
const moodIcon = m => MOODS[m] ? `<svg class="mood" data-m="${m}" viewBox="0 0 32 32" aria-hidden="true">${MOODS[m].art}</svg>` : '';

const QUOTES = [
  'You are allowed to be a work in progress and a whole person on the same day.',
  'Some days are for blooming. Some are for staying in bed with the curtains closed.',
  'Nobody is grading this. Come sit down.',
  'You have survived every day you thought you would not.',
  'Small days count too.',
  'Be gentle. You are somebody’s favourite memory.',
  'It does not have to be beautiful to be worth keeping.',
  'One day you will miss an ordinary Tuesday. Write it down.',
  'Rest is part of the story as well.',
  'The version of you from last year would love to hear how it went.',
  'Everything you feel is welcome here.',
  'Slow is still moving.',
];
const PROMPTS = [
  'What happened, how did it feel, and why do you think it felt that way?',
  'What is something you would only say here?',
  'Describe today by its smells, sounds and light.',
  'What made you laugh, even a little?',
  'What are you carrying that is not yours to carry?',
  'What did you eat, wear, and overthink?',
  'Who made today softer?',
  'What do you want to remember about this exact week?',
  'If today was a song, which one and why?',
  'What would you tell a friend who had the day you just had?',
  'What are you secretly proud of?',
  'What is annoying you? All of it. Go on.',
];
const PAPERS = { hand: 'Handwritten', serif: 'Storybook', type: 'Typewriter' };
const LEAF = `<svg class="leaf" viewBox="0 0 120 260" aria-hidden="true"><path class="stem" d="M60 256C56 190 66 110 58 14"/>${
  [[60, 40, -1], [60, 62, 1], [61, 92, -1], [61, 114, 1], [61, 146, -1], [60, 168, 1], [59, 200, -1], [59, 218, 1]]
    .map(([x, y, s], i) => { const l = 26 + i * 3; return `<path d="M${x} ${y + 14}C${x + s * 8} ${y - 12} ${x + s * l} ${y - 22} ${x + s * (l + 14)} ${y - 18}C${x + s * (l + 8)} ${y + 4} ${x + s * 22} ${y + 18} ${x} ${y + 14}Z"/>`; }).join('')
}<path d="M58 30C46 18 50 4 58 0c8 6 10 20 0 30z"/></svg>`;

/* ---------- talking to the notebook on disk ---------- */
let S = { settings: {}, entries: [] };

async function api(method, url, data, type) {
  let r;
  try {
    r = await fetch(url, {
      method,
      headers: { 'X-Journal': '1', ...(data !== undefined && { 'Content-Type': type || 'application/json' }) },
      body: data === undefined ? undefined : type ? data : JSON.stringify(data),
    });
  } catch { throw new Error('I can’t reach your journal. Double-click “Open my journal” again. Your draft is safe here.'); }
  const out = await r.json();
  if (r.status === 401) throw new Error('Your journal is locked. Refresh to unlock it. Your draft is safe.');
  if (!r.ok) throw new Error(out.error || 'Something went wrong.');
  return out;
}
const sortEntries = () => S.entries.sort((a, b) => b.date.localeCompare(a.date) || b.created - a.created);
async function loadAll() {
  S = await api('GET', '/api/all');
  sortEntries();
  if (S.unreadable.length) toast(`Couldn’t read ${plural(S.unreadable.length, 'file')} in your entries folder: ${S.unreadable.join(', ')}`);
}
async function saveEntry(e) {
  const saved = await api('PUT', `/api/entries/${e.id}`, e);
  S.entries = S.entries.filter(x => x.id !== saved.id).concat(saved);
  sortEntries();
  return saved;
}

let toastTimer;
function toast(msg, action, fn) {
  const t = $('#toast');
  t.textContent = msg;
  if (action) {
    const b = document.createElement('button');
    b.textContent = action;
    b.onclick = () => { t.className = ''; fn(); };
    t.append(b);
  }
  t.className = 'on';
  // An open dialog sits above the page, so the message has to move inside it.
  ($('dialog[open]') || document.body).append(t);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.className = ''; }, action ? 9000 : 5000);
}
const guard = fn => async (...a) => { try { return await fn(...a); } catch (e) { toast(e.message); } };

/* ---------- photos ---------- */
async function uploadPhoto(file) {
  let blob = file;
  if (file.type !== 'image/gif') {
    let bmp;
    try { bmp = await createImageBitmap(file); }
    catch { throw new Error(`I can’t open “${file.name || 'that photo'}”. If it’s from an iPhone (HEIC), save it as JPG first.`); }
    const k = Math.min(1, 2400 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(bmp, 0, 0, c.width, c.height);
    blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .9));
  }
  return (await api('POST', '/api/photos', blob, blob.type)).file;
}
const polaroid = (p, i = 0, extra = '') => `<figure class="polaroid" style="--r:${[-3, 2.2, -1.4, 3][i % 4]}deg"><i class="tape"></i>
  <img src="/photos/${esc(p.file)}" alt="${esc(p.caption || 'A photo from this day')}" loading="lazy">${extra || `<figcaption>${esc(p.caption)}</figcaption>`}</figure>`;

/* ---------- the envelope at the door ---------- */
const quotes = () => S.settings.quotes?.length ? S.settings.quotes : QUOTES;
const motes = `<div class="motes" aria-hidden="true">${Array.from({ length: 14 }, (_, i) =>
  `<i style="left:${(i * 37 + 9) % 100}%;top:${(i * 53 + 20) % 100}%;--d:${11 + i % 5 * 3}s;--w:-${i * 1.7}s"></i>`).join('')}</div>`;

function setup() {
  const c = $('#cover');
  c.innerHTML = `<div class="window"></div>${LEAF}${motes}
    <form class="paper welcome" autocomplete="off">
      <h1>This one is just for you</h1>
      <p>A quiet place for good days, bad days and everything in between. Tell me a little and I’ll seal your envelope.</p>
      <label for="s-name">What should I call you?</label>
      <input id="s-name" required maxlength="60">
      <label for="s-photo">A photo of you, to greet you every time</label>
      <div class="pickphoto"><img id="s-prev" alt="" hidden><input id="s-photo" type="file" accept="image/*"></div>
      <fieldset><legend>Your colours</legend>${themePicker('sage')}</fieldset>
      <label for="s-pass">A passcode, if you want one</label>
      <input id="s-pass" type="password" autocomplete="new-password" maxlength="100" placeholder="Leave empty for none">
      <button class="btn">Seal my envelope</button>
    </form>`;
  bindTheme(c);
  let photo = '', uploading = null;
  $('#s-photo').onchange = guard(async ev => {
    const f = ev.target.files[0]; if (!f) return;
    uploading = uploadPhoto(f);
    try { photo = await uploading; } finally { uploading = null; }
    $('#s-prev').src = `/photos/${photo}`; $('#s-prev').hidden = false;
  });
  $('form', c).onsubmit = guard(async ev => {
    ev.preventDefault();
    if (uploading) photo = await uploading;
    const theme = $('input[name=theme]:checked', c).value;
    await api('POST', '/api/settings', { name: $('#s-name').value, theme, photo, pass: $('#s-pass').value || undefined });
    envelope({ name: $('#s-name').value.trim(), locked: false });
  });
}

function envelope({ name, locked }) {
  const c = $('#cover');
  c.innerHTML = `<div class="window"></div>${LEAF}${LEAF}${motes}
    <div class="env">
      <div class="env-back"></div>
      <div class="env-flap"></div>
      <div class="env-in"></div>
      <div class="env-front"></div>
      <p class="addr">For ${esc(name)}, <span>with love, from me</span></p>
      <button class="seal" aria-label="Open the envelope"><span></span><span></span></button>
      <button class="btn enter" hidden>Come in</button>
    </div>
    <form class="pass" ${locked ? '' : 'hidden'}><label for="passcode">Your passcode</label>
      <input id="passcode" type="password" autocomplete="off"><button class="btn small">Unlock</button></form>
    <p class="hint">${locked ? '' : 'Press the seal'}</p>`;
  const env = $('.env', c), pass = $('.pass', c);
  let busy = false;

  const open = async () => {
    if (busy) return; busy = true;
    try { await loadAll(); } catch (e) { busy = false; throw e; }
    pass.hidden = true; $('.hint', c).textContent = '';
    const s = S.settings;
    $('.env-in').innerHTML = `
      ${s.photo ? `<figure class="polaroid me"><img src="/photos/${esc(s.photo)}" alt="You"><figcaption>${esc(s.name)}</figcaption></figure>` : ''}
      <blockquote class="note ${s.photo ? '' : 'solo'}">${esc(pick(quotes()))}</blockquote>`;
    await wait(30);
    env.classList.add('cracked');
    await wait(calm() ? 0 : 550);
    env.classList.add('open');
    await wait(calm() ? 0 : 750);
    env.classList.add('out');
    $('.seal', c).hidden = true;
    const b = $('.enter', c); b.hidden = false; b.focus({ preventScroll: true });
    b.onclick = enter;
  };
  $('.seal', c).onclick = guard(async () => locked ? $('#passcode').focus() : open());
  pass.onsubmit = guard(async ev => {
    ev.preventDefault();
    try { await api('POST', '/api/unlock', { pass: $('#passcode').value }); }
    catch (e) {
      $('#passcode').select();
      if (!calm()) env.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-9px)' }, { transform: 'translateX(9px)' }, { transform: 'translateX(0)' }], 260);
      throw e;
    }
    locked = false; $("#toast").className = "";
    await open();
  });
  if (locked) $('#passcode').focus();
}

async function enter() {
  $('#app').hidden = false;
  $('.brand').textContent = `${S.settings.name}’s journal`;
  route();
  const c = $('#cover');
  if (!calm()) await c.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(1.06)' }], { duration: 600, easing: 'ease-in' }).finished;
  c.hidden = true; c.innerHTML = '';
}

/* ---------- pieces shared between pages ---------- */
const isSealed = e => !!e.sealed && e.sealed > today();
const openEntries = () => S.entries.filter(e => !isSealed(e));
const heading = e => e.title || e.text.trim().split('\n')[0].slice(0, 60) || (e.photos.length ? 'A few photos' : 'A quiet page');

function card(e) {
  if (isSealed(e)) return `<button class="card sealed" data-open="${esc(e.id)}"><span class="mini"><i></i></span>
    <b>A letter to later you</b><span class="when">Opens ${short(e.sealed)}</span></button>`;
  const p = e.photos[0];
  return `<button class="card" data-open="${esc(e.id)}">
    ${p ? `<img src="/photos/${esc(p.file)}" alt="" loading="lazy">` : ''}
    <span class="when">${moodIcon(e.mood)}${short(e.date)}</span>
    <b>${esc(heading(e))}</b>
    ${p ? '' : `<span class="bit">${esc(e.text.slice(0, 190))}</span>`}</button>`;
}
const cards = list => `<div class="cards">${list.map(card).join('')}</div>`;

function letter(e) {
  const since = openEntries().filter(x => x.date > e.date);
  const bright = since.filter(x => ['golden', 'good', 'soft'].includes(x.mood)).length;
  const latest = since[0];
  return `<article class="paper letter p-${esc(e.paper || 'hand')}">
    <p class="when">${moodIcon(e.mood)}<span>${fmt(e.date)}</span></p>
    <h2>${esc(heading(e))}</h2>
    ${e.text ? `<div class="text">${esc(e.text)}</div>` : ''}
    ${e.photos.length ? `<div class="pics">${e.photos.map((p, i) => polaroid(p, i)).join('')}</div>` : ''}
    ${e.good ? `<p class="good"><b>One good thing</b>${esc(e.good)}</p>` : ''}
    ${e.song ? `<p class="good"><b>Playing in the background</b>${esc(e.song)}</p>` : ''}
    ${since.length ? `<p class="far">That was <b>${ago(e.date)}</b>. Since then you’ve kept ${plural(since.length, 'more memory', 'more memories')}${
      bright ? `, and ${bright === since.length && bright > 1 ? 'all' : bright} of them ${bright === 1 ? 'was' : 'were'} golden, good or soft` : ''}.
      ${latest.mood && e.mood && latest.mood !== e.mood && MOODS[latest.mood] && MOODS[e.mood] ? `You felt ${MOODS[e.mood].name.toLowerCase()} then. Most recently, you felt ${MOODS[latest.mood].name.toLowerCase()}.` : ''}</p>` : ''}
    ${e.replies.map(r => `<div class="reply"><span>${short(r.date)}, from later you</span><p>${esc(r.text)}</p></div>`).join('')}
    <form class="replyform"><label for="reply">Write back to the you from this day</label>
      <textarea id="reply" rows="2" placeholder="Hey, about that thing you were worried about…"></textarea>
      <button class="btn small">Tuck it in</button></form>
  </article>`;
}
function bindLetter(root, e, refresh) {
  $('.replyform', root).onsubmit = guard(async ev => {
    ev.preventDefault();
    const text = $('#reply', root).value.trim(); if (!text) return;
    refresh(await saveEntry({ ...e, replies: [...e.replies, { date: today(), text }] }));
    toast('Tucked in with the letter.');
  });
}

function read(id) {
  const d = $('#reader'), e = S.entries.find(x => x.id === id);
  if (!e) return;
  if (isSealed(e)) {
    d.innerHTML = `<article class="paper letter"><h2>Not yet</h2>
      <p>You sealed this on ${short(e.date)}. It opens on ${fmt(e.sealed)}, ${ago(e.sealed)}.</p>
      <div class="row"><button class="btn small" data-x="close">I’ll wait</button><button class="link" data-x="break">Break the seal early</button></div></article>`;
  } else {
    d.innerHTML = `<div class="row tools"><button class="link" data-x="edit">Edit</button><button class="link" data-x="bin">Remove</button>
      <button class="btn small" data-x="close">Close</button></div>${letter(e)}`;
    bindLetter(d, e, s => { read(s.id); });
  }
  $$('[data-x]', d).forEach(b => {
    b.onclick = guard(async () => {
      const x = b.dataset.x;
      if (x === 'break') { await saveEntry({ ...e, sealed: '' }); route(); return read(id); }
      if (x === 'edit') { d.close(); location.hash = `write/${id}`; return; }
      if (x === 'bin') {
        await api('DELETE', `/api/entries/${id}`);
        S.entries = S.entries.filter(y => y.id !== id);
        d.close(); route();
        toast('Memory removed.', 'Undo', guard(async () => {
          await api('POST', `/api/entries/${id}/restore`); await loadAll(); route();
        }));
        return;
      }
      d.close();
    });
  });
  if (!d.open) d.showModal();
  d.scrollTop = 0;
}

/* ---------- pages ---------- */
const view = $('#view');
const empty = (title, line, btn = 'Write something') => `<div class="empty"><div class="mini big"><i></i></div><h2>${title}</h2><p>${line}</p><a class="btn" href="#write">${btn}</a></div>`;

const moodButtons = (chosen, name = 'mood') => `<div class="moods">${Object.entries(MOODS).map(([k, m]) =>
  `<label><input type="radio" name="${name}" value="${k}" ${k === chosen ? 'checked' : ''}>${moodIcon(k)}<span>${m.name}</span></label>`).join('')}</div>`;

function pageToday() {
  const h = new Date().getHours(), s = S.settings, now = today();
  const hello = h < 5 ? 'Still up' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  const seen = openEntries();
  const sameDay = seen.filter(e => e.date !== now && e.date.slice(5) === now.slice(5));
  const opened = S.entries.filter(e => e.sealed === now);
  const next = new Date().getFullYear() + 1, left = daysBetween(now, `${next}-01-01`);
  const wrote = seen.some(e => e.date === now);
  view.innerHTML = `
    <section class="desk">
      <div class="paper ask"><i class="tape"></i>
        <p class="when">${fmt(now)}</p>
        <h1>${hello}, ${esc(s.name)}</h1>
        <p>${wrote ? 'You’ve already written today. There’s always room for more.' : 'How did today feel? Pick one and start writing.'}</p>
        ${moodButtons('')}
        <a class="start" href="#write">Dear diary…</a>
      </div>
      <div class="pin">
        ${s.photo ? polaroid({ file: s.photo, caption: 'hi, you' }, 1) : ''}
        <blockquote class="note">${esc(pick(quotes()))}</blockquote>
        ${LEAF}
      </div>
    </section>
    ${opened.length ? `<section><h2>A letter you sealed opens today</h2>${cards(opened)}</section>` : ''}
    ${left <= 31 ? `<section class="strip"><div><h2>${left === 1 ? 'Tomorrow is' : `${left} days until`} ${next}</h2><p>Write a letter to the you at the end of it, and seal it until then.</p></div>
      <a class="btn" href="#write/letter">Write to later me</a></section>` : ''}
    ${sameDay.length ? `<section><h2>On this day</h2>${cards(sameDay)}</section>` : ''}
    ${S.entries.length ? `<section><h2>Lately</h2>${cards(S.entries.slice(0, 6))}</section>` : ''}`;
  $$('input[name=mood]', view).forEach(i => { i.onclick = () => { startMood = i.value; location.hash = 'write'; }; });
}

let filter = { q: '', mood: '' };
function pageMemories() {
  if (!S.entries.length) { view.innerHTML = empty('No memories yet', 'The first one doesn’t have to be a big one.'); return; }
  view.innerHTML = `<h1>Memories</h1>
    <div class="filters"><input id="q" type="search" placeholder="Search your words" aria-label="Search your words" value="${esc(filter.q)}">
    <select id="fm" aria-label="Mood"><option value="">Every mood</option>${Object.entries(MOODS).map(([k, m]) => `<option value="${k}" ${k === filter.mood ? 'selected' : ''}>${m.name}</option>`).join('')}</select></div>
    <div id="list"></div>`;
  const draw = () => {
    const q = filter.q.trim().toLowerCase();
    const list = S.entries.filter(e => (!filter.mood || (!isSealed(e) && e.mood === filter.mood)) &&
      (!q || (!isSealed(e) && [e.title, e.text, e.good, e.song, fmt(e.date), ...e.photos.map(p => p.caption)].join(' ').toLowerCase().includes(q))));
    const months = new Map();
    for (const e of list) { const k = e.date.slice(0, 7); months.set(k, [...(months.get(k) || []), e]); }
    $('#list').innerHTML = list.length
      ? [...months].map(([k, l]) => `<section><h2>${fmt(`${k}-01`, { month: 'long', year: 'numeric' })}</h2>${cards(l)}</section>`).join('')
      : '<p class="none">Nothing matches that. Try another word or mood.</p>';
  };
  $('#q').oninput = ev => { filter.q = ev.target.value; draw(); };
  $('#fm').onchange = ev => { filter.mood = ev.target.value; draw(); };
  draw();
}

let lastShuffle = '';
function pageShuffle() {
  const pool = openEntries();
  if (!pool.length) { view.innerHTML = empty('Nothing to shuffle yet', 'Keep a few days first, then come back and let one find you.'); return; }
  view.innerHTML = `<div class="shuffle"><h1>Pick a day, any day</h1>
    <p>One of your ${plural(pool.length, 'memory', 'memories')} is about to find you.</p>
    <div class="deck" aria-hidden="true">${Array.from({ length: 7 }, (_, i) => `<div class="mini" style="--i:${i - 3}"><i></i></div>`).join('')}</div>
    <button class="btn" id="go">Shuffle</button><div id="found"></div></div>`;
  $('#go').onclick = async () => {
    const go = $('#go'), found = $('#found'), deck = $$('.deck .mini');
    go.disabled = true; found.innerHTML = '';
    if (!calm()) {
      await Promise.all(deck.map((el, i) => {
        const at = x => `translateX(${x * 52}px) rotate(${x * 5}deg)`, r = () => Math.random() * 6 - 3;
        return el.animate([{ transform: at(i - 3) }, { transform: at(0) }, { transform: `${at(r())} translateY(-34px)` }, { transform: at(r()) },
          { transform: `${at(r())} translateY(26px)` }, { transform: at(0) }, { transform: at(i - 3) }], { duration: 1500, easing: 'ease-in-out' }).finished;
      }));
      await pick(deck).animate([{}, { translate: '0 -46px' }, { translate: '0 60px', opacity: 0 }], { duration: 700, easing: 'ease-in' }).finished;
    }
    if (!found.isConnected) return; // the page was changed mid-shuffle
    const choices = pool.filter(e => e.id !== lastShuffle);
    const show = e => { found.innerHTML = letter(e); bindLetter(found, e, show); };
    const e = pick(choices.length ? choices : pool);
    lastShuffle = e.id;
    show(e);
    go.disabled = false; go.textContent = 'Shuffle again';
    found.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'start' });
  };
}

let yearShown = 0;
function pageYear() {
  yearShown ||= new Date().getFullYear();
  const y = yearShown, seen = openEntries().filter(e => e.date.startsWith(`${y}-`)), byDay = {};
  for (const e of seen) (byDay[e.date] ||= []).push(e);
  const count = Object.keys(MOODS).map(k => [k, seen.filter(e => e.mood === k).length]);
  const max = Math.max(1, ...count.map(c => c[1]));
  view.innerHTML = `<div class="yearhead"><button class="link" id="prev">${y - 1}</button><h1>${y}</h1><button class="link" id="next">${y + 1}</button></div>
    <p class="sub">${seen.length ? `${plural(Object.keys(byDay).length, 'day')} kept so far. Press a coloured day to go back to it.` : 'Every day you write will colour in one square.'}</p>
    <div class="months">${Array.from({ length: 12 }, (_, m) => {
      const first = new Date(y, m, 1), n = new Date(y, m + 1, 0).getDate(), pad = (first.getDay() + 6) % 7;
      return `<section class="month"><h2>${first.toLocaleDateString('en-GB', { month: 'long' })}</h2><div class="days">${'<span></span>'.repeat(pad)}${
        Array.from({ length: n }, (_, d) => {
          const key = iso(new Date(y, m, d + 1)), e = byDay[key];
          const now = key === today() ? ' now' : '';
          return e ? `<button class="d${now}" data-m="${esc(e[0].mood || 'none')}" data-open="${esc(e[0].id)}" title="${short(key)}: ${esc(heading(e[0]))}" aria-label="${short(key)}: ${esc(heading(e[0]))}">${d + 1}</button>` : `<span class="d${now}">${d + 1}</span>`;
        }).join('')}</div></section>`;
    }).join('')}</div>
    <section class="tally"><h2>How ${y} felt</h2>${count.map(([k, n]) => `<div>${moodIcon(k)}<span>${MOODS[k].name}</span><i data-m="${k}" style="--v:${n / max}"></i><b>${n}</b></div>`).join('')}</section>`;
  $('#prev').onclick = () => { yearShown--; pageYear(); };
  $('#next').onclick = () => { yearShown++; pageYear(); };
}

function pagePhotos() {
  const all = openEntries().flatMap(e => e.photos.map(p => ({ ...p, e })));
  if (!all.length) { view.innerHTML = empty('An empty wall', 'Add photos to any memory and they’ll all hang here together.', 'Add a memory'); return; }
  view.innerHTML = `<h1>Photos</h1><div class="wall">${all.map((p, i) =>
    `<button data-open="${esc(p.e.id)}" aria-label="Open ${short(p.e.date)}">${polaroid({ file: p.file, caption: p.caption || short(p.e.date) }, i)}</button>`).join('')}</div>`;
}

/* ---------- writing ---------- */
// Eats the page from the bottom up. The glow on the edge comes from .burning in the stylesheet.
async function burn(page) {
  document.activeElement?.blur();
  if (calm()) return;
  const n = 70, seen = Math.min(100, (innerHeight - page.getBoundingClientRect().top) / page.offsetHeight * 100 + 6);
  const rough = Array.from({ length: n + 1 }, (_, i) => Math.sin(i / 4.3) * 2.6 + Math.sin(i / 1.7) * 1.1 + Math.random() * 1.5);
  const at = y => `polygon(0 -4%, 100% -4%, ${rough.map((r, i) => `${100 - i / n * 100}% ${Math.max(-4, y + r * (y > 0 ? 1 : 0)).toFixed(2)}%`).join(', ')})`;
  page.classList.add('burn');
  view.classList.add('burning');
  try { await page.animate([{ clipPath: at(seen) }, { clipPath: at(-4) }], { duration: 2600, easing: 'ease-in-out', fill: 'forwards' }).finished; }
  finally { view.classList.remove('burning'); }
}
let startMood = '';
let leaveWrite = null;
const drafts = {
  get: k => { try { return JSON.parse(localStorage.getItem(`draft:${k}`)); } catch { return null; } },
  set: (k, v) => localStorage.setItem(`draft:${k}`, JSON.stringify(v)),
  drop: k => localStorage.removeItem(`draft:${k}`),
};
function pageWrite(arg) {
  const old = S.entries.find(e => e.id === arg && !isSealed(e));
  const isLetter = arg === 'letter', key = old ? old.id : isLetter ? 'letter' : 'new';
  const saved = drafts.get(key);
  const blank = { date: today(), mood: '', title: '', text: '', good: '', song: '', paper: localStorage.getItem('paper') || 'hand', sealed: '', photos: [], replies: [] };
  const e = { ...blank, ...(isLetter && { title: 'Dear later me', sealed: `${new Date().getFullYear() + 1}-12-31` }), ...old, ...saved };
  if (startMood) { e.mood = startMood; startMood = ''; }
  const hasDraft = !!saved;

  view.innerHTML = `<form class="paper sheet p-${esc(e.paper)}" autocomplete="off">
    <div class="row top"><input type="date" id="w-date" aria-label="Date" value="${esc(e.date)}" required>
      <select id="w-paper" aria-label="Writing style">${Object.entries(PAPERS).map(([k, n]) => `<option value="${k}" ${k === e.paper ? 'selected' : ''}>${n}</option>`).join('')}</select>
      <span id="w-status" role="status">${hasDraft ? 'Picked up where you left off' : ''}</span></div>
    ${moodButtons(e.mood)}
    <input id="w-title" aria-label="Title" placeholder="Give today a name" maxlength="300" value="${esc(e.title)}">
    <textarea id="w-text" aria-label="Your words" placeholder="Rant, ramble, remember. No one else is here.">${esc(e.text)}</textarea>
    <p class="row prompt"><button type="button" class="link" id="w-prompt">I don’t know what to write</button><span></span></p>
    <div class="pics" id="w-pics"></div>
    <label class="drop" for="w-files"><b>Add photos</b><span>Choose them, drop them here, or paste</span><input id="w-files" type="file" accept="image/*" multiple></label>
    <div class="pair"><div><label for="w-good">One good thing, however tiny</label><input id="w-good" value="${esc(e.good)}"></div>
      <div><label for="w-song">Song of the day</label><input id="w-song" value="${esc(e.song)}"></div></div>
    <div class="sealrow"><label for="w-sealed">Seal it until (optional)</label><input type="date" id="w-sealed" min="${today()}" value="${esc(e.sealed)}">
      <span>It stays closed, even to you, until that day.</span></div>
    <div class="row end"><button class="btn">${old ? 'Save changes' : 'Keep this memory'}</button>
      ${old ? '<button type="button" class="link" id="w-discard">Discard changes</button>' : '<button type="button" class="link" id="w-burn">Burn it instead</button>'}</div>
  </form>`;

  const form = $('.sheet'), status = $('#w-status'), text = $('#w-text');
  let done = false, timer, uploads = 0;
  const collect = () => Object.assign(e, {
    date: $('#w-date').value || e.date, mood: $('input[name=mood]:checked', form)?.value || '', title: $('#w-title').value, text: text.value,
    good: $('#w-good').value, song: $('#w-song').value, paper: $('#w-paper').value, sealed: $('#w-sealed').value,
  });
  const keepDraft = () => {
    clearTimeout(timer);
    if (done || !form.isConnected) return;
    collect();
    const { replies, ...d } = e; // replies always come from the saved copy
    try { drafts.set(key, d); status.textContent = 'Draft kept'; } catch { status.textContent = 'Couldn’t keep a draft. Save soon.'; }
  };
  const touch = () => { clearTimeout(timer); timer = setTimeout(keepDraft, 500); };
  leaveWrite = () => { if (timer) keepDraft(); };
  const grow = () => { const y = scrollY; text.style.height = 'auto'; text.style.height = `${text.scrollHeight + 4}px`; scrollTo(0, y); };

  const drawPics = () => {
    $('#w-pics').innerHTML = e.photos.map((p, i) => polaroid(p, i,
      `<input data-cap="${i}" aria-label="Caption" placeholder="Write a caption" maxlength="300" value="${esc(p.caption)}"><button type="button" class="link" data-off="${i}">Take off</button>`)).join('');
  };
  const addPhotos = async files => {
    const imgs = [...files].filter(f => f.type.startsWith('image/') || /\.(hei[cf]|jpe?g|png|webp|gif)$/i.test(f.name));
    for (const f of imgs) {
      uploads++; status.textContent = 'Developing your photo…';
      try { e.photos = [...e.photos, { file: await uploadPhoto(f), caption: '' }]; drawPics(); keepDraft(); }
      catch (err) { toast(err.message); status.textContent = ''; }
      finally { uploads--; }
    }
  };
  $('#w-pics').oninput = ev => { const i = ev.target.dataset.cap; if (i !== undefined) e.photos[i] = { ...e.photos[i], caption: ev.target.value }; };
  $('#w-pics').onclick = ev => { const i = ev.target.dataset.off; if (i !== undefined) { e.photos = e.photos.filter((_, n) => n !== +i); drawPics(); keepDraft(); } };
  $('#w-files').onchange = ev => { addPhotos(ev.target.files); ev.target.value = ''; };
  form.ondragover = ev => { ev.preventDefault(); form.classList.add('over'); };
  form.ondragleave = () => form.classList.remove('over');
  form.ondrop = ev => { ev.preventDefault(); form.classList.remove('over'); addPhotos(ev.dataTransfer.files); };
  form.onpaste = ev => { if (ev.clipboardData.files.length) { ev.preventDefault(); addPhotos(ev.clipboardData.files); } };

  form.addEventListener('input', touch);
  text.addEventListener('input', grow);
  $('#w-paper').onchange = ev => { form.className = `paper sheet p-${ev.target.value}`; localStorage.setItem('paper', ev.target.value); grow(); };
  $('#w-prompt').onclick = () => { $('.prompt span').textContent = pick(PROMPTS); $('#w-prompt').textContent = 'Another one'; };

  form.onsubmit = guard(async ev => {
    ev.preventDefault();
    if (uploads) return toast('One second, your photo is still being added.');
    collect();
    if (!e.text.trim() && !e.title.trim() && !e.photos.length && !e.mood && !e.good.trim()) return toast('Leave at least one word, photo or mood.');
    if (done) return;
    done = true;
    try {
      const kept = await saveEntry({ ...e, replies: old ? S.entries.find(x => x.id === old.id)?.replies || [] : [],
        id: old ? old.id : `${e.date}-${crypto.randomUUID().slice(0, 8)}` });
      clearTimeout(timer); drafts.drop(key); leaveWrite = null;
      location.hash = 'today';
      if (isSealed(kept)) toast(`Sealed until ${short(kept.sealed)}.`);
      else { toast('Kept safe.'); read(kept.id); }
    } catch (err) { done = false; keepDraft(); throw err; }
  });
  if (old) $('#w-discard').onclick = () => { done = true; clearTimeout(timer); drafts.drop(key); leaveWrite = null; location.hash = 'memories'; };
  else $('#w-burn').onclick = async () => {
    if (!confirm('Burn this page? It won’t be saved, and you can’t get it back.')) return;
    done = true; clearTimeout(timer); drafts.drop(key); leaveWrite = null;
    scrollTo({ top: 0 });
    await burn(form);
    if (!form.isConnected) return;
    view.innerHTML = '<div class="empty"><h2>Gone</h2><p>You said it, and now you don’t have to carry it. Take a slow breath.</p><a class="btn" href="#today">Back to today</a></div>';
  };
  drawPics(); grow();
  document.fonts.ready.then(() => { if (text.isConnected) grow(); });
  if (!old) text.focus({ preventScroll: true });
}

/* ---------- settings ---------- */
function themePicker(now) {
  return `<div class="themes">${[['sage', 'Sage, walnut and amber'], ['mocha', 'Mocha, walnut and beige']].map(([k, n]) =>
    `<label><input type="radio" name="theme" value="${k}" ${k === now ? 'checked' : ''}><span class="sw ${k}"><i></i><i></i><i></i></span>${n}</label>`).join('')}</div>`;
}
const bindTheme = (el, after) => $$('input[name=theme]', el).forEach(i => { i.onchange = () => { document.documentElement.dataset.theme = i.value; after?.(i.value); }; });

function pageSettings() {
  const s = S.settings;
  view.innerHTML = `<h1>Make it mine</h1><div class="settings">
    <section class="paper"><h2>You</h2>
      ${s.photo ? polaroid({ file: s.photo, caption: s.name }, 0) : ''}
      <label for="c-photo">${s.photo ? 'Change the photo in your envelope' : 'Add a photo for your envelope'}</label><input id="c-photo" type="file" accept="image/*">
      <form id="f-name"><label for="c-name">Your name</label><div class="row"><input id="c-name" required maxlength="60" value="${esc(s.name)}"><button class="btn small">Save</button></div></form></section>
    <section class="paper"><h2>Colours</h2>${themePicker(s.theme || 'sage')}
      <h2>Passcode</h2><form id="f-pass"><label for="c-pass">${s.hasPass ? 'Change your passcode' : 'Set a passcode'}</label>
        <div class="row"><input id="c-pass" type="password" autocomplete="new-password" required maxlength="100"><button class="btn small">Save</button></div></form>
      ${s.hasPass ? '<button class="link" id="nopass">Remove the passcode</button>' : ''}
      <p class="fine">This keeps people out of the app. Someone using your Windows account could still open the files in the folder.</p></section>
    <section class="paper"><h2>Your quotes</h2><form id="f-quotes"><label for="c-quotes">One on each line. Leave it empty to use mine.</label>
      <textarea id="c-quotes" rows="7">${esc((s.quotes || []).join('\n'))}</textarea><button class="btn small">Save quotes</button></form></section>
    <section class="paper"><h2>Your memories on this laptop</h2><p>Everything lives in one folder called my-memories. Copy it to a USB drive or a private cloud now and then, so a broken laptop can’t take your year with it.</p>
      <button class="btn small" id="folder">Open the folder</button></section></div>`;
  const change = async (b, msg) => { await api('POST', '/api/settings', b); await loadAll(); $('.brand').textContent = `${S.settings.name}’s journal`; pageSettings(); toast(msg); };
  bindTheme(view, guard(theme => change({ theme }, 'Colours changed.')));
  $('#c-photo').onchange = guard(async ev => { if (ev.target.files[0]) await change({ photo: await uploadPhoto(ev.target.files[0]) }, 'Lovely. That’s in your envelope now.'); });
  const on = (id, fn) => { $(id).onsubmit = guard(ev => { ev.preventDefault(); return fn(); }); };
  on('#f-name', () => change({ name: $('#c-name').value }, 'Name saved.'));
  on('#f-pass', () => change({ pass: $('#c-pass').value }, 'Passcode saved. You’ll need it next time.'));
  on('#f-quotes', () => change({ quotes: $('#c-quotes').value.split('\n') }, 'Quotes saved.'));
  if (s.hasPass) $('#nopass').onclick = guard(() => change({ pass: null }, 'Passcode removed.'));
  $('#folder').onclick = guard(() => api('POST', '/api/open-folder', {}));
}

/* ---------- walking between pages ---------- */
const PAGES = { today: pageToday, memories: pageMemories, shuffle: pageShuffle, year: pageYear, photos: pagePhotos, settings: pageSettings, write: pageWrite };
function route() {
  if ($('#app').hidden) return;
  leaveWrite?.(); leaveWrite = null;
  const [p, arg] = (location.hash.slice(1) || 'today').split('/');
  const name = Object.hasOwn(PAGES, p) ? p : 'today';
  PAGES[name](arg);
  view.dataset.page = name;
  $$('nav a').forEach(a => a.toggleAttribute('aria-current', a.hash === `#${name}`));
  scrollTo(0, 0);
  if (!calm()) view.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'ease-out' });
}
addEventListener('hashchange', route);
addEventListener('pagehide', () => leaveWrite?.());
document.addEventListener('click', ev => { const b = ev.target.closest('[data-open]'); if (b) read(b.dataset.open); });
$('#reader').addEventListener('click', ev => { if (ev.target === ev.currentTarget && !$('#reply')?.value) ev.currentTarget.close(); });
$('#reader').addEventListener('close', () => document.body.append($('#toast')));

(async () => {
  if (location.protocol === 'file:') { $('#wrongdoor').hidden = false; $('#cover').hidden = true; return; }
  try {
    const hi = await api('GET', '/api/hello');
    document.documentElement.dataset.theme = hi.theme;
    hi.ready ? envelope(hi) : setup();
  } catch (e) { toast(e.message); }
})();
