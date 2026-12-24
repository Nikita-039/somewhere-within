'use client';
import { bringFromLaptop, onThisLaptop, restore } from '@/lib/backup';
import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { choosePassword, door, driver, local, openWith, type Hello } from '@/lib/data/driver';
import { addPhotos, all, get, loadEverything, photoUrl, saveMany, setSettings, toast } from '@/lib/data/store';
import { ALBUMS, GOAL_KINDS, REMINDERS } from '@/lib/words';
import { ofTheDay } from '@/lib/util';
import { DateBox } from './Pick';
import { ConfirmHost, Icon, Leaf } from './ui';
import { Shell, Toasts } from './Shell';

const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const applyLook = (mode?: string, accent?: string) => {
  const d = document.documentElement.dataset;
  d.mode = mode || 'light'; d.accent = accent || 'sage';
  localStorage.setItem('mode', d.mode); localStorage.setItem('accent', d.accent);
};
const Scene = ({ children, leaves = 2 }: { children: ReactNode; leaves?: number }) => (
  <div className="scene"><div className="pane" />{Array.from({ length: leaves }, (_, i) => <Leaf key={i} />)}
    <div className="motes" aria-hidden="true">{Array.from({ length: 14 }, (_, i) => <i key={i} style={{ left: `${(i * 37 + 9) % 100}%`, top: `${(i * 53 + 20) % 100}%`, '--d': `${11 + i % 5 * 3}s`, '--w': `-${i * 1.7}s` } as any} />)}</div>
    {children}</div>
);
/** Gives a new space the reminders, albums and goals that were asked for. Runs once. */
function plant() {
  if (all('settings')[0]?.seeded) return;
  const know = new Set(all('reminders').map(r => r.text));
  saveMany('reminders', REMINDERS.filter(t => !know.has(t)).map(text => ({ text })));
  saveMany('albums', ALBUMS.map((name, position) => ({ name, position })));
  saveMany('goals', Object.entries(GOAL_KINDS).flatMap(([category, g]) => g.goals.map(title => ({ title, category }))).map((x, i) => ({ ...x, priority: 'medium', created_at: new Date(Date.now() + i * 1000).toISOString() }))); // a second apart, to keep their order
  setSettings({ seeded: true });
}

export function Gate({ children }: { children: ReactNode }) {
  const [hi, setHi] = useState<Hello | null>(null);
  const [stage, setStage] = useState<'loading' | 'envelope' | 'setup' | 'in' | 'broken'>('loading');
  const load = useCallback(async () => {
    await loadEverything();
    const s = all('settings')[0];
    if (s) { applyLook(s.mode, s.accent); plant(); }
    return s;
  }, []);
  const begin = useCallback(async () => {
    try {
      const h = await driver.hello(); setHi(h);
      if (h.state !== 'open') { if (h.state === 'locked') applyLook(h.mode, h.accent); return setStage('envelope'); }
      const s = await load();
      if (!s) return setStage('setup');
      setStage(s.envelope && !sessionStorage.getItem('visited') ? 'envelope' : 'in');
    } catch (e: any) { console.error(e); setStage('broken'); }
  }, [load]);
  useEffect(() => { begin(); }, [begin]);
  const enter = () => { sessionStorage.setItem('visited', '1'); setStage('in'); };

  return <>
    {stage === 'in' ? <Shell>{children}</Shell>
      : stage === 'loading' ? <div className="grid min-h-dvh place-items-center"><div className="grid justify-items-center gap-4"><Leaf className="sprout h-32" /><p className="font-script text-2xl text-soft" role="status">just a moment</p></div></div>
      : stage === 'broken' ? <div className="grid min-h-dvh place-items-center p-6 text-center"><div className="grid max-w-md justify-items-center gap-4"><Leaf className="h-28" /><h1>I can’t reach your space</h1><p className="text-soft">{driver.kind === 'local' ? 'Double-click “Open Somewhere Within” again, then try once more. Nothing you saved is lost.' : 'Check your internet connection, then try once more. Nothing you saved is lost.'}</p><button className="btn" onClick={() => { setStage('loading'); begin(); }}>Try again</button></div></div>
      : stage === 'setup' ? <Setup onDone={() => { setHi(h => ({ ...h!, state: 'open' })); setStage('envelope'); }} />
      : <Envelope hi={hi!} load={load} onEnter={enter} onNew={() => setStage('setup')} />}
    <Toasts /><ConfirmHost />
  </>;
}

function Envelope({ hi, load, onEnter, onNew }: { hi: Hello; load: () => Promise<any>; onEnter: () => void; onNew: () => void }) {
  const [locked, setLocked] = useState(hi.state !== 'open'), [cls, setCls] = useState(''), [pass, setPass] = useState(''), [wrong, setWrong] = useState(''), [line, setLine] = useState(''), [first, setFirst] = useState(false), [canCreate, setCanCreate] = useState(false), [show, setShow] = useState(false), [going, setGoing] = useState(false);
  const busy = useRef(false), env = useRef<HTMLDivElement>(null), input = useRef<HTMLInputElement>(null);
  const s = all('settings')[0], name = s?.name || hi.name, me = photoUrl(get('photos', s?.photo_id));
  useEffect(() => { if (hi.state !== 'open') input.current?.focus(); }, [hi]);
  useEffect(() => { if (hi.state === 'signin') door().then(d => setCanCreate(d.canCreate), () => {}); }, [hi]);
  const open = async () => {
    if (busy.current) return; busy.current = true;
    setLine(ofTheDay(all('reminders'))?.text ?? 'You’re here. That’s enough for today.');
    const q = calm() ? 0 : 1;
    await wait(40 * q); setCls('cracked'); await wait(550 * q); setCls('cracked open'); await wait(750 * q); setCls('cracked open out');
  };
  const unlock = async (e: FormEvent) => {
    e.preventDefault(); if (going) return; setWrong(''); setGoing(true);
    try {
      if (hi.state === 'locked') await local('POST', 'unlock', { pass }); else if (first) await choosePassword(pass); else await openWith(pass);
      if (!await load()) return onNew();
      setLocked(false); await open();
    }
    catch (err: any) { setWrong(err.message); input.current?.select(); if (!calm()) env.current?.animate([{ transform: 'none' }, { transform: 'translateX(-9px)' }, { transform: 'translateX(9px)' }, { transform: 'none' }], 260); }
    finally { setGoing(false); }
  };
  const out = cls.includes('out');
  return <Scene>
    <div ref={env} className={`env ${cls}`}>
      <div className="env-back" /><div className="env-flap" />
      <div className="env-in">{me && <figure className="polaroid me"><img src={me} alt="You" /><figcaption className="cap">{name}</figcaption></figure>}<blockquote className={`say ${me ? '' : 'solo'}`}>{line}</blockquote></div>
      <div className="env-front" />
      <p className="addr">{name ? `For ${name}, with love, from me` : 'With love, from me'}</p>
      {!out && <button className="seal" aria-label="Open the envelope" onClick={() => (locked ? input.current?.focus() : open())}><span /><span /></button>}
      {out && <button autoFocus className="btn enter" onClick={onEnter}>Come in</button>}
    </div>
    {locked ? <form onSubmit={unlock} className="secret">
      <label htmlFor="pc">{first ? 'Choose the words only you will know' : 'Whisper the words only you know'}</label>
      <div className="secret-line"><input ref={input} id="pc" name="password" type={show ? 'text' : 'password'} required minLength={first ? 8 : undefined} autoComplete={first ? 'new-password' : 'current-password'} autoCapitalize="none" spellCheck={false} placeholder={first ? 'a line, a date, anything' : 'dear me…'} value={pass} onChange={e => { setPass(e.target.value); setWrong(''); }} />
        <button aria-label={first ? 'Keep this password' : 'Open my space'} disabled={going}><Icon name="heart" size={20} fill /></button></div>
      <p role="alert" className="text-danger empty:hidden">{wrong}</p>
      <div className="flex flex-wrap justify-center gap-x-5"><button type="button" className="link text-sm" onClick={() => setShow(!show)}>{show ? 'Hide it' : 'Show what I typed'}</button>{canCreate && <button type="button" className="link text-sm" onClick={() => { setFirst(!first); setWrong(''); input.current?.focus(); }}>{first ? 'I already have one' : 'First time here'}</button>}</div>
      {first && <p className="text-sm text-soft">At least 8 characters. Keep it written somewhere safe too, because there’s no email to reset it with.</p>}
    </form>
      : !cls && <p className="absolute bottom-8 text-lg text-ink">Press the seal</p>}
  </Scene>;
}

const LOOKS = { sage: ['Sage', '#5f7050'], rose: ['Dusty rose', '#99595a'], walnut: ['Walnut', '#5a3a28'], mocha: ['Mocha', '#80604a'], amber: ['Amber', '#99591a'] } as const;
export const AccentPicker = ({ value, onPick }: { value: string; onPick: (v: string) => void }) => (
  <div role="group" aria-label="Accent colour" className="flex flex-wrap gap-2">{Object.entries(LOOKS).map(([k, [n, c]]) => <button type="button" key={k} className="chip" aria-pressed={k === (value || 'sage')} onClick={() => onPick(k)}><span className="size-4 rounded-full border border-white/50" style={{ background: c }} />{n}</button>)}</div>
);
function Setup({ onDone }: { onDone: () => void }) {
  const [f, set] = useState({ name: '', birthday: '', accent: 'sage', pass: '' }), [file, setFile] = useState<File | null>(null), [busy, setBusy] = useState(false), [src, setSrc] = useState('');
  useEffect(() => { if (!file) return; const u = URL.createObjectURL(file); setSrc(u); return () => URL.revokeObjectURL(u); }, [file]);
  const go = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true);
    try {
      const [p] = file ? await addPhotos([file]) : [];
      if (file && !p) return;
      if (driver.kind === 'local' && f.pass) await local('POST', 'passcode', { pass: f.pass });
      setSettings({ name: f.name.trim(), birthday: f.birthday || null, accent: f.accent, mode: 'light', envelope: true, mood_on: true, photo_id: p?.id ?? '' });
      plant(); onDone();
    } catch (err: any) { toast(err.message); } finally { setBusy(false); }
  };
  const [here, setHere] = useState<Awaited<ReturnType<typeof onThisLaptop>>>(null);
  useEffect(() => { onThisLaptop().then(setHere); }, []);
  const move = async () => {
    setBusy(true);
    try { await bringFromLaptop(here!); location.reload(); } catch (err: any) { toast(err.message); setBusy(false); }
  };
  // Before anything is created, so a backup never ends up beside a second set of starter goals and albums.
  const bring = async (f?: File) => {
    if (!f) return; setBusy(true);
    try { await restore(f); location.reload(); } catch (err: any) { toast(err.message); setBusy(false); }
  };
  return <Scene leaves={1}><form onSubmit={go} className="paper unfold z-10 my-8 grid w-[min(560px,92vw)] gap-5 p-7 sm:p-10">
    <div><p className="font-script text-2xl text-accent">Somewhere Within</p><h1 className="mt-2">This place is yours</h1><p className="mt-3 text-soft">A little space for everything that makes you, you. Only your name is needed. The rest can wait.</p></div>
    {here && <div className="rounded-2xl bg-wash p-5"><h2 className="!text-2xl">I found your journal on this laptop</h2><p className="mb-3 mt-1 text-soft">I can bring every page, photo and goal into your online space. The copy here stays as it is.</p><button type="button" className="btn" disabled={busy} onClick={move}>{busy ? 'Bringing everything over…' : 'Bring it all with me'}</button></div>}
    <div><label htmlFor="n">What should I call you?</label><input id="n" className="field mt-1" required maxLength={60} value={f.name} onChange={e => set({ ...f, name: e.target.value })} /></div>
    <div><label htmlFor="ph">A photo of you, for your envelope</label><div className="mt-1 flex items-center gap-4">{src && <img src={src} alt="" className="size-16 rounded-lg object-cover" />}<input id="ph" type="file" accept="image/*" className="min-w-0 text-sm" onChange={e => setFile(e.target.files?.[0] ?? null)} /></div></div>
    <div><label htmlFor="b">Your birthday</label><DateBox id="b" className="field mt-1" value={f.birthday} onChange={birthday => set({ ...f, birthday })} /></div>
    <div><p className="mb-2">A colour you like</p><AccentPicker value={f.accent} onPick={accent => { set({ ...f, accent }); applyLook('light', accent); }} /></div>
    {driver.kind === 'local' && <div><label htmlFor="pw">A passcode, if you want one</label><input id="pw" type="password" autoComplete="new-password" className="field mt-1" placeholder="Leave empty for none" value={f.pass} onChange={e => set({ ...f, pass: e.target.value })} /></div>}
    <button className="btn" disabled={busy}>{busy ? 'Just a moment…' : 'Seal my envelope'}</button>
    <div className="border-t border-line pt-5"><label htmlFor="bk">Already have a Somewhere Within backup?</label><p className="mb-2 text-sm text-soft">Choose the .zip file and everything comes back as you left it.</p><input id="bk" type="file" accept=".zip" disabled={busy} className="min-w-0 text-sm" onChange={e => bring(e.target.files?.[0])} /></div>
  </form></Scene>;
}
