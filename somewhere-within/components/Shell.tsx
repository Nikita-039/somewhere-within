'use client';
import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { driver } from '@/lib/data/driver';
import { addPhotos, all, dismiss, flushNow, save, toast, useSaveState, useSettings, useToasts } from '@/lib/data/store';
import { FOLDERS } from '@/lib/words';
import { asDate, nextYearly, today } from '@/lib/util';
import { Pick } from './Pick';
import { Icon, Modal, type IconName } from './ui';

export const NAV: [string, string, IconName][] = [
  ['/', 'Home', 'home'], ['/journal', 'My Journal', 'book'], ['/memories', 'Memory Vault', 'photo'], ['/goals', 'Goals & Dreams', 'star'], ['/travel', 'Travel', 'map'], ['/books', 'Bookshelf', 'shelf'],
  ['/care', 'Taking Care of Me', 'sprig'], ['/routines', 'My Routines', 'loop'], ['/people', 'People', 'people'], ['/notes', 'Notes & Ideas', 'note'], ['/for-you', 'A Little Something for You', 'letter'], ['/timeline', 'My Life Timeline', 'line'], ['/settings', 'Settings', 'gear'],
];
const isHere = (p: string, h: string) => (h === '/' ? p === '/' : p === h || p.startsWith(`${h}/`));

export function Shell({ children }: { children: ReactNode }) {
  const path = usePathname(), s = useSettings(), state = useSaveState();
  const [more, setMore] = useState(false), [quick, setQuick] = useState(false);
  useEffect(() => { setMore(false); document.title = `${NAV.find(n => n[0] !== '/' && isHere(path, n[0]))?.[1] ?? 'Home'} · Somewhere Within`; }, [path]);
  useNudges();
  const leave = async () => {
    if (!await flushNow()) return toast('Something is still being saved. Give it a moment.');
    await driver.leave(); sessionStorage.removeItem('visited'); location.assign('/');
  };
  const Item = ([href, name, icon]: (typeof NAV)[number]) => <Link key={href} href={href} aria-current={isHere(path, href) ? 'page' : undefined} className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-[15px] text-soft transition hover:bg-wash hover:text-ink aria-[current=page]:bg-paper aria-[current=page]:font-medium aria-[current=page]:text-ink"><Icon name={icon} />{name}</Link>;
  return <div className="lg:grid lg:grid-cols-[264px_minmax(0,1fr)]">
    <a href="#main" className="btn sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50">Skip to the page</a>
    <aside className="no-print sticky top-0 hidden h-dvh flex-col overflow-y-auto border-r border-line bg-side/60 px-4 py-6 lg:flex">
      <Link href="/" className="px-3 font-script text-[27px] leading-tight">Somewhere Within</Link>
      <nav aria-label="Sections" className="mt-6 grid gap-0.5">{NAV.map(Item)}</nav>
      <div className="mt-auto pt-5"><p role="status" className="px-3 text-sm text-soft">{{ saved: 'Everything is saved', saving: 'Saving…', waiting: 'Not saved yet. Still trying.' }[state]}</p>
        <button className="link px-3" onClick={leave}><Icon name="lock" size={16} />Close the envelope</button></div>
    </aside>
    <main id="main" tabIndex={-1} className="mx-auto w-full max-w-[1160px] overflow-x-clip px-4 pb-32 pt-7 outline-none sm:px-8 lg:pb-24 lg:pt-11"><div key={path} className="arrive">{children}</div></main>
    <button className="no-print btn fixed bottom-7 right-7 z-20 hidden !min-h-14 shadow-lg lg:inline-flex" onClick={() => setQuick(true)}><Icon name="plus" />Jot something</button>
    <nav aria-label="Main" className="no-print fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-line bg-paper pb-[env(safe-area-inset-bottom)] lg:hidden">
      {[NAV[0], NAV[1]].map(([h, n, i]) => <Link key={h} href={h} aria-current={isHere(path, h) ? 'page' : undefined} className="grid min-h-16 place-content-center justify-items-center gap-0.5 text-xs text-soft aria-[current=page]:text-accent"><Icon name={i} />{n.replace('My ', '')}</Link>)}
      <button aria-label="Jot something" className="grid place-items-center" onClick={() => setQuick(true)}><span className="grid size-12 place-items-center rounded-full bg-accent text-on"><Icon name="plus" /></span></button>
      <Link href="/memories" aria-current={isHere(path, '/memories') ? 'page' : undefined} className="grid min-h-16 place-content-center justify-items-center gap-0.5 text-xs text-soft aria-[current=page]:text-accent"><Icon name="photo" />Memories</Link>
      <button className="grid min-h-16 place-content-center justify-items-center gap-0.5 text-xs text-soft" onClick={() => setMore(true)}><Icon name="more" />More</button>
    </nav>
    <Modal open={more} onClose={() => setMore(false)} title={s?.name ? `${s.name}’s little world` : 'Everywhere'}><nav aria-label="All sections" className="grid gap-0.5">{NAV.map(Item)}</nav><button className="link mt-3 px-3" onClick={leave}><Icon name="lock" size={16} />Close the envelope</button></Modal>
    <Quick open={quick} onClose={() => setQuick(false)} />
  </div>;
}

function Quick({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [text, setText] = useState(''), [folder, setFolder] = useState(FOLDERS[0]), router = useRouter();
  const done = (msg: string, href: string) => { setText(''); onClose(); toast(msg, 'See it', () => router.push(href)); };
  return <Modal open={open} onClose={onClose} title="Before you forget">
    <textarea autoFocus className="field !min-h-36" aria-label="Your note" placeholder="Anything at all" value={text} onChange={e => setText(e.target.value)} />
    <div className="mt-3 flex flex-wrap items-center gap-2"><label htmlFor="qf" className="text-soft">Keep it in</label><Pick id="qf" className="field !w-auto" value={folder} options={FOLDERS} onChange={setFolder} /></div>
    <div className="mt-5 flex flex-wrap gap-2">
      <button className="btn" disabled={!text.trim()} onClick={() => { save('notes', { text: text.trim(), folder }); done('Kept in your notes.', '/notes'); }}>Keep as a note</button>
      <button className="btn ghost" onClick={() => { const e = save('entries', { date: today(), text, html: textToHtml(text), font: localStorage.getItem('font') || 'serif' }); setText(''); onClose(); router.push(`/journal/${e.id}?write`); }}>Write it in my journal</button>
      <label className="btn ghost"><Icon name="photo" size={18} />Add photos<input type="file" accept="image/*" multiple className="sr-only" onChange={async e => { const f = [...(e.target.files ?? [])]; e.target.value = ''; const got = await addPhotos(f, undefined, { date: today(), caption: text.trim() }); if (got.length) done(got.length === 1 ? 'Photo kept.' : `${got.length} photos kept.`, '/memories'); }} /></label>
    </div></Modal>;
}
export const textToHtml = (t: string) => t.split('\n').map(l => `<p>${l.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</p>`).join('');

/** Gentle notifications, only while the app is open and only if they were switched on. */
function useNudges() {
  const s = useSettings();
  useEffect(() => {
    if (!s?.remind || !('Notification' in window) || Notification.permission !== 'granted') return;
    const tell = (key: string, body: string) => { const k = `nudge:${today()}:${key}`; if (localStorage.getItem(k)) return; localStorage.setItem(k, '1'); new Notification('Somewhere Within', { body, icon: '/icon.svg' }); };
    const look = () => {
      const now = new Date(), t = today(), hm = now.toTimeString().slice(0, 5), day = String(now.getDay());
      for (const k of Object.keys(localStorage)) if (k.startsWith('nudge:') && !k.startsWith(`nudge:${t}`)) localStorage.removeItem(k);
      for (const r of all('routines')) if (r.active && r.remind_at && r.remind_at <= hm && (!r.days.length || r.days.includes(day)) && !all('routine_logs').some(l => l.routine_id === r.id && l.date === t)) tell(r.id, `${r.name}, if you feel like it.`);
      for (const p of all('people')) if (p.remind && p.birthday && asDate(nextYearly(p.birthday)).getTime() === asDate(t).getTime()) tell(p.id, `It’s ${p.name}’s birthday today.`);
    };
    look(); const i = setInterval(look, 60000); return () => clearInterval(i);
  }, [s?.remind]);
}

export function Toasts() {
  const list = useToasts();
  // A popover sits above open dialogs, so messages are never hidden behind one.
  const show = (el: HTMLDivElement | null) => { if (el && list.length) { try { if (el.matches(':popover-open')) el.hidePopover(); el.showPopover(); } catch { /* older browsers show it in place */ } } };
  return <div ref={show} popover="manual" role="status" className={`fixed inset-x-0 bottom-20 top-auto m-0 mx-auto w-max max-w-[92vw] bg-transparent lg:bottom-6 ${list.length ? 'grid gap-2' : 'hidden'}`}>
    {list.map(t => <div key={t.id} className="arrive flex items-center gap-3 justify-self-center rounded-2xl bg-shade py-1.5 pl-5 pr-2 text-[#fffaf1] shadow-lg" style={{ background: 'var(--shade)' }}><span className="py-1.5">{t.text}</span>{t.action && <button className="min-h-9 px-2 font-medium underline" onClick={() => { t.run?.(); dismiss(t.id); }}>{t.action}</button>}<button aria-label="Dismiss" className="grid size-9 place-items-center" onClick={() => dismiss(t.id)}><Icon name="x" size={15} /></button></div>)}
  </div>;
}
